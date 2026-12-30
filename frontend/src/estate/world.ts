import * as T from 'three'
import {kit,step,clamp,lerp,batch,rand} from '../graphics/craft.ts'
import {heirlooms} from './heirlooms.ts'
import {tableware} from './tableware.ts'
import {examination} from './examine.ts'
import {house} from './house.ts'
import {garden} from './garden.ts'
import {objects} from './objects.ts'
import {bearing} from '../audio/spatial.ts'
import {Crew,names} from './crew.ts'
import type {Walker} from './walking.ts'
import {apparitions} from './apparitions.ts'
import {people} from './people.ts'
import {palette} from './materials.ts'
import {rise,elevation,inStudy,rooms,shutterZ,lastDoor} from './layout.ts'
import type {Story} from './story.ts'
import {elderDoor} from './rooms.ts'
import {swing,person,type Body} from './physics.ts'
import {badEnding,signalTiming} from './finale.ts'
import {stageRefuge} from './refuge-stage.ts'

export function buildWorld(scene:T.Scene,camera:T.PerspectiveCamera,footstep:(a:Walker)=>void,simple:boolean){
  const crew=new Crew()
  const m=palette(),props={...tableware(m),...heirlooms(m)}
  const h=house(scene,m,simple),gardenView=garden(scene,m,camera,simple),things=objects(scene,m,props,simple)
  const haunting=apparitions(scene,m,simple)
  const refuge=stageRefuge(scene,m)
  const {animate:cast,shade}=people(scene,camera,m,props,crew,simple)
  const solids:Body[]=[]
  const {group,rod,floor}=kit(scene)
  const slit=floor(m.pool,2.12,rise+.028,-4,2.44,1.681)
  const shadow=floor(m.contact,2.28,rise+.034,-4,2.64,1.039)
  const bolt=group(0,rise+1.51,shutterZ+.104)
  rod(m.gilt,[-.23,0,0],[.23,0,0],.027,.027,bolt)
  rod(m.gilt,[.166,0,0],[.166,-.094,.03],.016,.017,bolt)
  rod(m.iron,[.151,-.099,.034],[.188,-.099,.034],.026,.023,bolt)
  batch(bolt)
  const trail=group(0,rise+.022,0),pool=group(0,rise+.024,lastDoor)
  const random=rand(281)
  for(let i=0;i<132;i++){
    const z=lastDoor*(i/132)
    const x=.175*Math.sin(z*1.4)+.4*random()-.176
    floor(m.stain,x,random()*.003,z,.23+random()*.42,.96+random()*.63,trail).rotation.z=random()*.34
  }
  for(let i=0;i<14;i++)floor(m.stain,random()*2.36,.005,random()*.48-.23,1.31,.81,pool).rotation.z=random()*3.4
  batch(trail);batch(pool)
  const daySky=new T.Color(0xfff3d9),nightSky=new T.Color(0x748caa)
  const dayFog=new T.Color(0xd3d3bf),nightFog=new T.Color(0x0b161c)
  const dayWindow=new T.Color(0xf9f3e7),nightWindow=new T.Color(0x3d6074)
  let night=0,light=1,first=true
  function update(s:Story,dt:number,reduced:boolean,stride:number,detailReduced:boolean){
    const {p,act,age,time:t}=s,y=elevation(p)
    const access=s.access
    const slow=first?1:1-Math.exp(-dt*2.84),snap=first?1:1-Math.exp(-dt*9.68)
    const nightTarget=s.night?1:act==='towel'||act==='care'||act==='second'?.57:s.day>1?.41:0
    night=lerp(night,nightTarget,slow)
    const diningDip=s.branch.diningDim&&p.level===0&&p.x>1.49&&p.z<5.65
    const off=s.branch.loop||s.branch.dim||diningDip||(s.dark&&!(p.level===2&&inStudy(p.x,p.z)))||s.closed||p.level===2&&!inStudy(p.x,p.z)
    light=lerp(light,off?0:1,snap)
    const flash=reduced?0:s.flash
    const scare=s.fatal||!!s.branch.hunt||s.ending==='bad'||act==='grab'
    const shudder=reduced?0:s.shake
    const visible=y<rise-.05||p.level===0||p.level===2&&inStudy(p.x,p.z)
    gardenView.yard.visible=visible&&p.z>2.63&&(p.z>10||access.front||act==='welcome'||p.level===2||act==='evidence')
    gardenView.showCoach(visible&&s.day===5,act==='transfer'?age:undefined)
    gardenView.drizzle.visible=gardenView.yard.visible&&s.storm
    gardenView.update(t,dt,detailReduced)
    const showGround=p.level===0||p.z> -2.41&&p.level===1
    // From the approach, the closed front door and opaque walls hide the
    // rooms. Keep the front wall and entry leaf while the interior is hidden.
    const behindFacade=simple&&p.level===0&&p.z>10.5&&Math.abs(p.x)<5.8&&!access.front&&Math.abs(h.entry.rotation.y)<.008
    h.facade.visible=showGround
    h.shell.visible=showGround&&!behindFacade
    things.ground.visible=p.level===0&&act!=='welcome'&&!behindFacade
    h.middle.visible=p.level===1||p.level===0&&act!=='welcome'&&!behindFacade||p.level===2
    things.rooms.visible=p.level===1||p.level===0&&y>1.7
    h.upper.visible=p.level===2||p.level===1&&p.z> -2.4&&access.gate
    things.attic.visible=things.study.visible=p.level===2
    // Once the camera is inside a suite, its solid cross walls hide the
    // neighbouring suites. Leave all nearby rooms eligible in the corridor.
    const eye=camera.position
    const enclosedSuite=p.level===1&&eye.x>2.02&&eye.y>rise&&eye.y<2*rise-.17
      ?rooms.findIndex(z=>Math.abs(eye.z-z)<1.92):-1
    for(const [i,room] of things.suites.entries()){
      room.visible=p.level===1&&(enclosedSuite<0||enclosedSuite===i)&&Math.abs(p.z-rooms[i])<6||p.level===0&&y>1.49&&i===0
    }
    solids.length=0
    const guests=crew.actors.filter(a=>a.alive)
    swing(p,solids,h.entry,0,2.36,access.front?Math.PI/2:0,snap,0,guests)
    s.rooms.ajar.clear()
    const gap=s.rooms.view?.kind==='gap'?s.rooms.view.index:undefined
    const passing=(i:number)=>crew.passing.has(i)&&gap!==i&&s.rooms.visitorDoor!==i
    const elderOpen=s.rooms.open(elderDoor)||passing(elderDoor)
    h.elderDoor.visible=h.gate.visible=h.knob.visible=h.pilot.visible=h.middle.visible
    swing(p,solids,h.elderDoor,1,1.45,elderOpen?Math.PI:1.5*Math.PI,snap,0,guests)
    if(Math.abs(h.elderDoor.rotation.y-1.5*Math.PI)>.06)s.rooms.ajar.add(elderDoor)
    for(const [i,d] of h.doors.entries()){
      const allow=i===0?!s.branch.latched&&(!s.closed||s.admitting):i!==rooms.length-1||access.lastRoom
      const open=s.rooms.open(i)||allow&&passing(i)
      d.visible=h.middle.visible
      swing(p,solids,d,1,1.45,open?0:Math.PI/2,snap,0,guests)
      if(Math.abs(d.rotation.y-Math.PI/2)>.06)s.rooms.ajar.add(i)
    }
    swing(p,solids,h.gate,1,2.32,access.gate?-1.574:0,snap,0,guests)
    ;(h.pilot.material as T.MeshBasicMaterial).color.set(s.dark?0x331208:0xe54021)
    h.knob.rotation.x=s.dark?.33:-.28
    bolt.visible=h.middle.visible&&!s.shutterOpen
    bolt.position.x=s.shutterOpen?.12:lerp(bolt.position.x,0,snap)
    trail.visible=s.day===2&&!s.since('second')&&p.level===1
    pool.visible=s.day===2&&p.level===1
    pool.scale.x=act==='second'?.28+.72*step(age,0,5):1
    for(const [i,leaf] of h.leaves.entries()){
      leaf.visible=h.middle.visible
      const angle=s.shutterOpen?1.5+.116*Math.sin(t*4)+shudder*.39:0
      leaf.rotation.y=lerp(leaf.rotation.y,(i?-1:1)*-angle,snap)
    }
    h.leak.visible=h.drip.visible=p.level===1&&s.day<=2
    h.drip.position.y=rise+3.16-3.06*(t*.66%1)**2
    const visitor=s.rooms.visitorZ
    const atDoor=gap??s.rooms.visitorDoor??0
    slit.visible=s.closed||gap!==undefined||visitor!==undefined
    slit.position.x=atDoor===elderDoor?-2.12:2.12
    slit.position.z=rooms[atDoor]??-4
    shadow.visible=visitor!==undefined||s.closed
    shadow.position.z=visitor??s.bladeZ
    things.insideLatch.visible=h.middle.visible
    things.insideLatch.rotation.x=lerp(things.insideLatch.rotation.x,s.since('visit')?0:1.5,snap)
    things.freezer.visible=things.ground.visible
    swing(p,solids,things.freezer,0,1.31,s.found.has('tray')||s.found.has('bag')?1.6:0,snap,-Math.PI/2,guests)
    things.cloth.visible=things.rooms.visible&&act!=='care'
    things.tools.visible=things.ground.visible&&s.day===1;things.cutlery.visible=things.rooms.visible&&s.day===2
    things.victim.visible=s.day===2&&p.level===1
    things.victim.position.set(s.since('second')?4.65:5.41,rise+(s.since('second')?1.29:.763),lastDoor+(s.since('second')?0:1.04))
    things.victim.rotation.z=s.since('second')?1.56:0
    if(things.victim.visible&&s.since('second'))solids.push(person(1,4.65,lastDoor))
    things.earring.visible=!s.since('second')&&!s.found.has('thread');things.ribbon.visible=s.since('second')
    things.food.visible=things.ground.visible&&s.day===2&&s.since('cook')&&!s.since('taste')
    things.rice.visible=things.ground.visible&&s.day===2&&s.since('cook')&&!s.since('feed')
    crew.update(s,dt,solids,footstep)
    things.lid.visible=things.ground.visible
    things.lid.position.set(crew.stirring?-6.24:-5.3,crew.stirring?1.024:1.22,crew.stirring?3.13:2.79)
    things.washing.visible=things.ground.visible&&act==='dinner'
    things.jade.visible=!s.since('escape')&&!crew.jade
    things.jade.rotation.z=.08*Math.sin(t*1.37)
    things.jade.rotation.y=.25*Math.sin(t*1.6)
    things.supplies.visible=(s.since('safe')||crew.delivered)&&!s.since('drink')
    things.cord.visible=act==='signal'||act==='loss'&&age<signalTiming.snap+.35
    things.cord.position.y=1.96-(act==='loss'?step(age,0,signalTiming.snap)*.65+step(age,signalTiming.snap-.05,signalTiming.snap+.35)*1.49:0)
    if(act==='loss'&&s.found.has('bind'))things.cord.visible=age<signalTiming.stretch+.45
    things.cutlery.position.x=-3.951+(s.branch.dim?.17*step(Math.sin(t*4),-1,1):0)
    h.sky.color.lerpColors(daySky,nightSky,night)
    h.sky.intensity=lerp(p.z>10?2.43:1.88,off?.62:.85,night)+flash*1.69
    h.sky.groundColor.set(scare?0x9c1510:0x85858f)
    if(s.branch.dim||s.branch.loop)h.sky.intensity*=.32
    if(diningDip)h.sky.intensity*=.53
    h.sun.color.set(night>.76?0x97b5db:0xffdeb0)
    h.sun.intensity=lerp(p.z>10?2.24:1.47,.36,night)+flash*1.37
    h.bg.lerpColors(dayFog,nightFog,night).multiplyScalar(1+flash*2.5)
    h.fog.color.copy(h.bg)
    h.fog.density=lerp(.026,p.z>7?.041:.063,night)+(s.dark&&p.z<7?.015:0)
    m.pane.color.lerpColors(dayWindow,nightWindow,night).multiplyScalar(1+flash*2)
    if(s.branch.dim||s.branch.loop)h.sun.intensity*=.24
    m.bulb.color.setHex(0xffd090).multiplyScalar(.048+light)
    m.haze.opacity=.024+light*.43+flash*.14
    m.pool.opacity=(.028+.39*light)+(s.closed?.23:0)
    let best=Infinity,near=h.lamps[0]
    for(const a of h.lamps){
      const d=(a.x-p.x)**2+(a.z-p.z)**2+7*(a.y-y-2.47)**2
      if(d<best){best=d;near=a}
    }
    h.lamp.position.lerp(near,first?1:1-Math.exp(-dt*6.17))
    h.lamp.visible=!behindFacade
    h.lamp.intensity=light*clamp(10-best*.27,1.4,8.7)+flash*.52
    h.fill.position.copy(camera.position)
    const low=camera.position.y-y<.39
    h.fill.position.y+=low?.12:-.247
    h.fill.color.set(scare?0xff673d:off?0x9ebbdf:0xffdfbc)
    h.fill.intensity=low?.26:scare?1.76:off?1.09:1.07
    if(s.ending==='bad'){
      const lightLeft=1-.9*step(age,badEnding.impact,badEnding.door-.1)
      h.sky.intensity*=lightLeft
      h.sun.intensity*=lightLeft
      h.lamp.intensity*=lightLeft
      h.fill.intensity*=lightLeft
      m.bulb.color.multiplyScalar(lightLeft)
      m.pool.opacity*=lightLeft
      m.haze.opacity*=lightLeft
    }
    haunting(s,reduced?0:t)
    refuge(s,reduced)
    cast(s,reduced?0:t,dt,stride)
    first=false
  }
  function voicePan(s:Story){
    const source=s.voiceSource
    const {x,y,z}=camera.position,listener={x,y,z,yaw:camera.rotation.y}
    if(source)return .73*bearing(listener,{x:source.x,y:rise*source.level+source.h,z:source.z}).pan
    const a=crew.actors[names.indexOf(s.voice?.speaker??'')]
    if(!a?.alive||a.level!==s.p.level)return 0
    return .48*bearing(listener,{x:a.x,y:elevation(a)+1.57,z:a.z}).pan
  }
  return {update,solids,inspect:examination(props),voicePan,facade:gardenView.facade,gardenGate:gardenView.gardenGate,jewel:props.jewel,shade}
}
