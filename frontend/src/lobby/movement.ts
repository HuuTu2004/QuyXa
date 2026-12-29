import hall from '../../../backend/hub/hall.json' with {type:'json'}
import {createFloorPlan,type Bounds,type Position} from '../core/collision.ts'

export type Command={dx:number;dz:number;yaw:number}
export type Walker=ReturnType<typeof createWalker>
export {hall}
export const step=hall.stepMs/1000
const {hypot,min,max,round,sin,cos,PI}=Math
const clamp=(n:number,low:number,high:number)=>max(low,min(n,high))

const {maxX,minZ,maxZ,stairWidth,flights,fixtures,radius}=hall
const stairWalls=flights.flatMap(({from,to}):Bounds[]=>[
  [-maxX-1,-stairWidth,from,to],[stairWidth,maxX+1,from,to]
])
export const manorPlan=createFloorPlan([-maxX,maxX,minZ,maxZ],fixtures,radius,stairWalls)

// Keep input normalization and collision resolution in sync with hub.Move.
export function advance(p:Position,dx:number,dz:number,fraction=1){
  const scale=hall.run*step*fraction/max(127,hypot(dx,dz))
  manorPlan.move(p,dx*scale,dz*scale)
}

// The stairs use the same longitudinal coordinate for everyone, including
// interpolated remote avatars. Walking height follows the nosings smoothly.
export function floorHeight(z:number){
  let height=0
  for(const f of hall.flights)height-=hall.rise*clamp((z-f.start)/(f.end-f.start),0,1)
  return height
}

export function motion(yaw:number,forward:number,right:number,run:boolean):Command{
  const speed=(run?1:hall.walk/hall.run)*127/max(1,hypot(forward,right))
  return {
    dx:round((-sin(yaw)*forward+cos(yaw)*right)*speed),
    dz:round((-cos(yaw)*forward-sin(yaw)*right)*speed),
    yaw:round(Math.atan2(sin(yaw),cos(yaw))*32767/PI)
  }
}

// The renderer samples fractional steps independently of the 20 Hz input rate.
// Apply only new acknowledgements and replay still-in-flight commands.
export function createWalker(){
  const body={x:hall.spawns[0][0],z:hall.spawns[0][1]}
  const pose={...body}
  const pending:(Command & {seq:number})[]=[]
  let elapsed=0,previousYaw=0,partial:Command|null=null
  function reset(){
    pending.length=0
    elapsed=0
    previousYaw=0
    partial=null
  }
  function reconcile(x:number,z:number,ack:number,spawn:boolean){
    if(spawn){
      reset()
      pose.x=body.x=x
      pose.z=body.z=z
      return
    }
    const index=pending.findIndex(input=>input.seq===ack)
    if(index<0)return
    pending.splice(0,index+1)
    body.x=x
    body.z=z
    for(const cmd of pending)advance(body,cmd.dx,cmd.dz)
  }
  function update(dt:number,cmd:Command,send:(cmd:Command)=>number|null){
    // Finish any step already visible on screen before switching direction.
    // Otherwise releasing a key can move the camera back outside the gate.
    elapsed+=min(dt,.15)
    while(elapsed>=step){
      elapsed-=step
      const current=partial||cmd
      partial=null
      if(current.dx || current.dz || current.yaw!==previousYaw){
        previousYaw=current.yaw
        advance(body,current.dx,current.dz)
        const seq=send(current)
        if(seq!==null)pending.push({...current,seq})
      }
    }
    pose.x=body.x
    pose.z=body.z
    if(elapsed>0){
      partial??=cmd
      advance(pose,partial.dx,partial.dz,elapsed/step)
    }
  }
  return {pose,update,reconcile,reset}
}
