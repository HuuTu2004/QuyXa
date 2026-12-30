import * as T from 'three'

// The software scenes use inverse-square bulbs, a moon and a sky light.
const lighting=`
void sceneIrradiance(vec3 viewPosition, vec3 normal, out vec3 incident, out vec3 gloss) {
  incident = ambientLightColor;
  gloss = vec3(0.);
  #if NUM_HEMI_LIGHTS > 0
    incident += getHemisphereLightIrradiance(hemisphereLights[0],normal);
  #endif
  #if NUM_DIR_LIGHTS > 0
    incident += directionalLights[0].color * saturate(dot(normal,directionalLights[0].direction));
  #endif
  #if NUM_POINT_LIGHTS > 0
    #if ROOM_GLOSS
    vec3 viewDir = normalize(viewPosition);
    #endif
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      {
        vec3 ray = pointLights[i].position + viewPosition;
        float limit2 = pow2(pointLights[i].distance);
        float d2 = max(.01, dot(ray,ray));
        if(d2 < limit2) {
          float lambert = dot(normal,ray);
          if(lambert > 0.) {
            float invD = inversesqrt(d2);
            vec3 light = pointLights[i].color * (pow2(1. - pow2(d2 / limit2)) * lambert * invD * pow2(invD));
            incident += light;
            #if ROOM_GLOSS
            float highlight = saturate(dot(normal,normalize(ray*invD+viewDir)));
            gloss += light * pow4(pow4(highlight));
            #endif
          }
        }
      }
    }
    #pragma unroll_loop_end
  #endif
}`

const lightUniforms='#include <lights_pars_begin>'
const irradianceVaryings='varying vec3 incident;\nvarying vec3 gloss;\n'
const pointLightChunk=T.ShaderChunk.lights_pars_begin.replace(
  'vec3 lVector = pointLight.position - geometryPosition;',
  `vec3 lVector = pointLight.position - geometryPosition;
  if (pointLight.distance > 0.0 && dot(lVector,lVector) >= pow2(pointLight.distance)) {
    light.direction = vec3(0.0);
    light.color = vec3(0.0);
    light.visible = false;
    return;
  }`
)

// The prologue uses different light falloff and retains the stock Phong
// response. A point outside the bulb's range already has zero contribution.
export function clipSoftwarePointLighting(scene:T.Scene){
  scene.traverse(object=>{
    if(!(object instanceof T.Mesh)||!(object.material instanceof T.MeshPhongMaterial))return
    const {material}=object
    if(material.vertexColors||material.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace(lightUniforms,pointLightChunk)
    }
    material.customProgramCacheKey=()=>'clipped-point-lighting'
  })
}

function configure(material:T.MeshPhongMaterial,surface:boolean){
  // Very dark specular colors contribute little on matte scenery. Metal,
  // glass and varnished floors retain the angular highlight calculation.
  const {r,g,b}=material.specular
  const glossy=Math.max(r,g,b)>.012
  const formula=glossy?'diffuseColor.rgb * incident + 2.25 * specular * gloss':'diffuseColor.rgb * incident'
  const output=`vec3 outgoingLight = (${formula}) * RECIPROCAL_PI + totalEmissiveRadiance;`
  const lightingChunk=`${lightUniforms}\n#define ROOM_GLOSS ${Number(glossy)}\n${lighting}`
  const prepare=material.onBeforeCompile,programKey=material.customProgramCacheKey()
  material.onBeforeCompile=(shader,renderer)=>{
    prepare.call(material,shader,renderer)
    const fragment=shader.fragmentShader
    const start=fragment.indexOf('#include <lights_phong_fragment>')
    const end=fragment.indexOf('#include <envmap_fragment>')
    if(start<0||end<start)return
    const calculate=surface?'':'vec3 incident, gloss; sceneIrradiance(vViewPosition,normal,incident,gloss);\n'
    shader.fragmentShader=fragment.slice(0,start)+calculate+output+'\n'+fragment.slice(end)
    if(surface){
      shader.fragmentShader=irradianceVaryings+shader.fragmentShader
      shader.vertexShader=irradianceVaryings+shader.vertexShader.replace('#include <common>',`#include <common>\n${lightingChunk}`)
        .replace('vViewPosition = - mvPosition.xyz;',`vViewPosition = - mvPosition.xyz;
          sceneIrradiance(vViewPosition,normalize(transformedNormal),incident,gloss);`)
    }else{
      shader.fragmentShader=shader.fragmentShader.replace(lightUniforms,lightingChunk)
    }
  }
  material.customProgramCacheKey=()=>`${programKey}|room-lighting-${Number(surface)}-${Number(glossy)}`
  material.needsUpdate=true
}

// Sample lighting on small grids across large faces while sampling albedo at
// every pixel. A batch may include several walls or a floor and its trim.
function surfaceGrid(mesh:T.Mesh){
  const {geometry}=mesh
  const {position,normal,uv}=geometry.attributes
  const index=geometry.index
  if(!index||index.count%6||index.count>3600||geometry.drawRange.start!==0||geometry.drawRange.count!==Infinity||
    Object.keys(geometry.attributes).length!==3||
    !(position instanceof T.BufferAttribute)||!(normal instanceof T.BufferAttribute)||!(uv instanceof T.BufferAttribute)||
    position.itemSize!==3||normal.itemSize!==3||uv.itemSize!==2||
    position.normalized||normal.normalized||uv.normalized)return

  mesh.updateWorldMatrix(true,false)
  const world=new T.Matrix3().setFromMatrix4(mesh.matrixWorld)
  const faces:{offset:number; a:T.Vector3; horizontal:T.Vector3; vertical:T.Vector3; n:T.Vector3;
    origin:T.Vector2; right:T.Vector2; bottom:T.Vector2; columns:number; rows:number}[]=[]
  const vector=new T.Vector3(),other=new T.Vector3()
  let area=0,largeArea=0,gridVertices=0
  for(let offset=0;offset<index.count;offset+=6){
    const tl=index.getX(offset),bl=index.getX(offset+1),tr=index.getX(offset+2),br=index.getX(offset+4)
    if(index.getX(offset+3)!==bl||index.getX(offset+5)!==tr)return
    const a=new T.Vector3().fromBufferAttribute(position,tl)
    const horizontal=new T.Vector3().fromBufferAttribute(position,tr).sub(a)
    const vertical=new T.Vector3().fromBufferAttribute(position,bl).sub(a)
    const width=vector.copy(horizontal).applyMatrix3(world).length()
    const height=other.copy(vertical).applyMatrix3(world).length()
    const size=width*height
    area+=size
    if(size<20||Math.min(width,height)<1.6)continue

    const n=new T.Vector3().fromBufferAttribute(normal,tl)
    if(vector.fromBufferAttribute(position,br).sub(a).sub(horizontal).sub(vertical).lengthSq()>1e-8||
      [tr,bl,br].some(i=>vector.fromBufferAttribute(normal,i).distanceToSquared(n)>1e-8))return
    const origin=new T.Vector2(uv.getX(tl),uv.getY(tl))
    const right=new T.Vector2(uv.getX(tr),uv.getY(tr)).sub(origin)
    const bottom=new T.Vector2(uv.getX(bl),uv.getY(bl)).sub(origin)
    if(new T.Vector2(uv.getX(br),uv.getY(br)).sub(origin).sub(right).sub(bottom).lengthSq()>1e-8)return

    const columns=Math.min(44,Math.ceil(width/.48)),rows=Math.min(44,Math.ceil(height/.48))
    gridVertices+=(columns+1)*(rows+1)
    if(gridVertices>10000)return
    largeArea+=size
    faces.push({offset,a,horizontal,vertical,n,origin,right,bottom,columns,rows})
  }
  if(!faces.length||largeArea<.72*area)return

  const positions=Array.from(position.array),normals=Array.from(normal.array),uvs=Array.from(uv.array)
  const indices:number[]=[],sample=new T.Vector2()
  let next=0
  for(const {offset,a,horizontal,vertical,n,origin,right,bottom,columns,rows} of faces){
    for(;next<offset;next++)indices.push(index.getX(next))
    next+=6
    const base=positions.length/3
    for(let j=0;j<=rows;j++)for(let k=0;k<=columns;k++){
      const x=k/columns,y=j/rows
      vector.copy(a).addScaledVector(horizontal,x).addScaledVector(vertical,y)
      sample.copy(origin).addScaledVector(right,x).addScaledVector(bottom,y)
      positions.push(vector.x,vector.y,vector.z)
      normals.push(n.x,n.y,n.z)
      uvs.push(sample.x,sample.y)
      if(j&&k){
        const br=base+j*(columns+1)+k,bl=br-1,tr=br-columns-1,tl=tr-1
        indices.push(tl,bl,tr,bl,br,tr)
      }
    }
  }
  for(;next<index.count;next++)indices.push(index.getX(next))
  return new T.BufferGeometry().setIndex(indices)
    .setAttribute('position',new T.Float32BufferAttribute(positions,3))
    .setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    .setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
}

export function softwareLighting(scene:T.Scene){
  const planes=new Map<T.MeshPhongMaterial,T.MeshPhongMaterial>()
  const cast=new Map<T.MeshPhongMaterial,T.MeshPhongMaterial>()
  const materials=new Set<T.MeshPhongMaterial>()

  function castMaterial(material:T.Material){
    if(!(material instanceof T.MeshPhongMaterial)||!material.vertexColors||material.transparent||
      material.normalMap||material.bumpMap||material.specularMap||material.envMap)return material
    let variant=cast.get(material)
    if(!variant){
      // Face and clothing atlases are shared with scenes that use other lights.
      variant=material.clone()
      variant.onBeforeCompile=material.onBeforeCompile
      variant.customProgramCacheKey=material.customProgramCacheKey
      configure(variant,false)
      cast.set(material,variant)
    }
    return variant
  }

  scene.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    if(Array.isArray(o.material)){
      o.material=o.material.map(castMaterial)
      return
    }
    if(!(o.material instanceof T.MeshPhongMaterial))return
    const {material}=o
    if(material.vertexColors){o.material=castMaterial(material);return}
    if(material.emissiveMap)return
    const canSample=!(o instanceof T.InstancedMesh||o instanceof T.SkinnedMesh)&&
      material.side===T.FrontSide&&!material.transparent&&!material.alphaTest&&
      !material.normalMap&&!material.bumpMap&&!material.displacementMap&&!material.envMap
    const grid=canSample?surfaceGrid(o):undefined
    if(!grid){materials.add(material);return}
    let litSurface=planes.get(material)
    if(!litSurface){
      litSurface=material.clone()
      configure(litSurface,true)
      planes.set(material,litSurface)
    }
    o.geometry.dispose()
    o.geometry=grid
    o.material=litSurface
  })
  for(const material of materials)configure(material,false)
}
