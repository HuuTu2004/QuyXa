import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export type XYZ=readonly [number,number,number]
const vec=(p:XYZ)=>new T.Vector3(...p)
export const sides=[-1,1]

export function batch(parent:T.Object3D) {
  const layers=new Map<T.Material,T.BufferGeometry[]>()
  function add(g:T.BufferGeometry,xyz:XYZ,m:T.Material,tint=0xffffff,angle:XYZ=[0,0,0]) {
    const c=new T.Color(tint)
    const colors=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...angle)))
    g.translate(...xyz)
    // Rounded boxes already have separate vertices. Index those so the rest
    // of the batch can keep reusing shared vertices across triangles.
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    if(!layers.has(m))layers.set(m,[])
    layers.get(m)!.push(g)
  }
  const box=(p:XYZ,d:XYZ,m:T.Material,t?:number,r=0,a?:XYZ)=>add(r?new RoundedBoxGeometry(...d,1,r):new T.BoxGeometry(...d),p,m,t,a)
  const ball=(p:XYZ,d:XYZ,m:T.Material,t?:number,a?:XYZ)=>add(new T.SphereGeometry(1,12,9).scale(...d),p,m,t,a)
  const plane=(p:XYZ,d:readonly [number,number],m:T.Material,t?:number,a?:XYZ)=>add(new T.PlaneGeometry(...d),p,m,t,a)
  function rod(a:XYZ,b:XYZ,r:number,m:T.Material,t?:number,r2=r,n=8){
    const start=vec(a),end=vec(b)
    const g=new T.CylinderGeometry(r2,r,start.distanceTo(end),n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec([0,1,0]),end.clone().sub(start).normalize()))
    add(g,start.lerp(end,.5).toArray(),m,t)
  }
  function pipe(points:XYZ[],r:number,m:T.Material,t?:number){
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)),16,r,6),[0,0,0],m,t)
  }
  function finish(){
    for(const [m,pieces] of layers){
      parent.add(new T.Mesh(mergeGeometries(pieces),m))
    }
    layers.clear()
  }
  return {add,box,ball,plane,rod,pipe,finish}
}

export function glow(parent:T.Object3D,map:T.Texture|null,p:XYZ,color:T.ColorRepresentation,size:number,opacity:number){
  const sprite=new T.Sprite(new T.SpriteMaterial({map,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  sprite.scale.set(size,size,1);sprite.position.set(...p);parent.add(sprite)
  return sprite
}
