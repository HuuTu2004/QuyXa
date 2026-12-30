// World metres in the ground plane. Bounds and reserved regions constrain the
// player's centre. Fixtures describe actual geometry before shoulder clearance.
export type Position={x:number;z:number}
export type Bounds=readonly [minX:number,maxX:number,minZ:number,maxZ:number]
export type Fixture=Position & {width:number;depth:number;mirrorX?:boolean}
export type FloorPlan=ReturnType<typeof createFloorPlan>

const {min,max,hypot}=Math
const mm=(v:number)=>Math.sign(v)*Math.round(Math.abs(v)*1000)/1000

export function createFloorPlan(bounds:Bounds,fixtures:Record<string,Fixture>,radius=.28,reserved:Bounds[]=[]){
  const [left,right,front,back]=bounds
  const zones=reserved.slice()
  for(const {x,z,width,depth,mirrorX} of Object.values(fixtures)){
    const w=width/2+radius,d=depth/2+radius
    for(const cx of mirrorX?[x,-x]:[x]){
      // A snapshot rounded to millimetres must never fall inside a solid.
      zones.push([mm(cx-w),mm(cx+w),mm(z-d),mm(z+d)])
    }
  }
  function contains({x,z}:Position){
    return left<=x&&x<=right&&front<=z&&z<=back&&
      !zones.some(([l,r,f,b])=>l<x&&x<r&&f<z&&z<b)
  }

  // Intersect the entire segment with open slabs. Touching a face or moving
  // parallel to it is legal. The Go simulation uses the same contact rules.
  function hit(p:Position,x:number,z:number){
    const dx=x-p.x,dz=z-p.z
    let time=1,side=false,edge=0
    for(const [l,r,f,b] of zones){
      if(max(p.x,x)<=l||min(p.x,x)>=r||max(p.z,z)<=f||min(p.z,z)>=b)continue
      const nearX=dx>0?l:r,nearZ=dz>0?f:b
      const tx=dx?(nearX-p.x)/dx:-Infinity,tz=dz?(nearZ-p.z)/dz:-Infinity
      const endX=dx?((dx>0?r:l)-p.x)/dx:Infinity
      const endZ=dz?((dz>0?b:f)-p.z)/dz:Infinity
      const start=max(tx,tz)
      if(start<0||start>=min(endX,endZ)||start>time||(start===time&&(side||tx<tz)))continue
      time=start
      side=tx>=tz
      edge=side?nearX:nearZ
    }
    return time<1?{time,side,edge}:null
  }
  function move(p:Position,dx:number,dz:number){
    if(!dx&&!dz)return
    let x=min(right,max(left,p.x+dx)),z=min(back,max(front,p.z+dz))
    // At most one contact per axis. Consume the remaining tangential motion.
    for(let i=0;i<2;i++){
      const contact=hit(p,x,z)
      if(!contact)break
      if(contact.side){
        p.x=x=contact.edge
        p.z+=(z-p.z)*contact.time
      }else{
        p.x+=(x-p.x)*contact.time
        p.z=z=contact.edge
      }
    }
    p.x=x
    p.z=z
  }

  // Only build a visibility graph when an automatic walk actually needs a
  // detour. Give corners a little extra clearance for quantized network input.
  const clear=(p:Position,q:Position)=>!hit(p,q.x,q.z)
  const distance=(a:Position,b:Position)=>hypot(a.x-b.x,a.z-b.z)
  function graph(){
    const points:Position[]=[]
    for(const [l,r,f,b] of zones)for(const x of [l-.075,r+.075])for(const z of [f-.075,b+.075]){
      // Preserve a path when a corner is very close to the outer wall.
      const q={x:min(right,max(left,x)),z:min(back,max(front,z))}
      if(contains(q))points.push(q)
    }
    const costs=points.map(a=>points.map(b=>clear(a,b)?distance(a,b):Infinity))
    for(let k=0;k<points.length;k++)for(const row of costs){
      if(!Number.isFinite(row[k]))continue
      for(let j=0;j<points.length;j++)row[j]=min(row[j],row[k]+costs[k][j])
    }
    return {points,costs}
  }
  let routes:ReturnType<typeof graph>|undefined
  let destination:{x:number;z:number;remaining:number[]}|undefined
  function waypoint(p:Position,goal:Position){
    if(clear(p,goal))return goal
    const {points,costs}=routes??=graph()
    if(!destination||destination.x!==goal.x||destination.z!==goal.z){
      // Nearby starts on an automatic walk reuse the same cost from each corner.
      const last=points.map(q=>clear(q,goal)?distance(q,goal):Infinity)
      const remaining=costs.map(row=>{
        let best=Infinity
        for(let j=0;j<last.length;j++)best=min(best,row[j]+last[j])
        return best
      })
      destination={x:goal.x,z:goal.z,remaining}
    }
    let next=p,best=Infinity
    for(let i=0;i<points.length;i++){
      const q=points[i]
      const first=distance(p,q)
      const total=first+destination.remaining[i]
      if(first<.01||total>=best||!clear(p,q))continue
      best=total;next=q
    }
    return next
  }
  return {bounds,radius,zones,contains,move,waypoint}
}
