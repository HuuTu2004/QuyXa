import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const {smoothstep:step,lerp,clamp}=T.MathUtils
export function rand(seed=475){
  return ()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
}
export const vec=(...p:number[])=>new T.Vector3(...p)
export const lit=(color:T.ColorRepresentation,map:T.Texture|null=null,props:T.MeshPhongMaterialParameters={})=>new T.MeshPhongMaterial({color,map,shininess:13,specular:0x171614,...props})
export const flat=(color:T.ColorRepresentation,map:T.Texture|null=null,props:T.MeshBasicMaterialParameters={})=>new T.MeshBasicMaterial({color,map,...props})
export function kit(root:T.Object3D,simple=false){
  function put<O extends T.Object3D>(o:O,x:number,y:number,z:number,parent=root){
    parent.add(o);o.position.set(x,y,z);return o
  }
  const mesh=<M extends T.Material>(g:T.BufferGeometry,m:M,x:number,y:number,z:number,parent?:T.Object3D)=>put(new T.Mesh(g,m),x,y,z,parent)
  const group=(x:number,y:number,z:number,parent?:T.Object3D)=>put(new T.Group(),x,y,z,parent)
  function box(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=0,p?:T.Object3D){
    const round=r>0&&(!simple||r>=.045)
    return mesh(round?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,p)
  }
  function ball(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,p?:T.Object3D){
    const small=w<.03
    const segments=simple?(small?6:9):(small?8:14),rings=simple?(small?4:6):(small?5:9)
    return mesh(new T.SphereGeometry(1,segments,rings).scale(w,h,d),m,x,y,z,p)
  }
  const panel=(m:T.Material,x:number,y:number,z:number,w:number,h:number,p?:T.Object3D)=>mesh(new T.PlaneGeometry(w,h),m,x,y,z,p)
  const floor=(...args:Parameters<typeof panel>)=>{const o=panel(...args);o.rotation.x=-Math.PI/2;return o}
  function pipe(m:T.Material,points:readonly (readonly number[])[],r:number,p?:T.Object3D,segments=20){
    const curve=new T.CatmullRomCurve3(points.map(a=>vec(...a)))
    return mesh(new T.TubeGeometry(curve,simple?Math.max(5,Math.round(segments*.65)):segments,r,simple?5:7),m,0,0,0,p)
  }
  function rod(m:T.Material,a:readonly number[],b:readonly number[],r:number,end=r,p?:T.Object3D){
    const start=vec(...a),d=vec(...b).sub(start),center=start.addScaledVector(d,.5)
    const small=Math.max(r,end)<.04
    const segments=simple?(small?5:10):(small?7:14)
    const o=mesh(new T.CylinderGeometry(end,r,d.length(),segments),m,center.x,center.y,center.z,p)
    o.quaternion.setFromUnitVectors(vec(0,1,0),d.normalize())
    return o
  }
  return {put,mesh,group,box,ball,panel,floor,pipe,rod}
}

// Batch stationary meshes in local space; hinges, loose cloth and limbs stay independent.
export function batch<O extends T.Object3D>(root:O){
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert()
  const layers = new Map<string,{material:T.Material; pieces:T.BufferGeometry[]}>()
  root.traverse(object => {
    if (!(object instanceof T.Mesh)) return
    const geometry:T.BufferGeometry = object.geometry
    const material:T.Material = object.material
    const piece = geometry.clone()
    piece.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, object.matrixWorld))

    // Procedural parts may omit UVs or carry vertex colours. Merging is only
    // valid when every part supplies the same attributes in the same format.
    const attributes = Object.keys(piece.attributes).sort().map(name => {
      const a = piece.getAttribute(name)
      return [name, a.itemSize, a.normalized, a.array.constructor.name].join(':')
    })
    const key = material.uuid + (piece.index ? '/indexed/' : '/flat/') + attributes.join(',')
    const layer = layers.get(key)
    if (layer) layer.pieces.push(piece)
    else layers.set(key, {material, pieces:[piece]})
  })
  root.clear()
  for (const {material,pieces} of layers.values()) {
    const merged = pieces.length > 1 ? mergeGeometries(pieces) : null
    for (const geometry of merged ? [merged] : pieces) {
      const mesh = new T.Mesh(geometry, material)
      // Geometry is already in the parent group's local coordinates.
      mesh.matrixAutoUpdate = false
      root.add(mesh)
    }
    if (merged) {
      for (const piece of pieces) piece.dispose()
    }
  }
  return root
}

// Each pair wraps around its first vertex so a streak keeps its shape at the floor.
// Only the elapsed distance changes on the CPU; all vertex data stays static.
export function fallingLines(parent:T.Object3D,positions:Float32Array,bottom:number,height:number,
  speed:(offset:number)=>number,style:T.LineBasicMaterialParameters){
  const dropData=new Float32Array(positions.length/3*2)
  let minTrail=0,maxTrail=0
  for(let i=0,j=0;i<positions.length;i+=6,j+=4){
    const y=positions[i+1],trail=positions[i+4]-y
    dropData[j]=dropData[j+2]=y
    dropData[j+1]=dropData[j+3]=speed(i)
    minTrail=Math.min(minTrail,trail)
    maxTrail=Math.max(maxTrail,trail)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  geometry.setAttribute('rainDrop',new T.BufferAttribute(dropData,2))
  geometry.computeBoundingBox()
  const bounds=geometry.boundingBox!
  bounds.min.y=Math.min(bounds.min.y,bottom+minTrail)
  bounds.max.y=Math.max(bounds.max.y,bottom+height+maxTrail)
  geometry.boundingSphere=bounds.getBoundingSphere(new T.Sphere())

  const elapsed={value:0}
  geometry.userData.rain={elapsed,bottom,height}
  const material=new T.LineBasicMaterial(style)
  material.onBeforeCompile=shader=>{
    shader.uniforms.rainElapsed=elapsed
    shader.uniforms.rainBottom={value:bottom}
    shader.uniforms.rainHeight={value:height}
    shader.vertexShader=`
      attribute vec2 rainDrop;
      uniform float rainElapsed, rainBottom, rainHeight;
      ${shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float fall = rainElapsed * rainDrop.y;
        float wraps = ceil(max(0.0, rainBottom - rainDrop.x + fall) / rainHeight);
        transformed.y += wraps * rainHeight - fall;
      `)}`
  }
  parent.add(new T.LineSegments(geometry,material))
  const drops=positions.length/6
  return (dt:number,density=1)=>{
    elapsed.value+=dt
    const count=2*Math.floor(drops*density)
    if(count!==geometry.drawRange.count)geometry.setDrawRange(0,count)
  }
}

export function rainfall(scene:T.Object3D,n:number,width:number,height:number,depth:number,opacity:number){
  const v=new Float32Array(n*6),rng=rand()
  for(let i=0;i<n*6;i+=6){
    v[i]=(rng()-.5)*width;v[i+3]=v[i]+.031
    v[i+1]=rng()*height;v[i+4]=v[i+1]+.07+rng()*.17
    v[i+2]=v[i+5]=(rng()-.5)*depth
  }
  return fallingLines(scene,v,0,height,i=>5+(i+1)%17*.17,{color:0xa4dcf1,transparent:true,opacity,depthWrite:false})
}
