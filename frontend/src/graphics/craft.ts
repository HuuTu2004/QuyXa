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
export function kit(root:T.Object3D){
  function put<O extends T.Object3D>(o:O,x:number,y:number,z:number,parent=root){
    parent.add(o);o.position.set(x,y,z);return o
  }
  const mesh=<M extends T.Material>(g:T.BufferGeometry,m:M,x:number,y:number,z:number,parent?:T.Object3D)=>put(new T.Mesh(g,m),x,y,z,parent)
  const group=(x:number,y:number,z:number,parent?:T.Object3D)=>put(new T.Group(),x,y,z,parent)
  const box=(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=0,p?:T.Object3D)=>mesh(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,p)
  const ball=(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,p?:T.Object3D)=>mesh(new T.SphereGeometry(1,w<.03?8:14,w<.03?5:9).scale(w,h,d),m,x,y,z,p)
  const panel=(m:T.Material,x:number,y:number,z:number,w:number,h:number,p?:T.Object3D)=>mesh(new T.PlaneGeometry(w,h),m,x,y,z,p)
  const floor=(...args:Parameters<typeof panel>)=>{const o=panel(...args);o.rotation.x=-Math.PI/2;return o}
  function pipe(m:T.Material,points:readonly (readonly number[])[],r:number,p?:T.Object3D,segments=20){
    const curve=new T.CatmullRomCurve3(points.map(a=>vec(...a)))
    return mesh(new T.TubeGeometry(curve,segments,r,7),m,0,0,0,p)
  }
  function rod(m:T.Material,a:readonly number[],b:readonly number[],r:number,end=r,p?:T.Object3D){
    const start=vec(...a),d=vec(...b).sub(start),center=start.addScaledVector(d,.5)
    const o=mesh(new T.CylinderGeometry(end,r,d.length(),Math.max(r,end)<.04?7:14),m,center.x,center.y,center.z,p)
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
    if (merged) {
      root.add(new T.Mesh(merged, material))
      for (const piece of pieces) piece.dispose()
    } else {
      for (const piece of pieces) root.add(new T.Mesh(piece, material))
    }
  }
  return root
}

export function rainfall(scene:T.Object3D,n:number,width:number,height:number,depth:number,opacity:number){
  const v=new Float32Array(n*6),rng=rand()
  for(let i=0;i<n*6;i+=6){
    v[i]=(rng()-.5)*width;v[i+3]=v[i]+.031
    v[i+1]=rng()*height;v[i+4]=v[i+1]+.07+rng()*.17
    v[i+2]=v[i+5]=(rng()-.5)*depth
  }
  const g=new T.BufferGeometry(),xyz=new T.BufferAttribute(v,3)
  g.setAttribute('position',xyz)
  const rain=new T.LineSegments(g,new T.LineBasicMaterial({color:0xa4dcf1,transparent:true,opacity,depthWrite:false}))
  scene.add(rain)
  return (dt:number)=>{
    for(let i=1;i<v.length;i+=6){
      const dy=-dt*(5+i%17*.17)
      const delta=v[i]+dy<0?height+dy:dy
      v[i]+=delta;v[i+3]+=delta
    }
    xyz.needsUpdate=true
  }
}
