import * as THREE from 'three'

const { sin, cos, abs, min, max, sqrt, pow, PI } = Math
const clamp = (x:number) => max(0, min(1, x))
function smooth(a:number, b:number, x:number) {
  x = clamp((x - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const sq = (x:number) => x * x
const bell = (x:number, y:number) => Math.exp(-sq(x) - sq(y))

// Keep separate moving parts, batching all the strands, fingers, teeth, etc.
// on each part into a single indexed buffer.
class Surface {
  p:number[] = []
  color:number[] = []
  uv:number[] = []
  morph:number[] = []
  indices:number[] = []
  patch(w:number, h:number, vertex:(u:number,v:number,i:number,j:number)=>number[]) {
    const base = this.p.length / 3
    for (let j = 0; j <= h; j++) {
      for (let i = 0; i <= w; i++) {
        const [x, y, z, r = 1, g = r, b = r, u = i / w, v = j / h, dx = 0, dy = 0, dz = 0] =
          vertex(i / w, j / h, i, j)
        this.p.push(x, y, z)
        this.color.push(r, g, b)
        this.uv.push(u, v)
        this.morph.push(dx, dy, dz)
        if (!i || !j) continue
        const k = base + j * (w + 1) + i
        this.indices.push(k - w - 2, k - w - 1, k, k, k - 1, k - w - 2)
      }
    }
    return this
  }
  mesh(parent:THREE.Object3D, material:THREE.Material, moving = false) {
    const g = new THREE.BufferGeometry()
    const attr = (data:number[], dim = 3) => new THREE.Float32BufferAttribute(data, dim)
    g.setIndex(this.indices)
    g.setAttribute('position', attr(this.p))
    g.setAttribute('color', attr(this.color))
    g.setAttribute('uv', attr(this.uv, 2))
    if (moving) {
      g.morphTargetsRelative = true
      g.morphAttributes.position = [attr(this.morph)]
    }
    g.computeVertexNormals()
    const obj = new THREE.Mesh(g, material)
    parent.add(obj)
    return obj
  }
}

// Rows are [height, half width, half depth, forward offset].
function profile(rows:number[][], y:number) {
  let i = 0
  while (i < rows.length - 2 && y > rows[i + 1][0]) i++
  const a = rows[i], b = rows[i + 1], c = rows[i - 1] || a, d = rows[i + 2] || b
  const t = clamp((y - a[0]) / (b[0] - a[0]))
  return [1, 2, 3].map(n => a[n] + .5 * t * (
    b[n] - c[n] + t * (2*c[n] - 5*a[n] + 4*b[n] - d[n] +
    t * (3*(a[n]-b[n]) + d[n] - c[n]))))
}

function makeTexture(w:number, h:number, sample:(x:number,y:number)=>number[]) {
  const data = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < w*h; i++) {
    const [r, g, b] = sample((i % w)/w, Math.floor(i/w)/h)
    data[4*i] = r
    data[4*i+1] = g
    data[4*i+2] = b
    data[4*i+3] = 255
  }
  const tex = new THREE.DataTexture(new Uint8Array(data.buffer), w, h)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipMapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return tex
}

function makeNoise(random:()=>number) {
  const noise = Float32Array.from({length: 65536}, () => random() - .5)
  function at(i:number, j:number) { return noise[(i & 255) + (j & 255) * 256] }
  return (x:number, y:number) => {
    const a = Math.floor(x), b = Math.floor(y), i = x-a, j = y-b
    return (1-j) * ((1-i)*at(a,b) + i*at(a+1,b)) + j * ((1-i)*at(a,b+1) + i*at(a+1,b+1))
  }
}

// Facial landmarks in millimetres, with the origin near the bridge of the nose.
// The sockets and mouth use the same contours for the sculpt and the paint.
function socket(x:number, y:number) {
  const dx = abs(x) - 62
  return sqrt(sq(dx/43) + sq((y - 42 - .095*dx - 5*(1 - sq(dx/43)))/23))
}
function lips(x:number, y:number) {
  const u = (y+97)/43
  return sqrt(sq(x/(48 - 7*u)) + sq(u))
}
function paintFace(random:()=>number, noise:(x:number,y:number)=>number) {
  return makeTexture(400, 520, (u:number,v:number) => {
    const x = u*320-160, y = v*416-184
    const fine = noise(x*.58,y*.58), grain = random()-.5
    const p = x + 1.3*fine + noise(x*.12,y*.12)*3
    const q = y + 1.2*fine + noise(x*.17,y*.17)*3
    const a = abs(p)
    const eye = socket(p,q), mouth = lips(p,q)
    const blotch = noise(x*.025,y*.024)
    const mottling = fine*23 + noise(x*.13,y*.13)*31 + blotch*49 + grain*31
    const bruise = max(
      .72*bell((a-60)/52,(q-36)/47), .42*bell((a-105)/29,(q+40)/36),
      .78*bell(p/60,(q+97)/66), .3*bell(p/23,(q+25)/14),
      .3*bell((a-32)/9,(q-52)/29), .54*smooth(93,143,a), .73*smooth(122,194,q))
    let c = (204 + mottling) * (1-bruise)
    const brow = bell((a-64)/42, (q-81+sq((a-68)/15))/6)
    const line = abs(noise((x+fine*1.1)/25, y*.023) + .3*noise(p*.2,q*.045))
    const vein = smooth(.045,0,line) * smooth(.09,.4,noise(x*.035,y*.028))
    c *= (1-.89*brow)*(1-.42*vein)
    const drip = a + q*.08 + noise(p*.014,q*.038)*5
    const tear = max(
      bell((drip-36)/2,(q-14)/52), bell((drip-48)/7,(q-21)/76),
      bell((drip-68)/2.3,(q-22)/126), bell((drip-79)/3,(q-18)/46),
      bell((drip-19)/1.7,(q+23)/23), bell((drip-40)/7,(q+139)/49))
    const crust = smooth(1.6,.89,mouth) + .62*smooth(1.6,.83,eye)
    const blood = clamp(tear*(1.45+blotch+grain*.45)*smooth(67,28,q) +
      crust + smooth(.33,.47,blotch+fine*.22)*.5)
    const holes = max(smooth(1.16,.77,eye), smooth(1.045,.86,mouth),
      bell((a-16)/7,(q+21-.16*(a-16))/3))
    const d = c * (1-.87*blood)*(1-holes)
    const red = blood * (1-holes) * (43 + 40*fine + grain*22)
    return [d+red+3, d*.994+3, d*.935+5+bruise*4]
  })
}

const skull = [
  [-184,1,2,68], [-175,49,53,68], [-144,80,96,42], [-86,108,129,16],
  [-36,120,150,-3], [17,136,156,-12], [64,134,158,-13], [113,133,155,-11],
  [158,123,144,-13], [202,93,104,-13], [223,58,65,-13], [232,1,2,-13]
]

function sculpt(x:number, y:number) {
  const a = abs(x), eye = socket(x,y), mouth = lips(x,y)
  // Cheekbones, temples, eye lids and sockets.
  let z = 8*bell((a-80)/30,(y-5)/20) - 17*bell((a-90)/29,(y+49)/42)
  z += -33*bell((a-61)/49,(y-44)/32) + 13*bell(eye/.78,0) +
    10*bell((a-63)/53,(y-80)/15) + 4*bell((eye-1.08)/.18,0)
  // Narrow nose, nostrils, vertical groove and creases at the cheeks.
  z += 25*bell(x/15,(y-15)/49) + 24*bell(x/16,(y+12)/14) +
    12*bell((a-19)/9,(y+15)/9) - 10*bell((a-15)/7,(y+21)/4) -
    4*bell(x/4,(y+41)/12) - 6*bell((a-36+.42*(y+30))/5,(y+49)/42)
  z += 11*bell((mouth-1.08)/.15,0) - 74*smooth(1.02,.68,mouth)
  return z
}

function createHead(head:THREE.Object3D, random:()=>number, facePaint:THREE.Texture) {
  const skin = new THREE.MeshPhongMaterial({
    map: facePaint, emissiveMap: facePaint, emissive: 0xffffff, emissiveIntensity: .065,
    specular: 0x292827, specularMap: facePaint, shininess: 21, vertexColors: true,
    bumpMap: facePaint, bumpScale: .0012, side: THREE.DoubleSide
  })
  const face = new Surface().patch(132,100,(u:number,v:number) => {
    const y = 416*v - 184
    // Extra tessellation across the face, lower density on the back.
    const t = (u-.5)*2, angle = t*1.77 + t*t*t*(PI-1.77)
    const [w,d,c] = profile(skull,y)
    const x = sin(angle)*w, front = smooth(.03,.58,cos(angle))
    const z = cos(angle)*d + c + front*sculpt(x,y)
    const shade = .022+.978*front
    const jaw = smooth(-52,-137,y)
    return [x*.001,y*.001,z*.001,shade,shade,shade,x/320+.5,v,
      x*.00017*jaw, -.103*jaw, -.014*jaw]
  }).mesh(head, skin, true)

  // Embedded pinpoints stay visible even when the player's light is off.
  const pupils = new Surface()
  for (const s of [-1,1]) pupils.patch(10,7, (u:number,v:number) => {
    const t = u*2*PI, r = sin(v*PI)*.0052
    const c = smooth(.10,.78,cos(t)*sin(v*PI))
    return [.06*s + sin(t)*r, .046 - cos(v*PI)*.0058, .1195 + cos(t)*r,c]
  })
  pupils.mesh(head, new THREE.MeshBasicMaterial({ color:0xffefcd, vertexColors:true, side:THREE.DoubleSide }))

  const enamel = new THREE.MeshPhongMaterial({
    vertexColors:true, side:THREE.DoubleSide, specular:0x372922, shininess:14,
    emissive:0x090604
  })
  const teeth = new Surface()
  for (const row of [-1,1]) {
    for (let i = -4; i<=4; i++) {
      const x = i*(row === 1 ? .009 : .0102)
      const y = -.097 + row*.043*sqrt(1-sq(x/(row === 1 ? .041 : .052)))
      const z = (row === 1 ? .138 : .131) - .009*sq(i/4)
      const length = .009 + random()*.011 + (abs(i)===3 ? .009 : 0)
      const skew = (random()-.5)*.007
      teeth.patch(7,6, (u:number,v:number) => {
        const r = (.0046 + random()*.0007) * (1-pow(v,abs(i)===3 ? 1.8 : 6))
        const c = (.14+random()*.15) * (.23 + .77*sin(PI*v*.7))
        const h = y + row*(.004-v*length)
        const jaw = smooth(-52,-137,y*1000)
        return [x + r*sin(u*2*PI) + skew*v, h, z + r*cos(u*2*PI),
          c, c*.83, c*.58, u,v,x*jaw*.17,-jaw*.103,-jaw*.014]
      })
    }
  }
  const bite = teeth.mesh(head,enamel,true)
  return (value:number) => { face.morphTargetInfluences![0] = bite.morphTargetInfluences![0] = value }
}

function createHair(head:THREE.Object3D, random:()=>number) {
  const hair = new Surface()
  const droop:number[] = []
  // Broad locks cover the scalp. Finer loose strands curl past the cheeks.
  for (const s of [-1,1]) {
    for (let i = 0; i < 106; i++) {
      const fine = i >= 46, wisps = i >= 96
      const start = s * (.52 + (PI-.52)*(fine ? random() : i/45))
      const angle = wisps ? (random()-.53)*.99 : start
      const width = fine ? .00033 + .0012*random() : .017 + random()*.01
      const length = .44 + random()*.52 + (fine ? .16 : 0)
      const radius = .177 + random()*.027 + (fine ? .012 : 0)
      const wave = random()*PI*2, curl = .021 + .034*random()
      const ink = .002 + .007*random()
      const steps = wisps ? 55 : Math.abs(start) < 1.05 ? 34 : 21
      hair.patch(fine ? 1 : 2, steps, (u:number, v:number, k:number) => {
        const t = min(v*4, 1), d = max((v-.25)/.75,0)
        const a = angle + sin(wave+d*12)*curl + .021*sin(wave+25*d)
        const radial = radius * sin(t*1.48) * (1 + .13*sin(d*PI))
        const spread = (u-.5)*2*width*(1-.99*pow(d,1.8))
        const r = radial + (k === 1 && !fine ? .004 : 0)
        const x = r*sin(a) + cos(a)*spread - .026*(1-t) + .024*d*sin(8*d+wave)
        const z = r*cos(a) - sin(a)*spread - .016*(1-d) + .012*sin(22*d+wave)*d
        const y = .11 + (.131 + sin(wave)*.006)*cos(t*PI/2) - d*length
        const c = ink * (.68 + .32*random())
        // As the head bows the loose hair falls vertically and sweeps over
        // the face. The long lengths at the back hang behind the shoulders.
        const fall = d*length
        const cover = smooth(1.13,.48,abs(angle))*smooth(0,.81,t)
        droop.push(.17*fall - sin(angle)*.162*cover, .31*fall,
          .7*fall - .28*fall*smooth(0,-1,cos(a)) + .027*cover)
        return [x,y,z,c*.84,c*.89,c,u,v,
          (.055 + .046*sin(4*d+wave))*d, .024*d, -.056*d]
      })
    }
  }
  const locks = hair.mesh(head,new THREE.MeshPhongMaterial({
    side:THREE.DoubleSide, specular:0x16191a, shininess:18, vertexColors:true
  }),true)
  locks.geometry.morphAttributes.position!.push(new THREE.Float32BufferAttribute(droop,3))
  locks.updateMorphTargets()
  return locks
}

// Reuse the sculpt, jaw and simulated locks on the creature outside the bus.
export function createVisage(parent:THREE.Object3D) {
  let seed=1093
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const jaw=createHead(parent,random,paintFace(random,makeNoise(random)))
  const hair=createHair(parent,random)
  return (mouth:number,wind:number)=>{
    jaw(mouth)
    hair.morphTargetInfluences![0]=wind
    hair.morphTargetInfluences![1]=.16
  }
}
