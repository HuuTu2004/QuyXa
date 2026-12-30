#include <stdint.h>
#include <wasm_simd128.h>

// Consumed by the fallback's TypeScript scene traversal. Coordinates use
// WebGL clip space. The framebuffer starts at the top-left pixel while
// texture row zero is sampled at v=0.
typedef struct {
    float x, y, z, w;
    float u, v;
    float r, g, b;
} Vertex;

typedef struct {
    int32_t x, y;
    float z, inverse_w;
    float u, v, r, g, b;
} Projected;

typedef struct {
    int32_t width, height;
    uint32_t *rgba;
    float *depth;
    const uint32_t *texture;
    int32_t texture_width, texture_height;
    uint32_t flags;
    float opacity, alpha_test;
} Target;

enum {
    DOUBLE_SIDE = 1u << 0,
    BACK_SIDE = 1u << 1,
    DEPTH_TEST = 1u << 2,
    DEPTH_WRITE = 1u << 3,
    ALPHA_BLEND = 1u << 4,
    ADDITIVE_BLEND = 1u << 5,
    REPEAT_U = 1u << 6,
    REPEAT_V = 1u << 7,
};

enum {
    SUBPIXEL = 8,
    HALF_SUBPIXEL = SUBPIXEL / 2,
    MAX_DIMENSION = 4096,
    CLIP_W = 1u << 0,
    CLIP_NEAR = 1u << 1,
    CLIP_FAR = 1u << 2,
    CLIP_LEFT = 1u << 3,
    CLIP_RIGHT = 1u << 4,
    CLIP_BOTTOM = 1u << 5,
    CLIP_TOP = 1u << 6,
};

static const float minimum_w = 0.00001f;

static inline int32_t min_int(int32_t a, int32_t b) { return a < b ? a : b; }
static inline int32_t max_int(int32_t a, int32_t b) { return a > b ? a : b; }

static inline float bound(float value, float limit) {
    if (value < -limit) return -limit;
    return value > limit ? limit : value;
}

static inline int valid_size(int32_t width, int32_t height) {
    return width > 0 && height > 0 && width <= MAX_DIMENSION && height <= MAX_DIMENSION;
}

static inline float lerp(float a, float b, float t) { return a + (b - a) * t; }

static inline Vertex interpolate(const Vertex *a, const Vertex *b, float t) {
    return (Vertex) {
        lerp(a->x, b->x, t), lerp(a->y, b->y, t), lerp(a->z, b->z, t), lerp(a->w, b->w, t),
        lerp(a->u, b->u, t), lerp(a->v, b->v, t),
        lerp(a->r, b->r, t), lerp(a->g, b->g, t), lerp(a->b, b->b, t),
    };
}

static inline uint32_t clip_code(const Vertex *v) {
    return (v->w < minimum_w ? CLIP_W : 0) |
           (v->z < -v->w ? CLIP_NEAR : 0) | (v->z > v->w ? CLIP_FAR : 0) |
           (v->x < -v->w ? CLIP_LEFT : 0) | (v->x > v->w ? CLIP_RIGHT : 0) |
           (v->y < -v->w ? CLIP_BOTTOM : 0) | (v->y > v->w ? CLIP_TOP : 0);
}

static inline float clip_distance(const Vertex *v, uint32_t plane) {
    switch (plane) {
    case CLIP_W: return v->w - minimum_w;
    case CLIP_NEAR: return v->w + v->z;
    case CLIP_FAR: return v->w - v->z;
    case CLIP_LEFT: return v->w + v->x;
    case CLIP_RIGHT: return v->w - v->x;
    case CLIP_BOTTOM: return v->w + v->y;
    default: return v->w - v->y;
    }
}

static inline void snap_to_clip_space(Vertex *v) {
    // Rounding in a near-plane intersection can leave the point a few
    // ulps past a boundary, especially when the other vertex is behind us.
    if (v->w < minimum_w) v->w = minimum_w;
    v->x = bound(v->x, v->w);
    v->y = bound(v->y, v->w);
    v->z = bound(v->z, v->w);
}

static inline Projected project(const Vertex *v, const Target *target) {
    const float iw = 1.0f / v->w;
    return (Projected) {
        (int32_t)((v->x * iw + 1.0f) * ((SUBPIXEL * 0.5f) * (float)target->width) + 0.5f),
        (int32_t)((1.0f - v->y * iw) * ((SUBPIXEL * 0.5f) * (float)target->height) + 0.5f),
        (v->z * iw + 1.0f) * 0.5f, iw,
        v->u * iw, v->v * iw, v->r * iw, v->g * iw, v->b * iw,
    };
}

static inline uint32_t channel(float value) {
    if (!(value > 0.0f)) return 0;
    if (value >= 255.0f) return 255;
    return (uint32_t)(value + 0.5f);
}

static inline int32_t texel(float v, int32_t extent, uint32_t repeat) {
    if (repeat) v -= __builtin_floorf(v);
    if (!(v > 0.0f)) return 0;
    if (v >= 1.0f) return extent - 1;
    return min_int((int32_t)(v * (float)extent), extent - 1);
}

static inline void shade(const Target *target, int32_t offset, float depth, uint32_t source,
                         float r, float g, float b, float alpha) {
    r *= (float)(source & 255u);
    g *= (float)((source >> 8) & 255u);
    b *= (float)((source >> 16) & 255u);
    if (target->flags & (ALPHA_BLEND | ADDITIVE_BLEND)) {
        const uint32_t previous = target->rgba[offset];
        const float preserve = target->flags & ADDITIVE_BLEND ? 1.0f : 1.0f - alpha;
        r = alpha * (float)channel(r) + preserve * (float)(previous & 255u);
        g = alpha * (float)channel(g) + preserve * (float)((previous >> 8) & 255u);
        b = alpha * (float)channel(b) + preserve * (float)((previous >> 16) & 255u);
    }
    target->rgba[offset] = 0xff000000u | (channel(b) << 16) | (channel(g) << 8) | channel(r);
    if (target->flags & DEPTH_WRITE) target->depth[offset] = depth;
}

typedef struct {
    int32_t step_x, step_y, value, bias;
} Edge;

static inline Edge edge(const Projected *a, const Projected *b, int32_t x, int32_t y) {
    const int32_t dx = b->x - a->x, dy = b->y - a->y;
    return (Edge) {
        -dy * SUBPIXEL, dx * SUBPIXEL, dx * (y - a->y) - dy * (x - a->x),
        dy < 0 || (dy == 0 && dx > 0) ? 0 : -1,
    };
}

static inline float at_pixel(float a, float b, float origin, float s, float t) {
    return origin + s * a + t * b;
}

static inline int restrict_span(int32_t value, int32_t step, int32_t *first, int32_t *last) {
    // Intersect e(x) >= 0 with the covered interval on this row. The input
    // already includes the top-left rule bias used by the single-pixel path.
    if (step > 0) {
        if (value + step * *first < 0) *first = (-value - 1) / step + 1;
    } else if (step < 0) {
        if (value < 0) return 0;
        if (value + step * *last < 0) *last = value / -step;
    } else if (value < 0) {
        return 0;
    }
    return *first <= *last;
}

static inline v128_t plane4(float a, float b, float origin, v128_t s, v128_t t) {
    return wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_splat(origin), wasm_f32x4_mul(s, wasm_f32x4_splat(a))),
                         wasm_f32x4_mul(t, wasm_f32x4_splat(b)));
}

static inline v128_t texel4(v128_t v, int32_t extent, uint32_t repeat) {
    if (repeat) v = wasm_f32x4_sub(v, wasm_f32x4_floor(v));
    const v128_t index = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_mul(v, wasm_f32x4_splat((float)extent)));
    return wasm_i32x4_min(wasm_i32x4_max(index, wasm_i32x4_splat(0)), wasm_i32x4_splat(extent - 1));
}

static inline v128_t channel4(v128_t value) {
    return wasm_i32x4_min(wasm_i32x4_max(wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_add(value, wasm_f32x4_splat(0.5f))),
                                        wasm_i32x4_splat(0)), wasm_i32x4_splat(255));
}

static inline v128_t unpack4(v128_t source, int shift) {
    return wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(source, shift), wasm_i32x4_splat(255)));
}

static inline v128_t blend4(v128_t color, v128_t previous, v128_t alpha, v128_t preserve) {
    return wasm_f32x4_add(wasm_f32x4_mul(alpha, wasm_f32x4_convert_i32x4(channel4(color))),
                         wasm_f32x4_mul(preserve, previous));
}

static inline void draw_four(const Target *target, const Projected *p, const Projected *q, const Projected *r,
                             const Vertex *a, int32_t offset, v128_t wa, v128_t wb, float normalize,
                             float da, float db, int textured, int flat) {
    const v128_t one = wasm_f32x4_splat(1.0f);
    const v128_t z = plane4(da, db, r->z, wa, wb);
    const v128_t previous_depth = wasm_v128_load(target->depth + offset);
    v128_t visible = target->flags & DEPTH_TEST ? wasm_f32x4_le(z, previous_depth) : wasm_i32x4_splat(-1);
    if (!wasm_v128_any_true(visible)) return;

    v128_t s = wasm_f32x4_splat(0.0f), t = s, correction = one;
    if (textured || !flat) {
        s = wasm_f32x4_mul(wa, wasm_f32x4_splat(normalize));
        t = wasm_f32x4_mul(wb, wasm_f32x4_splat(normalize));
        correction = wasm_f32x4_div(one, plane4(p->inverse_w - r->inverse_w, q->inverse_w - r->inverse_w,
                                                r->inverse_w, s, t));
    }
    v128_t source = wasm_i32x4_splat(-1), alpha = wasm_f32x4_splat(target->opacity);
    if (textured) {
        const v128_t u = wasm_f32x4_mul(correction, plane4(p->u - r->u, q->u - r->u, r->u, s, t));
        const v128_t v = wasm_f32x4_mul(correction, plane4(p->v - r->v, q->v - r->v, r->v, s, t));
        const v128_t tx = texel4(u, target->texture_width, target->flags & REPEAT_U);
        const v128_t ty = texel4(v, target->texture_height, target->flags & REPEAT_V);
        const v128_t i = wasm_i32x4_add(wasm_i32x4_mul(ty, wasm_i32x4_splat(target->texture_width)), tx);
        source = wasm_i32x4_make(
            (int32_t)target->texture[wasm_i32x4_extract_lane(i, 0)],
            (int32_t)target->texture[wasm_i32x4_extract_lane(i, 1)],
            (int32_t)target->texture[wasm_i32x4_extract_lane(i, 2)],
            (int32_t)target->texture[wasm_i32x4_extract_lane(i, 3)]);
        alpha = wasm_f32x4_mul(alpha, wasm_f32x4_mul(unpack4(source, 24), wasm_f32x4_splat(1.0f / 255.0f)));
    }
    visible = wasm_v128_and(visible, wasm_f32x4_ge(alpha, wasm_f32x4_splat(target->alpha_test)));
    if (!wasm_v128_any_true(visible)) return;

    v128_t red = flat ? wasm_f32x4_splat(a->r) : wasm_f32x4_mul(correction, plane4(p->r - r->r, q->r - r->r, r->r, s, t));
    v128_t green = flat ? wasm_f32x4_splat(a->g) : wasm_f32x4_mul(correction, plane4(p->g - r->g, q->g - r->g, r->g, s, t));
    v128_t blue = flat ? wasm_f32x4_splat(a->b) : wasm_f32x4_mul(correction, plane4(p->b - r->b, q->b - r->b, r->b, s, t));
    red = wasm_f32x4_mul(red, unpack4(source, 0));
    green = wasm_f32x4_mul(green, unpack4(source, 8));
    blue = wasm_f32x4_mul(blue, unpack4(source, 16));

    const int full = wasm_i32x4_all_true(visible);
    const int blend = (target->flags & (ALPHA_BLEND | ADDITIVE_BLEND)) != 0;
    const v128_t previous = blend || !full ? wasm_v128_load(target->rgba + offset) : wasm_i32x4_splat(0);
    if (blend) {
        const v128_t preserve = target->flags & ADDITIVE_BLEND ? one : wasm_f32x4_sub(one, alpha);
        red = blend4(red, unpack4(previous, 0), alpha, preserve);
        green = blend4(green, unpack4(previous, 8), alpha, preserve);
        blue = blend4(blue, unpack4(previous, 16), alpha, preserve);
    }
    const v128_t rgb = wasm_v128_or(channel4(red), wasm_v128_or(wasm_i32x4_shl(channel4(green), 8),
                                                               wasm_i32x4_shl(channel4(blue), 16)));
    const v128_t rgba = wasm_v128_or(wasm_i32x4_splat((int32_t)0xff000000u), rgb);
    wasm_v128_store(target->rgba + offset, full ? rgba : wasm_v128_bitselect(rgba, previous, visible));
    if (target->flags & DEPTH_WRITE) {
        wasm_v128_store(target->depth + offset, full ? z : wasm_v128_bitselect(z, previous_depth, visible));
    }
}

static void draw_triangle(const Target *target, const Vertex *a, const Vertex *b, const Vertex *c) {
    const Projected p = project(a, target), q = project(b, target), r = project(c, target);
    int32_t area = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    if (area == 0) return;
    const int front = area < 0;
    if (!(target->flags & DOUBLE_SIDE) && front == !!(target->flags & BACK_SIDE)) return;
    if (front) area = -area;

    // A coverage decision on shared edges uses the same fixed-point grid
    // regardless of triangle winding, including when the material blends.
    const int32_t left = max_int(0, (min_int(p.x, min_int(q.x, r.x)) - HALF_SUBPIXEL + SUBPIXEL - 1) / SUBPIXEL);
    const int32_t right = min_int(target->width - 1, (max_int(p.x, max_int(q.x, r.x)) - HALF_SUBPIXEL) / SUBPIXEL);
    const int32_t top = max_int(0, (min_int(p.y, min_int(q.y, r.y)) - HALF_SUBPIXEL + SUBPIXEL - 1) / SUBPIXEL);
    const int32_t bottom = min_int(target->height - 1, (max_int(p.y, max_int(q.y, r.y)) - HALF_SUBPIXEL) / SUBPIXEL);
    if (left > right || top > bottom) return;
    const int32_t ox = left * SUBPIXEL + HALF_SUBPIXEL, oy = top * SUBPIXEL + HALF_SUBPIXEL;
    const Edge e0 = front ? edge(&r, &q, ox, oy) : edge(&q, &r, ox, oy);
    const Edge e1 = front ? edge(&p, &r, ox, oy) : edge(&r, &p, ox, oy);
    const Edge e2 = front ? edge(&q, &p, ox, oy) : edge(&p, &q, ox, oy);
    int32_t start0 = e0.value, start1 = e1.value, start2 = e2.value;
    const float normalize = 1.0f / (float)area;
    const float da = (p.z - r.z) * normalize, db = (q.z - r.z) * normalize;
    const int textured = target->texture != 0;
    const int depth_test = (target->flags & DEPTH_TEST) != 0;
    const int flat = a->r == b->r && a->r == c->r &&
                     a->g == b->g && a->g == c->g &&
                     a->b == b->b && a->b == c->b;
    const int use_spans = right - left >= 24;
    const v128_t steps = wasm_i32x4_make(0, 1, 2, 3);
    const v128_t step0 = wasm_i32x4_mul(steps, wasm_i32x4_splat(e0.step_x));
    const v128_t step1 = wasm_i32x4_mul(steps, wasm_i32x4_splat(e1.step_x));

    for (int32_t y = top; y <= bottom; ++y) {
        int32_t first = 0, last = right - left;
        if (use_spans &&
            (!restrict_span(start0 + e0.bias, e0.step_x, &first, &last) ||
             !restrict_span(start1 + e1.bias, e1.step_x, &first, &last) ||
             !restrict_span(start2 + e2.bias, e2.step_x, &first, &last))) {
            start0 += e0.step_y;
            start1 += e1.step_y;
            start2 += e2.step_y;
            continue;
        }
        int32_t e0_value = start0 + e0.step_x * first;
        int32_t e1_value = start1 + e1.step_x * first;
        int32_t e2_value = start2 + e2.step_x * first;
        int32_t offset = y * target->width + left + first;
        int32_t x = first;
        if (use_spans) {
            for (; x + 3 <= last; x += 4, offset += 4) {
                const v128_t wa = wasm_f32x4_convert_i32x4(wasm_i32x4_add(wasm_i32x4_splat(e0_value), step0));
                const v128_t wb = wasm_f32x4_convert_i32x4(wasm_i32x4_add(wasm_i32x4_splat(e1_value), step1));
                draw_four(target, &p, &q, &r, a, offset, wa, wb, normalize, da, db, textured, flat);
                e0_value += 4 * e0.step_x;
                e1_value += 4 * e1.step_x;
            }
        }
        for (; x <= last; ++x) {
            if (use_spans || ((e0_value + e0.bias) | (e1_value + e1.bias) | (e2_value + e2.bias)) >= 0) {
                const float wa = (float)e0_value, wb = (float)e1_value;
                const float z = at_pixel(da, db, r.z, wa, wb);
                if (!depth_test || z <= target->depth[offset]) {
                    float s = 0.0f, t = 0.0f, correction = 1.0f;
                    if (textured || !flat) {
                        s = wa * normalize;
                        t = wb * normalize;
                        correction = 1.0f / at_pixel(p.inverse_w - r.inverse_w, q.inverse_w - r.inverse_w,
                                                     r.inverse_w, s, t);
                    }
                    uint32_t source = 0xffffffffu;
                    float alpha = target->opacity;
                    if (textured) {
                        const float u = correction * at_pixel(p.u - r.u, q.u - r.u, r.u, s, t);
                        const float v = correction * at_pixel(p.v - r.v, q.v - r.v, r.v, s, t);
                        const int32_t tx = texel(u, target->texture_width, target->flags & REPEAT_U);
                        const int32_t ty = texel(v, target->texture_height, target->flags & REPEAT_V);
                        source = target->texture[ty * target->texture_width + tx];
                        alpha *= (float)(source >> 24) * (1.0f / 255.0f);
                    }
                    if (alpha >= target->alpha_test) {
                        const float red = flat ? a->r : correction * at_pixel(p.r - r.r, q.r - r.r, r.r, s, t);
                        const float green = flat ? a->g : correction * at_pixel(p.g - r.g, q.g - r.g, r.g, s, t);
                        const float blue = flat ? a->b : correction * at_pixel(p.b - r.b, q.b - r.b, r.b, s, t);
                        shade(target, offset, z, source, red, green, blue, alpha);
                    }
                }
            }
            e0_value += e0.step_x;
            e1_value += e1.step_x;
            e2_value += e2.step_x;
            ++offset;
        }
        start0 += e0.step_y;
        start1 += e1.step_y;
        start2 += e2.step_y;
    }
}

static void clip_triangle(const Target *target, const Vertex *p, const Vertex *q, const Vertex *r,
                          uint32_t planes) {
    // Clipping a convex triangle against seven planes can add at most seven
    // vertices. Two banks avoid copying the polygon between passes.
    Vertex bank[2][10];
    bank[0][0] = *p;
    bank[0][1] = *q;
    bank[0][2] = *r;
    int source = 0, size = 3;
    for (uint32_t plane = CLIP_W; plane <= CLIP_TOP; plane <<= 1) {
        if (!(plane & planes)) continue;
        const Vertex *input = bank[source];
        Vertex *output = bank[source ^= 1];
        int next = 0;
        const Vertex *previous = &input[size - 1];
        float previous_distance = clip_distance(previous, plane);
        for (int i = 0; i < size; ++i) {
            const Vertex *current = &input[i];
            const float distance = clip_distance(current, plane);
            if ((previous_distance < 0.0f && distance > 0.0f) ||
                (previous_distance > 0.0f && distance < 0.0f)) {
                output[next++] = interpolate(previous, current, previous_distance / (previous_distance - distance));
            }
            if (distance >= 0.0f) output[next++] = *current;
            previous = current;
            previous_distance = distance;
        }
        size = next;
        if (size < 3) return;
    }
    Vertex *polygon = bank[source];
    for (int i = 0; i < size; ++i) snap_to_clip_space(&polygon[i]);
    for (int i = 1; i + 1 < size; ++i) draw_triangle(target, &polygon[0], &polygon[i], &polygon[i + 1]);
}

void clear(int32_t width, int32_t height, uint32_t *rgba, float *depth, uint32_t background) {
    if (!valid_size(width, height)) return;
    const int32_t pixels = width * height;
    for (int32_t i = 0; i < pixels; ++i) {
        rgba[i] = background;
        depth[i] = 1.0f;
    }
}

void triangles(int32_t width, int32_t height, uint32_t *rgba, float *depth, const Vertex *vertices,
               const uint32_t *indices, int32_t start, int32_t count,
               const uint32_t *texture, int32_t texture_width, int32_t texture_height,
               uint32_t flags, float opacity, float alpha_test) {
    if (!valid_size(width, height) || start < 0 || count < 3 || count > INT32_MAX - start ||
        !(opacity > 0.0f)) return;
    if (texture_width <= 0 || texture_height <= 0) texture = 0;
    const Target target = {width, height, rgba, depth, texture, texture_width, texture_height,
                           flags, opacity > 1.0f ? 1.0f : opacity, alpha_test};
    const int32_t end = start + count - 2;
    for (int32_t i = start; i < end; i += 3) {
        const Vertex *a = &vertices[indices ? indices[i] : (uint32_t)i];
        const Vertex *b = &vertices[indices ? indices[i + 1] : (uint32_t)(i + 1)];
        const Vertex *c = &vertices[indices ? indices[i + 2] : (uint32_t)(i + 2)];
        const uint32_t ca = clip_code(a), cb = clip_code(b), cc = clip_code(c);
        if (ca & cb & cc) continue;
        const uint32_t planes = ca | cb | cc;
        if (planes) clip_triangle(&target, a, b, c, planes);
        else draw_triangle(&target, a, b, c);
    }
}

static void draw_line(const Target *target, const Vertex *p, const Vertex *q) {
    const uint32_t pc = clip_code(p), qc = clip_code(q);
    if (pc & qc) return;
    Vertex a = *p, b = *q;
    const uint32_t planes = pc | qc;
    for (uint32_t plane = CLIP_W; plane <= CLIP_TOP; plane <<= 1) {
        if (!(plane & planes)) continue;
        const float from = clip_distance(&a, plane), to = clip_distance(&b, plane);
        if (from < 0.0f && to < 0.0f) return;
        if (from < 0.0f) a = interpolate(&a, &b, from / (from - to));
        else if (to < 0.0f) b = interpolate(&a, &b, from / (from - to));
    }
    if (planes) {
        snap_to_clip_space(&a);
        snap_to_clip_space(&b);
    }
    const Projected from = project(&a, target), to = project(&b, target);
    const int32_t dx = to.x - from.x, dy = to.y - from.y;
    const int32_t steps = max_int(1, max_int(dx < 0 ? -dx : dx, dy < 0 ? -dy : dy) / SUBPIXEL);
    const float inverse_steps = 1.0f / (float)steps;
    int32_t previous = -1;
    for (int32_t i = 0; i <= steps; ++i) {
        const float t = (float)i * inverse_steps;
        const int32_t x = min_int(target->width - 1, (int32_t)((float)from.x + (float)dx * t) / SUBPIXEL);
        const int32_t y = min_int(target->height - 1, (int32_t)((float)from.y + (float)dy * t) / SUBPIXEL);
        if (x < 0 || y < 0) continue;
        const int32_t offset = y * target->width + x;
        if (offset == previous) continue;
        previous = offset;
        const float z = lerp(from.z, to.z, t);
        if ((target->flags & DEPTH_TEST) && z > target->depth[offset]) continue;
        const float iw = 1.0f / lerp(from.inverse_w, to.inverse_w, t);
        shade(target, offset, z, 0xffffffffu, lerp(from.r, to.r, t) * iw, lerp(from.g, to.g, t) * iw,
              lerp(from.b, to.b, t) * iw, target->opacity);
    }
}

// The shared submission ABI reads independent line pairs for this entry.
void lines(int32_t width, int32_t height, uint32_t *rgba, float *depth, const Vertex *vertices,
           const uint32_t *indices, int32_t start, int32_t count,
           const uint32_t *texture, int32_t texture_width, int32_t texture_height,
           uint32_t flags, float opacity, float alpha_test) {
    (void)texture;
    (void)texture_width;
    (void)texture_height;
    if (!valid_size(width, height) || start < 0 || count < 2 || count > INT32_MAX - start ||
        !(opacity > 0.0f) || opacity < alpha_test) return;
    const Target target = {width, height, rgba, depth, 0, 0, 0, flags,
                           opacity > 1.0f ? 1.0f : opacity, alpha_test};
    const int32_t end = start + count - 1;
    for (int32_t i = start; i < end; i += 2) {
        const Vertex *a = &vertices[indices ? indices[i] : (uint32_t)i];
        const Vertex *b = &vertices[indices ? indices[i + 1] : (uint32_t)(i + 1)];
        draw_line(&target, a, b);
    }
}

enum {
    SHARPEN_DARK = 36,
    SHARPEN_DARK_THRESHOLD = 12,
    SHARPEN_THRESHOLD = 4,
    SHARPEN_MAX_CHANGE = 11,
};

static inline int32_t sharpen_channel(int32_t center, int32_t north, int32_t south, int32_t west, int32_t east) {
    const int32_t low = min_int(center, min_int(min_int(north, south), min_int(west, east)));
    const int32_t high = max_int(center, max_int(max_int(north, south), max_int(west, east)));
    const int32_t threshold = center < SHARPEN_DARK ? SHARPEN_DARK_THRESHOLD : SHARPEN_THRESHOLD;
    const int32_t limit = min_int(SHARPEN_MAX_CHANGE, max_int(0, high - low - threshold) / 2);
    const int32_t laplacian = 4 * center - north - south - west - east;
    const int32_t delta = (laplacian + (laplacian < 0 ? -4 : 4)) / 8;
    return max_int(low, min_int(high, center + max_int(-limit, min_int(limit, delta))));
}

static inline v128_t sharpen_lanes(v128_t center, v128_t north, v128_t south, v128_t west, v128_t east,
                                   v128_t low, v128_t high, v128_t limit) {
    const v128_t neighbors = wasm_i16x8_add(wasm_i16x8_add(north, south), wasm_i16x8_add(west, east));
    const v128_t laplacian = wasm_i16x8_sub(wasm_i16x8_shl(center, 2), neighbors);
    const v128_t sign = wasm_i16x8_shr(laplacian, 15);
    const v128_t delta = wasm_i16x8_shr(wasm_i16x8_add(laplacian, wasm_i16x8_add(wasm_i16x8_splat(4), sign)), 3);
    const v128_t bounded = wasm_i16x8_max(wasm_i16x8_neg(limit), wasm_i16x8_min(limit, delta));
    return wasm_i16x8_max(low, wasm_i16x8_min(high, wasm_i16x8_add(center, bounded)));
}

static inline v128_t sharpen_four(v128_t center, v128_t north, v128_t south, v128_t west, v128_t east) {
    const v128_t low = wasm_u8x16_min(center, wasm_u8x16_min(wasm_u8x16_min(north, south), wasm_u8x16_min(west, east)));
    const v128_t high = wasm_u8x16_max(center, wasm_u8x16_max(wasm_u8x16_max(north, south), wasm_u8x16_max(west, east)));
    const v128_t dark = wasm_u8x16_lt(center, wasm_i8x16_splat(SHARPEN_DARK));
    const v128_t threshold = wasm_v128_bitselect(wasm_i8x16_splat(SHARPEN_DARK_THRESHOLD),
                                                wasm_i8x16_splat(SHARPEN_THRESHOLD), dark);
    const v128_t excess = wasm_u8x16_sub_sat(wasm_i8x16_sub(high, low), threshold);
    const v128_t limit = wasm_u8x16_min(wasm_i8x16_splat(SHARPEN_MAX_CHANGE), wasm_u8x16_shr(excess, 1));
    const v128_t alpha = wasm_i32x4_splat((int32_t)0xff000000u);
    if (!wasm_v128_any_true(wasm_v128_andnot(limit, alpha))) return center;
    const v128_t first = sharpen_lanes(wasm_u16x8_extend_low_u8x16(center), wasm_u16x8_extend_low_u8x16(north),
                                       wasm_u16x8_extend_low_u8x16(south), wasm_u16x8_extend_low_u8x16(west),
                                       wasm_u16x8_extend_low_u8x16(east), wasm_u16x8_extend_low_u8x16(low),
                                       wasm_u16x8_extend_low_u8x16(high), wasm_u16x8_extend_low_u8x16(limit));
    const v128_t second = sharpen_lanes(wasm_u16x8_extend_high_u8x16(center), wasm_u16x8_extend_high_u8x16(north),
                                        wasm_u16x8_extend_high_u8x16(south), wasm_u16x8_extend_high_u8x16(west),
                                        wasm_u16x8_extend_high_u8x16(east), wasm_u16x8_extend_high_u8x16(low),
                                        wasm_u16x8_extend_high_u8x16(high), wasm_u16x8_extend_high_u8x16(limit));
    return wasm_v128_bitselect(center, wasm_u8x16_narrow_i16x8(first, second), alpha);
}

// Source and destination are separate RGBA32 images. Sharpen only the source
// resolution so upscaling can keep its existing speed and sampling behavior.
void sharpen(int32_t width, int32_t height, const uint32_t *restrict source, uint32_t *restrict output) {
    if (!valid_size(width, height) || source == output) return;
    if (width < 3 || height < 3) {
        for (int32_t i = 0; i < width * height; ++i) output[i] = source[i];
        return;
    }
    const int32_t last_row = width * (height - 1);
    for (int32_t x = 0; x < width; ++x) {
        output[x] = source[x];
        output[last_row + x] = source[last_row + x];
    }
    for (int32_t row = width; row < last_row; row += width) {
        const int32_t end = row + width - 1;
        output[row] = source[row];
        output[end] = source[end];
        int32_t i = row + 1;
        for (; i + 3 < end; i += 4) {
            const v128_t center = wasm_v128_load(source + i);
            const v128_t north = wasm_v128_load(source + i - width), south = wasm_v128_load(source + i + width);
            const v128_t west = wasm_v128_load(source + i - 1), east = wasm_v128_load(source + i + 1);
            wasm_v128_store(output + i, sharpen_four(center, north, south, west, east));
        }
        for (; i < end; ++i) {
            uint32_t pixel = source[i] & 0xff000000u;
            for (int shift = 0; shift < 24; shift += 8) {
                pixel |= (uint32_t)sharpen_channel((source[i] >> shift) & 255u, (source[i - width] >> shift) & 255u,
                                                  (source[i + width] >> shift) & 255u, (source[i - 1] >> shift) & 255u,
                                                  (source[i + 1] >> shift) & 255u) << shift;
            }
            output[i] = pixel;
        }
    }
}
