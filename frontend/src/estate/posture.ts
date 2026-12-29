import type {PerspectiveCamera} from 'three'
import {clamp,lerp,step} from '../graphics/craft.ts'
import {elevation} from './layout.ts'
import type {RoomView} from './rooms.ts'
import type {Story} from './story.ts'
import {angle} from './walking.ts'

// The walking body stays beside the furniture. Only the eye crosses the
// bed's collision box, and only once it is low enough to clear the frame.
export function posture(camera:PerspectiveCamera,s:Story){
  let last:RoomView|undefined,weight=0,yaw=0,pitch=0
  function turn(dx:number,dy:number){
    const v=s.rooms.view
    if(!v)return false
    const gap=v.kind==='gap',lying=v.kind==='bed'
    yaw=gap?clamp(yaw+dx,-1.04,1.04):angle(yaw+dx)
    pitch=clamp(pitch+dy,gap?-.14:lying?-.61:-.33,gap?.17:lying?1.31:.44)
    return true
  }
  function apply(dt:number,reduced:boolean){
    const current=s.rooms.view
    if(current!==last&&current){
      last=current
      yaw=pitch=weight=0
    }
    if(!last)return
    weight=clamp(weight+(current?1:-1)*(reduced?1:dt/.54),0,1)
    if(!weight||s.trapped||!current&&s.blackout>.8){last=undefined;return}
    const {position,rotation}=camera
    const under=last.kind==='under',lying=last.kind==='bed'
    const mix=step(weight,0,1),slide=under?step(weight,.51,1):mix
    position.x=lerp(position.x,last.x,slide)
    position.z=lerp(position.z,last.z,slide)
    position.y=lerp(position.y,elevation(s.p)+last.h,under?step(weight,0,.5):mix)
    rotation.set(lerp(rotation.x,last.pitch+pitch,mix),rotation.y+angle(last.yaw-rotation.y)*mix+yaw*mix,
      lerp(rotation.z,reduced?0:lying?-.104:under?.022:0,mix),'YXZ')
  }
  return {turn,apply}
}
