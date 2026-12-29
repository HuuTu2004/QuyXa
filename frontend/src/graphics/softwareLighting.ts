import * as T from 'three'

// SwiftShader has to shade every sample on the CPU. Both villas only use
// inverse-square bulbs, one moon and a sky light, without shadow maps.
// Share the distance calculation and use multiplied powers for highlights.
const illumination=`
  vec3 incident = ambientLightColor;
  vec3 gloss = vec3(0.);
  vec3 viewDir = normalize(vViewPosition);
  #if NUM_HEMI_LIGHTS > 0
    incident += getHemisphereLightIrradiance(hemisphereLights[0],normal);
  #endif
  #if NUM_DIR_LIGHTS > 0
    incident += directionalLights[0].color * saturate(dot(normal,directionalLights[0].direction));
  #endif
  #if NUM_POINT_LIGHTS > 0
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      {
        vec3 ray = pointLights[i].position + vViewPosition;
        float limit2 = pow2(pointLights[i].distance);
        float d2 = max(.01, dot(ray,ray));
        float lambert = dot(normal,ray);
        if(d2 < limit2 && lambert > 0.) {
          float invD = inversesqrt(d2);
          vec3 light = pointLights[i].color * (pow2(1. - pow2(d2 / limit2)) * lambert * invD / d2);
          incident += light;
          float highlight = saturate(dot(normal,normalize(ray*invD+viewDir)));
          gloss += light * pow4(pow4(highlight));
        }
      }
    }
    #pragma unroll_loop_end
  #endif
  vec3 outgoingLight = (diffuseColor.rgb * incident + 2.25 * specular * gloss) * RECIPROCAL_PI + totalEmissiveRadiance;
`
export function softwareLighting(scene:T.Scene){
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshPhongMaterial))return
    // Faces are shared with the opening, which has different light sources.
    if(o.material.emissiveMap || o.material.vertexColors)return
    o.material.onBeforeCompile=shader=>{
      const start=shader.fragmentShader.indexOf('#include <lights_phong_fragment>')
      const end=shader.fragmentShader.indexOf('#include <envmap_fragment>')
      if(start<0||end<start)return
      shader.fragmentShader=shader.fragmentShader.slice(0,start)+illumination+shader.fragmentShader.slice(end)
    }
    o.material.customProgramCacheKey=()=>'manor-cpu'
  })
}
