import type {Position} from '../core/collision.ts'
import type {Level,Place} from './layout.ts'

export type Body={level:Level;ax:number;az:number;bx:number;bz:number;clearance:number}

// Project the centre onto the solid's axis. A point-sized axis represents
// a standing person. The radius includes the player's own shoulder width.
export function contact(p:Position,b:Body){
  const dx=b.bx-b.ax,dz=b.bz-b.az,x=p.x-b.ax,z=p.z-b.az
  const u=Math.max(0,Math.min(1,(x*dx+z*dz)/(dx*dx+dz*dz||1)))
  const nx=x-u*dx,nz=z-u*dz
  return {nx,nz,d2:nx*nx+nz*nz}
}
export function person(level:Level,x:number,z:number):Body{
  return {level,ax:x,az:z,bx:x,bz:z,clearance:.498}
}
interface Hinge {
  position:{x:number;z:number}
  rotation:{y:number}
}

// Sample the arc of the far corner as well as its final angle so the leaf
// cannot cross a shoulder when a slow frame combines several animation steps.
export function swing(p:Place,solids:Body[],hinge:Hinge,level:Level,width:number,dest:number,k:number,offset=0,guests:readonly Place[]=[]){
  const {x:ax,z:az}=hinge.position
  const shape=(angle:number):Body=>({
    level,ax,az,bx:ax+width*Math.cos(angle+offset),bz:az-width*Math.sin(angle+offset),clearance:.317
  })
  const start=hinge.rotation.y,change=(dest-start)*k
  const n=Math.max(1,Math.ceil(Math.abs(width*change)/.048))
  let b=shape(start)
  if(Math.abs(change)<1e-6){solids.push(b);return}
  const near=[p,...guests].filter(q=>q.level===level&&(q.x-ax)**2+(q.z-az)**2<=(width+b.clearance)**2)
  for(let j=1;j<=n;j++){
    const angle=start+change*j/n
    const next=shape(angle)
    if(near.some(q=>{
      const d=contact(q,next).d2
      return d<b.clearance**2&&d<contact(q,b).d2
    }))break
    b=next;hinge.rotation.y=angle
  }
  solids.push(b)
}

export function slide(p:Place,dx:number,dz:number,solids:readonly Body[]){
  for(const b of solids){
    if(p.level!==b.level)continue
    const q=contact({x:p.x+dx,z:p.z+dz},b)
    if(q.d2>=b.clearance**2)continue
    const hit=contact(p,b)
    if(q.d2>=hit.d2)continue
    const dot=hit.nx*dx+hit.nz*dz
    if(dot>=0)continue
    // Retain only the component parallel to the surface at contact.
    const correction=dot/Math.max(.000001,hit.d2)
    dx-=correction*hit.nx
    dz-=correction*hit.nz
  }
  return {dx,dz}
}
export function blocked(before:Place,next:Place,solids:readonly Body[]){
  return solids.some(b=>{
    if(b.level!==next.level)return false
    const d=contact(next,b).d2
    return d<b.clearance**2-1e-9&&(next.level!==before.level||d<contact(before,b).d2-1e-9)
  })
}
