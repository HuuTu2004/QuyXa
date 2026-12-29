import {createFloorPlan,type Bounds,type Position} from '../core/collision.ts'
import {blocked,slide,type Body} from './physics.ts'

export const rise=3.45
export const rooms=[-4,-8,-12,-16,-20,-24,-28]
export const lastDoor=rooms[6],shutterZ=lastDoor-1.4
export const pathLights=[12.73,17.37,20.83]
export const planters=[{x:4.99,z:15.52,width:5.36,depth:5.37},{x:-5.04,z:19.65,width:5.25,depth:1.31}]
export const studyX=4.68,studyScale=.764
export const study=(x:number,z:number)=>({x:studyX-x*studyScale,z:-10-z})
export const inStudy=(x:number,z:number)=>x>1.67&&z>2.48
export type Level=0|1|2
export interface Place extends Position {level:Level}
export interface Pose extends Place {yaw:number; pitch:number}
export interface Access {gate:boolean; front:boolean; shut:boolean; refuge:boolean; lastRoom:boolean}

export function elevation({level,x,z}:Place){
  if(level===0&&Math.abs(x)<1.13&&z>=0&&z<=6)return (6-z)*rise/6
  if(level===1&&x< -1.9&&z>0)return rise+Math.min(z/6,1)*rise
  return level*rise
}

// Bounds describe the player's centre. Each moving door selects one of a
// small set of cached plans, shared by collision, directions and F3.
function ground(open:boolean){
  const sides:Bounds[]=[
    [-10,-6.85,-4,9.7],[7.03,10,-4,9.7],
    [-1.47,-.89,-4,6.22],[.89,1.47,-4,6.22],[-1,1,-4,0],
    [-10,-.94,9.61,10.47],[.94,10,9.61,10.47],[-6.96,-6.04,-1.63,1.6],
    [-10,-1.28,21.46,24],[1.28,10,21.46,24]
  ]
  if(!open)sides.push([-1.01,1.01,9.61,10.47])
  // The leaf opens inside. Keep the route around its free end on the
  // kitchen side, leaving the porch clear for the party to gather.
  else sides.push([-1.5,-.86,7.32,10.32])
  return createFloorPlan([-8.03,8.03,-3.02,23.35],{
    ...Object.fromEntries(pathLights.map((z,i)=>['lamp'+i,{x:1.61,z,width:.452,depth:.452,mirrorX:true}])),
    ...Object.fromEntries(planters.map((fixture,i)=>['flowers'+i,fixture])),
    kitchenCounter:{x:-3.89,z:-3.44,width:4.75,depth:.96},
    cupboards:{x:-7.347,z:2.832,width:.61,depth:2.045},
    library:{x:7.01,z:-.259,width:.501,depth:3.642},
    pond:{x:-5,z:15.5,width:5.45,depth:5.08},
    island:{x:-4.9,z:2.87,width:3.28,depth:1.09},
    dining:{x:4.5,z:2.81,width:3.6,depth:2.53},
    shoes:{x:2.96,z:9.4,width:2.07,depth:.68},
    sofa:{x:6.76,z:6.6,width:1.03,depth:3.21},
    coffee:{x:4.88,z:6.39,width:1.01,depth:1.64},
    easyChair:{x:4.86,z:8.28,width:1.12,depth:.96},
    column:{x:2.56,z:11.61,width:.43,depth:.43,mirrorX:true}
  },.28,sides)
}
function middle(gate:boolean,shut:boolean,last:boolean){
  const walls:Bounds[]=[
    [-8,-1.32,-31,-7.57],[-8,-1.32,-2.4,-1.61],[-8,-3.88,-2,7],
    [-2.11,8,0,7],[-2.02,-1.32,-7.81,-4.43],[-2.02,-1.32,-3.57,-2],
    [1.32,8,-2.42,7],
    [-1.33,-.64,-31,-28.19],[.64,1.33,-31,-28.19],[-1.33,1.33,-31,-29.06],
    [-3.41,-1.38,-5.02,-4.42]
  ]
  for(const z of rooms){
    walls.push([1.32,2.02,z+.43,z+2.2],[1.32,2.02,z-2.2,z-.43],
      [1.33,8,z-2.32,z-1.68],[1.38,3.93,z-.9,z-.41],[1.68,2.88,z-1.99,z-.66],
      [4.12,6.88,z+.21,z+1.87],[4.33,6.09,z-1.94,z-.94],
      [1.5,3.41,z+.414,z+1.029])
  }
  if(!gate)walls.push([-4,-1.9,-.25,7])
  if(shut)walls.push([1.31,2.02,-5,-3])
  if(!last)walls.push([1.31,8,-30,-26.32])
  return createFloorPlan([-6.8,6.8,-29.61,6],{
    elder:{x:-5.64,z:-6.06,width:1.4,depth:2.2},
    water:{x:-4.09,z:-6.89,width:.934,depth:.77},
    towels:{x:-3.39,z:-2.84,width:1.39,depth:.68}
  },.246,walls)
}
function top(refuge:boolean){
  const walls:Bounds[]=[
    [-6,-4.02,5.84,9],[1.32,3.38,-9.49,2.91],[1.32,8,9.21,10],[-6,1.67,7.91,10],
    [-6,-1.32,-7.32,-4.68],[-6,-1.32,-3.32,6],[-6,-1.32,-13,-8.68],
    [5.99,8,-13,-8.68],[5.99,8,-7.32,-4.68],[5.99,8,-3.32,2.86],
    [1.32,4.15,2.11,2.91],[5.21,8,2.11,2.91],
    [1.33,2.07,1.91,10],[-6,-2.39,-9.2,-2.87],[6.94,8,-9.2,-2.87]
  ]
  if(refuge)walls.push([4.05,5.3,2.11,2.91])
  return createFloorPlan([-4.91,7.18,-11.9,9.24],{
    desk:{...study(-2.551,-18.369),width:1.794*studyScale,depth:1.16},
    food:{...study(2.531,-16.55),width:1.51*studyScale,depth:.88},
    blanket:{...study(2.61,-14.05),width:1.9*studyScale,depth:1.039},
    bear:{...study(-2.11,-15.37),width:.32,depth:.32},
    remains:{...study(-2.68,-15.29),width:.55,depth:1.64},
    shortShelf:{...study(-3.38,-13.81),width:.43,depth:1.22},
    shelf:{...study(3.42,-17.93),width:.42,depth:2.29},
    books:{...study(-3.42,-17.93),width:.42,depth:2.29}
  },.233,walls)
}
const lower=[ground(false),ground(true)],upper=[top(false),top(true)]
const corridor=new Map<number,ReturnType<typeof middle>>()
export function plan(level:Level,a:Access){
  if(level===0)return lower[+a.front]
  if(level===2)return upper[+a.refuge]
  const key=+a.gate+2*(+a.shut)+4*(+a.lastRoom)
  if(!corridor.has(key))corridor.set(key,middle(a.gate,a.shut,a.lastRoom))
  return corridor.get(key)!
}

// The two ramps overlap different storeys in plan. Only crossing their ends
// changes floor. Split diagonal sprints at the landing to preserve tangents.
export function move(p:Place,dx:number,dz:number,a:Access,solids:readonly Body[]=[]){
  const n=Math.ceil(Math.hypot(dx,dz)/.072)
  for(let i=0;i<n;i++){
    const before={level:p.level,x:p.x,z:p.z}
    const {dx:sx,dz:sz}=slide(p,dx/n,dz/n,solids)
    const z=p.z+sz
    const level=p.level
    let next=level
    if(level===0&&Math.abs(p.x)<=.89&&p.z>=0&&z<0)next=1
    if(level===1&&Math.abs(p.x)<=.89&&p.z<=0&&z>0)next=0
    if(level===1&&p.x< -2&&p.z<6&&z>=6)next=2
    if(level===2&&p.x<=-2.11&&p.x>=-3.88&&p.z>=6&&z<6)next=1
    if(next!==level&&plan(next,a).contains({x:p.x,z})){
      p.level=next;p.z=z
      plan(next,a).move(p,sx,0)
    }else plan(level,a).move(p,sx,sz)
    if(blocked(before,p,solids))Object.assign(p,before)
  }
}

// Find a reachable point near the prop (which may be on a bed, behind a
// countertop or outside the room). Do not steer or trigger the interaction.
export function nextCorner(p:Place,t:Place,a:Access):Position{
  const floor=plan(p.level,a)
  if(p.level!==t.level){
    const up=t.level>p.level
    const x=p.level===2||p.level===1&&up?-3:0
    const z=p.level===0||p.level===1&&!up?0:6
    if(Math.hypot(x-p.x,z-p.z)<.53)return {x,z:z+(p.level===1?1:-1)}
    return floor.waypoint(p,{x,z})
  }
  if(floor.contains(t))return floor.waypoint(p,t)
  let goal:Position|undefined,best=Infinity
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/8
    for(const radius of [.45,.84,1.28,1.55]){
      const q={x:t.x+radius*Math.sin(angle),z:t.z+radius*Math.cos(angle)}
      if(!floor.contains(q))continue
      const score=radius+.33*Math.hypot(q.x-p.x,q.z-p.z)
      if(score<best){goal=q;best=score}
      break
    }
  }
  return floor.waypoint(p,goal??t)
}
