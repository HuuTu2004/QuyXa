import * as T from 'three'
import {createParty} from '../graphics/party.ts'
import {actor,sit} from '../graphics/cast.ts'
import {animateGuest} from '../graphics/companions.ts'
import {step,lerp,clamp,kit,batch,lit} from '../graphics/craft.ts'
import {hall,floorHeight} from './movement.ts'
import {cues,threshold} from './dialogue.ts'

const {sin,cos,hypot,atan2,PI}=Math
const places=[[-4.57,30.24],[-1.32,31.23],[-5.03,31.22],[-.43,31.69],[.49,31.34],[-4.24,31.68]]
const groupAtDoor=[[-1.83,2.87],[1.19,4.41],[-2.39,4.73],[1.68,2.91],[-1.08,5.48],[1.71,5.84]]
export const keeperX=hall.fixtures.sofa.x,keeperZ=hall.fixtures.sofa.z,lobbyY=-hall.rise*2
const guideX=-1.95,guideZ=30.16

// Turn before a line begins and hold eye contact through its final syllable.
function focus(t:number,i:number){
  const {start,end}=cues[i]
  return step(t,start-.69,start+.23)*(1-step(t,end-.13,end+.69))
}
export function conversationView(x:number,z:number,voice:number){
  const greeting=1-step(voice,3.13,4.56),point=focus(voice,4)
  const friend=focus(voice,2)+focus(voice,12),woman=focus(voice,9)
  const front=atan2(x-keeperX,z-keeperZ)
  const pan=(tx:number,tz:number)=>atan2(sin(atan2(x-tx,z-tz)-front),cos(atan2(x-tx,z-tz)-front))
  const angle=front+greeting*pan(guideX,guideZ)-.74*point+friend*pan(places[1][0],places[1][1])+woman*pan(places[0][0],places[0][1])
  const host=step(voice,cues[3].start-.62,cues[3].end-.5)*(1-step(voice,cues[3].end,cues[4].start+.26))
    +step(voice,cues[5].start,cues[6].end)*(1-step(voice,cues[8].end-.95,cues[9].start))
    +step(voice,cues[10].start,cues[10].end)*(1-step(voice,cues[11].end-.78,cues[12].start))
  return {angle,pitch:-.15+.36*point+.03*greeting+.137*friend+.035*woman,
    focus:.19*(greeting+friend+woman)+host*(.39+.79*step(voice,cues[10].start,cues[10].end))}
}
function tieThread(wrist:T.Bone){
  const {group,mesh,ball,pipe}=kit(wrist)
  const knot=group(0,-.016,0)
  const silk=lit(0xe7311d,null,{emissive:0x630704})
  for(const y of [-.006,.006]){
    mesh(new T.TorusGeometry(.044,.006,6,22),silk,0,y,0,knot).rotation.x=PI/2
  }
  ball(silk,0,0,-.044,.015,.012,.011,knot)
  pipe(silk,[[0,0,-.044],[.043,-.021,-.052],[.034,-.091,-.08],[.063,-.149,-.064]],.005,knot)
  return batch(knot)
}
export function arrivals(scene:T.Scene,simple=false) {
  const guests=createParty(scene,lobbyY+.009,simple)
  const knots=guests.slice(0,2).map(({rig},i)=>tieThread(rig.arms[i].hand))
  const residents=[[-1.625,1.07],[-1.625,1.896],[1.625,1.43]].map(([x,z],i)=>{
    const rig=actor(7+i,true,simple)
    sit(rig,.546)
    rig.model.position.set(keeperX+x,lobbyY,keeperZ+z)
    rig.model.rotation.y=Math.sign(x)*PI/2
    scene.add(rig.model)
    return rig
  })
  const guide=actor(6,false,simple)
  const lantern=new T.PointLight(0xffc58e,2.55,3.87)
  lantern.position.set(keeperX,lobbyY+2.16,31.49)
  scene.add(guide.model,lantern)
  return (t:number,eye:T.Vector3,voice:number,mouth:number,role:string,upstairs:boolean,walking:number,returned=false,rescued=false)=>{
    const ground=eye.z>21
    for(const knot of knots)knot.visible=returned&&rescued
    lantern.visible=ground
    for(const [i,rig] of residents.entries()){
      rig.model.visible=ground
      if(!ground)continue
      rig.face.animate(t,0)
      rig.neck.rotation.x=-.26+.023*cos(t+i)
      rig.chest.rotation.x=-.16+.014*sin(t*1.63+i)
      rig.neck.rotation.y=.139*sin(.52*t+i*2.1)
    }
    guide.model.visible=ground
    if(ground){
      const moving=step(voice,3.04,6.14)
      guide.model.position.set(guideX+moving*4.11,lobbyY+.005,guideZ-1.75*step(moving,.42,1))
      guide.model.rotation.y=2.59+2.55*step(voice,2.84,3.85)+1.93*step(voice,5.32,6.28)
      animateGuest(guide,t,voice*5.23,sin(moving*PI))
      guide.neck.rotation.x=.068+.044*sin(t*1.96)
      guide.face.animate(t,role==='guide'?mouth:0)
      const beckon=step(voice,.39,1.29)*(1-step(voice,2.14,3.39))
      guide.arms[0].shoulder.rotation.z-=.89*beckon
      guide.arms[0].elbow.rotation.x+=.91*beckon
      guide.arms[0].hand.rotation.z=-.36*beckon
    }
    const gather=step(voice,threshold,threshold+3.07)
    for(const [i,{body,rig}] of guests.entries()){
      const [x,z]=places[i]
      let stride=0,turn=0
      if(upstairs&&eye.z<27.21){
        const [endX,endZ]=groupAtDoor[i]
        const follow=eye.z+1.41+i*.54
        const spread=step(10.67-follow,0,5.71)
        const zz=lerp(follow,endZ,gather)
        body.position.set(lerp((i%2?1:-1)*.54,endX,lerp(spread,1,gather)),floorHeight(zz)+.016,zz)
        body.rotation.y=atan2(body.position.x,zz)
        stride=.84*Math.max(walking*(1-gather),sin(gather*PI))
        if(i===3)turn=focus(voice,14)
      }else if(returned&&i<2){
        // Frame both survivors on either side of the brazier, even in portrait.
        const side=i===0?-1:1
        body.position.set(keeperX+side*.52,lobbyY+.009,29.95)
        body.rotation.y=side*1.62
        turn=.68+.09*sin(t*.8+i)
      }else{
        body.position.set(x,lobbyY+.009,z)
        body.rotation.y=atan2(x-keeperX,z-keeperZ)
        if(i===1)turn=.57*focus(voice,2)+focus(voice,12)
        if(i===0)turn=.78*focus(voice,9)
      }
      const dx=body.position.x-eye.x,dz=body.position.z-eye.z,distance=hypot(dx,dz)
      body.visible=distance>.56&&distance<10&&(!returned||i===1||rescued&&i===0)
      if(!body.visible)continue
      const speaking=(role==='friend'&&i===1)||(role==='woman'&&i===0)||(role==='lady'&&i===3)
      const slope=(floorHeight(body.position.z-.21)-floorHeight(body.position.z+.21))/.42
      animateGuest(rig,t+i*1.69,-body.position.z*4.23+i,stride,slope)
      if(returned&&rescued&&i<2){
        const {shoulder,elbow}=rig.arms[i]
        shoulder.rotation.x=.36
        elbow.rotation.x=1.43+.07*sin(t*1.87+i)
        elbow.rotation.z=(i?-.68:.68)
      }
      const delta=atan2(dx,dz)-body.rotation.y
      const angle=turn*atan2(sin(delta),cos(delta))
      const neck=clamp(angle*.74,-.54,.54)
      body.rotation.y+=angle-neck
      rig.neck.rotation.y+=neck
      rig.neck.rotation.x=.042*sin(t*.77+i)+(ground?-.061:.089)+(i===0?.158:i===1?-.103:0)*turn
      rig.face.animate(t,speaking?mouth:0)
      if(i===1)rig.arms[0].elbow.rotation.x+=.98*turn
      if(i===0||i===3)rig.arms[1].elbow.rotation.x+=1.46*turn
    }
  }
}
