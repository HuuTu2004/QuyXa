import * as T from 'three'
import {clamp,flat,kit,lerp,lit,rainfall,step} from '../graphics/craft.ts'
import {sit} from '../graphics/cast.ts'
import {disposeTree,type SceneRenderer} from '../core/screen.ts'
import {bearing} from '../audio/spatial.ts'
import {cabin} from '../intro/bus/cabin.ts'
import {cockpit} from '../intro/bus/cockpit.ts'
import {glow} from '../intro/bus/geometry.ts'
import {highway} from '../intro/bus/road.ts'
import {busMaterials} from '../intro/bus/materials.ts'
import {coachEntrance,jadeInHand,rearSeatTrace,rearviewTrace,tiedThread,tornTicket} from './ride-props.ts'
import {coachSound,endingTime,falseRide,trueRide} from './finale.ts'
import {gateTiming} from './gate.ts'
import type {Story} from './story.ts'

const {PI, sin, cos, atan2}=Math
const wrap=(angle:number)=>atan2(sin(angle),cos(angle))
const inspections={
  ticket:{verb:'Xem nửa tấm vé',point:coachSound.ticket},
  thread:{verb:'Nắm lấy đầu chỉ',point:{x:0,y:1.01,z:2.62}},
  seat:{verb:'Nhìn xuống gầm ghế',point:coachSound.underSeat}
}
type Inspection=(typeof inspections)[keyof typeof inspections]

export function ride(facade:T.Group,gardenGate:T.Group,shade:T.Group,jewel:T.Group,simple:boolean){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(63,1,.034,67)
  scene.add(camera)
  const materials=busMaterials()
  const passengers=cabin(scene,materials,simple,true)
  const originalSeats=passengers.map(passenger=>passenger.model.position.clone())
  const mirrorScale=1.62
  const {charm,wheel,windshield}=cockpit(scene,materials,mirrorScale)
  const travel=highway(scene,materials)
  const door=coachEntrance(scene,materials)
  const mirror=rearviewTrace(scene,mirrorScale)
  const cushion=rearSeatTrace(scene)
  const stone=jadeInHand(camera,jewel,materials)
  const ticket=tornTicket(scene,passengers[1])
  const thread=tiedThread(scene,passengers[0],passengers[1])
  const grounds=new T.Group()
  const house=facade.clone()
  house.position.set(0,-.69,-19.6)
  const fence=gardenGate.clone()
  fence.visible=true
  fence.position.set(0,-.69,-30.7)
  const ground=kit(grounds,true)
  ground.floor(lit(0x152529),0,-.762,-13.1,30,22)
  ground.box(lit(0x141718),0,.81,-20.02,2.37,2.95,.18)
  const puddle=new T.Group()
  grounds.add(puddle)
  const stillWater=flat(0x628581,materials.glow,{transparent:true,opacity:.63,depthWrite:false})
  const wetRoad=flat(0xf5ce96,materials.glow,{transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending})
  ground.floor(stillWater,3.64,-.754,.96,3.74,5.12,puddle)
  ground.floor(stillWater,3.1,-.751,1.49,2.84,2.45,puddle)
  const wash=ground.floor(wetRoad,3.241,-.746,0,3.05,3.9,puddle)
  for(const s of [-1,1]){
    ground.rod(lit(0x312c22),[s*1.61,-.72,-12.3],[s*1.61,.56,-12.3],.051,.034)
    ground.ball(flat(0xe6a562),s*1.61,.585,-12.3,.12,.15,.12)
    glow(grounds,materials.glow,[s*1.84,1.41,-8.65],0xffb567,.93,.41)
  }
  grounds.add(house,fence)
  scene.add(grounds)
  const shadeOutside=shade.clone()
  shadeOutside.rotation.set(0,PI,0)
  scene.add(shadeOutside)
  const rainField=new T.Group()
  rainField.position.set(0,-1,0)
  // Keep the rain geometry beyond the glass on both sides.
  const block=new T.Group()
  const rain=rainfall(block,simple?350:620,10,6,40,.32)
  block.position.set(7.3,0,-3)
  const farRain=block.clone()
  farRain.position.x=-7.3
  const acrossGlass=new T.Group()
  const windowRain=rainfall(acrossGlass,simple?120:230,7.6,5.2,5.2,.38)
  acrossGlass.position.z=-6.55
  const rearRain=acrossGlass.clone()
  rearRain.position.z=10
  rainField.add(block,farRain,acrossGlass,rearRain)
  scene.add(rainField)

  scene.fog=new T.FogExp2(0x153237,.043)
  scene.background=new T.Color(0x19363d)
  const room=new T.HemisphereLight(0xa7d4d7,0x443532,1.13)
  const light=new T.PointLight(0xffd5ab,3.3,6)
  const ceiling=new T.PointLight(0xa5d7cc,2.2,6)
  ceiling.position.set(0,2.13,1)
  const sweep=new T.PointLight(0xffbd75,0,11)
  const rear=new T.PointLight(0xe5c18c,0,4.8)
  const reflection=glow(scene,materials.glow,[.98,1.41,-2.04],0xff2712,.71,0)
  const windowLight=kit(scene,true).panel(flat(0xffcf8c,materials.glow,{transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}),1.03,1.38,-2.08,.52,1.02)
  const beam=[0,1].map(i=>glow(scene,materials.glow,[4.1,.95,8+i*.6],0xffc377,.92,0))
  const glint=glow(passengers[3].neck,materials.glow,[.102,-.041,-.024],0xffd67a,.104,0)
  scene.add(room,light,ceiling,rear,sweep)

  let yaw=0,pitch=-.11,looking=true,sawVoice=false,aisle=false
  let option:Inspection|undefined,inspection:Inspection|undefined,holdsThread=false,grip=0
  const leftSeat=new T.Vector3(-.91,0,2.281)
  const rightSeat=new T.Vector3(.94,0,2.281)
  const ghostSeat=new T.Vector3(coachSound.rearSeat.x,0,coachSound.rearSeat.z)
  const approaching={x:4.1,y:.95,z:11}
  const pale=new T.Color(0xb4d4d0),red=new T.Color(0xd46a4c)
  const ghost=headPosition(ghostSeat)
  const actorMotion=new T.Vector3()

  function headPosition(seat:T.Vector3){return {x:seat.x,y:1.24,z:seat.z}}
  function walkToSeat(passenger:typeof passengers[number],seat:T.Vector3,progress:number,reduced:boolean){
    const {model,hip,legs}=passenger
    const across=step(progress,0,.29),along=step(progress,.18,.81),sitDown=step(progress,.77,1)
    actorMotion.set(lerp(1.57,.02,across),0,lerp(-1.51,seat.z,along)).lerp(seat,sitDown)
    model.position.copy(actorMotion)
    model.rotation.y=-.9*(1-across)+Math.PI*along*(1-sitDown)
    hip.position.y=lerp(.92,.53,sitDown)/model.scale.y
    for(const {s,thigh,shin,foot} of legs){
      const stride=reduced?0:.43*sin(progress*31)*s*(1-sitDown)
      thigh.rotation.x=lerp(stride,thigh.rotation.x,sitDown)
      shin.rotation.x=lerp(-Math.max(0,stride),shin.rotation.x,sitDown)
      foot.rotation.x*=sitDown
    }
  }
  function listener(){
    const {x,y,z}=camera.position
    return {x,y,z,yaw:camera.rotation.y}
  }
  function panAt(source:{x:number;y:number;z:number}){
    return bearing(listener(),source).pan
  }
  return {
    listener,
    get sawVoice(){return sawVoice},
    get approachPan(){return panAt(approaching)*.85},
    get inspectAction(){return option&&option!==inspection?option.verb:''},
    inspect(){
      if(!option||option===inspection)return false
      inspection=option
      if(option===inspections.thread)holdsThread=true
      return true
    },
    turn(dx:number,dy:number){
      if(!looking||!dx&&!dy)return
      inspection=undefined
      yaw=wrap(yaw+dx)
      pitch=clamp(pitch+dy,-1.26,.98)
    },
    voicePan(speaker:string){
      if(speaker==='Tài xế')return panAt({x:-.71,y:1.4,z:-.8})*.68
      const id=speaker==='Nghiêm Ấu Bình'?0:speaker.startsWith('Vương Vũ Ngưng')?3:1
      return panAt(headPosition(passengers[id].model.position))*.8
    },
    update(s:Story,aspect:number,reduced:boolean,dt:number){
      const {gate}=s,normal=s.ending==='normal',hidden=s.ending==='hidden',committed=s.ending==='false'
      const pending=s.ending===undefined&&gate?.boarded==='real'
      const falseCoach=!normal&&!hidden&&!pending
      const age=s.ending===undefined?gate?.boardAge??s.age:s.age
      const t=reduced?0:age
      const rollsAt=falseCoach?falseRide.departure:trueRide.departure
      const drivingAge=pending?0:Math.max(0,(falseCoach?Math.min(age,falseRide.stop):age)-rollsAt)
      const movement=step(drivingAge,0,1.45)
      const collapse=committed?step(age,falseRide.death,falseRide.death+1.13):0
      const alive=1-collapse
      if(camera.aspect!==aspect){
        camera.aspect=aspect
        camera.fov=aspect<.8?101:64
        camera.updateProjectionMatrix()
      }

      let height=1.47,z=falseCoach?1.97:3.34
      let roll=.006*sin(t*6)*movement
      looking=pending||(falseCoach?age<falseRide.death:age<endingTime[hidden?'hidden':'normal'])
      option=undefined
      if(falseCoach){
        if(committed&&age>=falseRide.aisle){
          // This position changes during the fade. Keep the player's look input live.
          if(!aisle){aisle=true;yaw=0;pitch=-.11}
          z=5.39
          const windshieldView=reduced?Number(age>=20.6):step(age,falseRide.house+1,falseRide.stop-.08)
          z=lerp(z,.52,windshieldView)
          if(!reduced){
            height-=collapse*.87
            roll+=collapse*.46
          }
        }else if(age>=falseRide.voice+.24){
          const ghostYaw=atan2(-ghost.x,z-ghost.z)
          const ghostPitch=atan2(ghost.y-height,Math.hypot(ghost.x,z-ghost.z))
          if(Math.abs(wrap(yaw-ghostYaw))<.44&&Math.abs(pitch-ghostPitch)<.42)sawVoice=true
        }
      }else{
        if(normal&&age>=trueRide.ticket&&age<endingTime.normal-1.25)option=inspections.ticket
        if(hidden&&age>=trueRide.thread&&age<trueRide.knock&&!holdsThread)option=inspections.thread
        if(hidden&&age>=trueRide.knock&&age<endingTime.hidden-1.25)option=inspections.seat
        if(inspection){
          const {x,y,z:depth}=inspection.point
          const ease=1-Math.exp(-7.5*dt)
          yaw=wrap(yaw+wrap(atan2(-x,z-depth)-yaw)*ease)
          pitch=lerp(pitch,atan2(y-height,Math.hypot(x,z-depth)),ease)
        }
        grip=lerp(grip,Number(holdsThread),1-Math.exp(-8*dt))
      }
      const vibration=reduced?0:.008*sin(t*6.3)+.005*sin(t*13.9)*movement
      camera.position.set(0,height+vibration,z)
      camera.rotation.set(pitch-(reduced?0:collapse*.55),yaw,roll,'YXZ')
      camera.updateMatrixWorld()

      const fadeLight=committed?step(age,falseRide.aisle,falseRide.stare+.61):0
      const approach=step(age,falseRide.engine,falseRide.nearHorn)
      const stays=1-step(age,falseRide.latch+.31,falseRide.departure+.13)
      const headlight=falseCoach?step(age,falseRide.engine+.18,falseRide.nearHorn-.26)*stays:0
      approaching.x=lerp(4.32,2.57,approach)
      approaching.z=lerp(6.8,-5.91,approach)
      sweep.position.set(approaching.x,1.04,approaching.z)
      sweep.intensity=headlight*6.75
      for(const [i,lamp] of beam.entries()){
        lamp.position.set(approaching.x+i*.6,approaching.y,approaching.z+i*.51)
        lamp.material.opacity=headlight*headlight*.84
        lamp.visible=headlight>.035
      }
      wash.position.z=approaching.z
      wetRoad.opacity=headlight*.59
      const glare=step(age,falseRide.farHorn-.25,falseRide.nearHorn-.52)
      windowLight.position.x=lerp(1.02,-.23,glare)
      windowLight.material.opacity=headlight*(.29+.61*glare)*(1-step(age,falseRide.nearHorn-.02,falseRide.voice+.08))
      windowLight.visible=windowLight.material.opacity>.001
      light.position.set(-.22,1.82,z)
      light.color.copy(pale).lerp(red,.15+.42*fadeLight)
      light.intensity=(falseCoach?3.65+2.1*fadeLight:4.45)*alive
      const blink=committed&&!reduced?step(age,14.34,14.87)*(1-step(age,15.08,15.6)):0
      ceiling.intensity=(2.45-.64*fadeLight-1.46*blink)*alive
      room.intensity=(1.13-.37*fadeLight)*alive
      const seatPress=falseCoach?step(age,falseRide.voice,falseRide.mirror):0
      if(falseCoach){
        rear.position.set(-.64,1.91,3.08)
        rear.intensity=seatPress*(1-.7*fadeLight)*3.2*alive
      }else if(normal){
        rear.position.set(.64,1.59,1.71)
        rear.intensity=2.1*step(age,3.96,4.63)*(1-.7*step(age,trueRide.window-.18,trueRide.window+1.56))
      }else{
        const dipped=step(age,trueRide.knock-.06,trueRide.knock+.42)
        rear.position.set(.29,1.47-.57*dipped,2.45)
        rear.intensity=hidden?(2.2-.91*dipped)*step(age,trueRide.thread-.64,trueRide.thread+.4):0
      }
      const trace=seatPress*(1-step(age,falseRide.aisle-.48,falseRide.aisle))
      mirror(.96*trace)
      cushion(falseCoach,seatPress)
      glint.visible=falseCoach&&seatPress>0
      glint.material.opacity=seatPress*(.72-.41*fadeLight)*alive

      const gateAge=gate?.age??0
      const leftBehind=normal&&!!gate?.rescued&&!gate.seated&&age<2.3
      for(const [i,passenger] of passengers.entries()){
        const {model,hip,chest,neck}=passenger
        const comingToStep=i===0&&(leftBehind||pending&&!!gate?.rescued&&gateAge>=2.53)
        model.visible=i===1||i===0&&hidden||comingToStep||committed||i===3&&seatPress>.03
        model.position.copy(originalSeats[i])
        model.rotation.y=0
        if(!model.visible)continue
        sit(passenger,.53)
        // The same rear seat is visible while turning around and in the final aisle shot.
        if(i===3){
          model.position.copy(ghostSeat)
          hip.position.y-=.064*seatPress/model.scale.y
        }
        if(i===1&&!falseCoach)model.position.copy(rightSeat)
        if(i===0&&(hidden||comingToStep))model.position.copy(leftSeat)
        if(i===2&&committed)model.position.copy(leftSeat)
        if(i===4&&committed)model.position.copy(rightSeat)
        if(i===1&&!s.ending&&age<gateTiming.boarding){
          walkToSeat(passenger,falseCoach?originalSeats[i]:rightSeat,age/gateTiming.boarding,reduced)
        }
        if(comingToStep){
          const entering=gate?.companionProgress??0
          if(entering===0){
            const toDoor=step(gateAge,2.53,gateTiming.companion)
            model.position.set(lerp(3.4,1.78,toDoor),-.65,lerp(-6.18,-1.51,toDoor)-drivingAge*4.2)
            model.rotation.y=Math.PI*.45
            hip.position.y=.92/model.scale.y
            for(const {thigh,shin} of passenger.legs){
              thigh.rotation.x=0
              shin.rotation.x=0
            }
          }else if(entering<1)walkToSeat(passenger,leftSeat,entering,reduced)
        }
        const turn=atan2(model.position.x-camera.position.x,model.position.z-camera.position.z)
        const stareOrder=[.59,.25,.36,0,.47,.73]
        const stare=committed?step(age,falseRide.stare+stareOrder[i],falseRide.stare+.97+stareOrder[i]):0
        const relief=falseCoach&&i===1?step(age,1.04,2.08)*(1-step(age,5.45,6.85)):0
        const listens=hidden?step(age,trueRide.knock-.05,trueRide.knock+.47):0
        const lean=normal&&i===1?step(age,5.68,6.55)*(1-step(age,7.49,8.48)):0
        const emptySeats=normal&&i===1?.69*step(age,1.15,3.26)*(1-step(age,3.73,4.7)):0
        chest.rotation.set(-.098+.13*relief-.31*lean+.018*cos(t*2.4+i),turn*stare*.37,i===3?.042*seatPress:0)
        neck.rotation.set(-.113-.28*listens+.16*stare,turn*stare*.63-1.15*emptySeats,i===3?-.19*seatPress:.13*stare)
        if(hidden)neck.rotation.x-=.39*step(age,3.77,5.35)*(1-step(age,8.12,9.42))
      }
      ticket(age,normal)
      thread(age,hidden,grip,s.shelter.rescue==='stairs')
      const ingress=pending?.62+.38*step(age,.06,gateTiming.boarding):1-step(age,.08,falseRide.exit)
      const open=normal||hidden?1-step(age,.08,trueRide.departure):ingress
      door(open,Number(s.canStepOff),committed?1:gate?.latchProgress??0)
      const parked=1-step(drivingAge,0,2.35)
      const comingBack=committed?step(age,falseRide.house-.74,falseRide.stop):0
      grounds.visible=parked>.02||comingBack>.01
      puddle.visible=falseCoach&&comingBack===0
      grounds.position.set(comingBack>0?lerp(4,0,comingBack):-13*(1-parked),0,
        comingBack>0?lerp(-15,3.6,comingBack):-12.7*(1-parked))
      windshield.opacity=lerp(.58,.37,comingBack)
      const watching=normal&&age>=trueRide.window&&age<trueRide.window+3.1
      shadeOutside.visible=watching
      shadeOutside.position.set(-3.26,-.69,lerp(-7.4,8.7,step(age,trueRide.window,trueRide.window+3.1)))
      const suspense=falseCoach?step(age,falseRide.engine,falseRide.nearHorn+.45)*alive:0
      const heat=suspense*(reduced?.92:.91+.09*sin(t*7.2))
      const pulse=normal?step(age,trueRide.pulse-.38,trueRide.pulse)*(1-step(age,trueRide.pulse,trueRide.pulse+.55)):0
      const ready=step(age,trueRide.pulse-1.15,trueRide.pulse-.35)*(1-step(age,13,14.35))
      stone(falseCoach?(.42+.43*step(heat,0,.7))*alive:normal?.92*ready:0,heat*.8,t,reduced?0:pulse)
      reflection.material.opacity=heat*.27
      wheel.rotation.z=.23*sin(t*1.77)*movement
      charm.rotation.z=.096*sin(t*3.1)*movement
      travel(.71*drivingAge*movement)
      if(!reduced){
        rain(dt,simple?.75:1)
        windowRain(dt)
      }
    },
    draw(s:Story,renderer:SceneRenderer,reduced:boolean){
      const talking=s.voice?.speaker??''
      for(const [i,{model,face}] of passengers.entries()){
        if(!model.visible)continue
        const says=i===1&&talking==='Lưu Thừa Phong'||i===0&&talking==='Nghiêm Ấu Bình'||i===3&&talking.startsWith('Vương Vũ Ngưng')
        face.animate(reduced||s.ending==='false'?0:s.age,says?s.mouth:0)
      }
      renderer.render(scene,camera)
    },
    dispose(){
      house.removeFromParent()
      fence.removeFromParent()
      shadeOutside.removeFromParent()
      disposeTree(scene)
    }
  }
}
