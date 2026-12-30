import './estate.css'
import * as T from 'three'
import {createViewport,disposeTree} from '../core/screen.ts'
import {createPlanView} from '../core/planView.ts'
import {clamp,step} from '../graphics/craft.ts'
import {element as el} from '../ui/dom.ts'
import type {SceneContext,GameScene} from '../scenes.ts'
import {elevation,move,rise,studyX,nextCorner,rooms,inStudy,plan,type Place} from './layout.ts'
import {journal} from './journal.ts'
import {ride} from './ride.ts'
import {lastNames} from './last-names.ts'
import {outcomes} from './branches.ts'
import {Story,type Target} from './story.ts'
import {badEnding,endingTime,falseRide,trueRide} from './finale.ts'
import {gateLine} from './gate.ts'
import {shelterPlaces} from './shelter.ts'
import type {RoomAction} from './rooms.ts'
import {posture} from './posture.ts'
import {collapse} from './collapse.ts'
import {buildWorld} from './world.ts'
import {dubbing} from '../audio/dubbing.ts'
import {estateAudio} from './sound.ts'
import {softwareLighting} from '../graphics/softwareLighting.ts'
import type {Listener} from '../audio/spatial.ts'

const {sin,cos,abs,atan2,hypot,min,max,exp}=Math
function place({level,x,z}:Place){
  if(level===0){
    if(z>10)return 'Khu biệt thự không người'
    if(z<6&&abs(x)<1.33)return 'Cầu thang gỗ'
    return x< -1.45&&z<6?'Gian bếp':x>1.36&&z<4.42?'Phòng ăn':x>3&&z<9?'Phòng khách':'Sảnh chính'
  }
  if(level===1){
    if(z>0)return 'Sau cửa sắt'
    if(z< -2&&x< -1.65)return 'Phòng bà lão'
    if(z< -2&&x>1.65){
      const i=rooms.findIndex(center=>abs(z-center)<2)
      return 'Phòng '+String.fromCharCode(65+i)+(x<3.75&&z<rooms[i]-.68?' · Buồng tắm':'')
    }
    return 'Hành lang tầng hai'
  }
  return inStudy(x,z)?'Thư phòng':'Tầng ba'
}
function text(node:HTMLElement,value:string){
  if(node.textContent!==value)node.textContent=value
}
function hide(node:HTMLElement,hidden:boolean){
  if(node.hidden!==hidden)node.hidden=hidden
}
function pressed(node:HTMLElement,value:boolean){
  const state=String(value)
  if(node.getAttribute('aria-pressed')!==state)node.setAttribute('aria-pressed',state)
}

export function createScene({screen,name,settings,audio,go}:SceneContext):GameScene{
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(68,1,.034,78)
  scene.add(camera)
  // Start around 384×216 on a Full HD screen before sampling the yard.
  const viewport=createViewport(screen,camera,{landscape:68,portrait:84,cpuInitialScale:.6})
  let sounds:ReturnType<typeof estateAudio>
  let seatListener:Listener|undefined
  const dub=dubbing(audio,'estateVi')
  const story=new Story(name,p=>(sounds=estateAudio(audio,p,camera,()=>seatListener)).effect,rescued=>go(rescued?'reunited':'returned'),dub.duration)
  const book=journal(story)
  let coach:ReturnType<typeof ride>|undefined
  let finalDoor:ReturnType<typeof lastNames>|undefined
  const p=story.p
  const pose=posture(camera,story)
  const {update:world,solids,inspect,voicePan,facade,gardenGate,jewel,shade}=buildWorld(scene,camera,sounds!.step,screen.software)
  if(screen.software&&screen.backend==='webgl')softwareLighting(scene)
  const root=el('estate'),mark=el('estateMark'),button=el('estateAct'),guide=el('estateGuide')
  const taps=el('estateTaps'),ending=el('estateEnding'),warning=el('estateWarning'),fadeLayer=el('estateFade')
  const clock=el('estateClock'),time=el('estateTime'),location=el('estatePlace'),cue=el('estateCue')
  const speaker=el('estateName'),words=el('estateWords'),helpText=el('estateHelp')
  const sprint=el('estateSprint'),hintToggle=el('estateHint')
  const debug=createPlanView(root),fall=collapse(root,camera,solids)
  const look=el('estateLook'),lookText=look.querySelector('span')!
  const arrow=guide.querySelector('i')!,hint=guide.querySelector('span')!,verb=button.querySelector('span')!
  let guideOn=false,run=false,bob=0,pace=0,foot=0,low=0,idle=0,previous=story.act
  let priorRevision=story.revision
  let route:{floor:ReturnType<typeof plan>;from:Place;to:Target;goal:ReturnType<typeof nextCorner>}|undefined
  let focus:Target|undefined,selected:Target['id']|undefined
  const options:Target[]=[]
  let roomOptions:RoomAction[]=[]
  const other=el('estateOther'),alt=el('estateAlt'),crouch=el('estateCrouch')
  const alternate=alt.querySelector('span')!,otherAction=other.querySelector('span')!,stance=crouch.querySelector('span')!
  const direction=new T.Vector3(),pos=new T.Vector3(),aim=new T.Vector3(),inFrame=new T.Vector3()
  root.hidden=false
  function state(key:string,value:string){
    if(root.dataset[key]!==value)root.dataset[key]=value
  }
  function locate(targets:Target[]){
    camera.getWorldDirection(direction)
    const height=elevation(p),floor=p.level*rise
    let best=-Infinity,point:Target|undefined
    focus=undefined;options.length=0
    for(const target of targets){
      const {x,z,level,h,range,id}=target
      if(p.level!==level||id==='nap'||id==='cloth'&&!story.canTakeTowel)continue
      const distance=hypot(p.x-x,p.z-z)
      if(distance>5.91)continue
      if(id==='bolt'&&(p.x<2.06||Math.abs(p.z+4)>1.89))continue
      if(id==='basin'&&(p.z>z+.38||p.x>3.92))continue
      if(level===1&&id!=='door'){
        if((z< -2&&x< -1.66)!==(p.z< -2&&p.x< -1.6))continue
        if((z< -2&&x>1.68)!==(p.z< -2&&p.x>1.6))continue
      }
      if(level===1&&x>1.67&&p.x>1.67&&Math.round(z/4)!==Math.round(p.z/4))continue
      if(level===2&&id!=='sill'&&id!=='spill'&&inStudy(p.x,p.z)!==inStudy(x,z))continue
      if(level===0&&z<5&&p.x> -1.28&&p.z<6&&x< -1.41)continue
      pos.set(x,rise*level+h,z)
      aim.copy(pos).sub(camera.position).normalize()
      const aligned=direction.dot(aim)
      const near=distance<range&&abs(height-floor)<1.02&&(id!=='flask'||story.canFillCup)
      if(story.act==='drink'&&(id==='rest'||id==='spill')){
        inFrame.copy(pos).project(camera)
        if(abs(inFrame.x)>1.04||abs(inFrame.y)>1||inFrame.z>1)continue
      }
      if(near&&aligned>.5)options.push(target)
      const score=aligned-.046*distance+(near?1:0)+(target.optional?0:.078)
      if(score<best||aligned<(near?.21:.69))continue
      best=score;point=target;focus=near?target:undefined
    }
    roomOptions=story.rooms.actions
    if(roomOptions.length&&focus&&focus.id!=='door'){
      // Keep small quest objects selectable when a bed or door is also in reach.
      const {x,z,h}=story.rooms.aim(roomOptions[0])
      const alignment=(x:number,z:number,h:number)=>direction.dot(aim.set(x,rise*p.level+h,z).sub(camera.position).normalize())
      if(alignment(focus.x,focus.z,focus.h)>alignment(x,z,h))roomOptions=[]
    }
    if(roomOptions.length){
      focus=point=selected=undefined
      options.length=0
    }
    const choice=options.find(t=>t.id===selected)
    if(choice)focus=point=choice
    else selected=undefined
    if(!point||!focus&&!guideOn||story.fatal||story.escaped||story.act==='grab'){
      hide(mark,true)
      return
    }
    pos.set(point.x,point.level*rise+point.h,point.z).project(camera)
    hide(mark,abs(pos.x)>.98||abs(pos.y)>.95||pos.z>1)
    mark.style.left=(pos.x+1)*50+'%';mark.style.top=(1-pos.y)*50+'%'
    mark.classList.toggle('near',!!focus)
  }
  function hud(targets:Target[]){
    const s=story,dead=s.fatal,end=s.ending,over=dead||!!end||s.onCoach
    const epilogue=end&&s.age>=endingTime[end]?outcomes[end]:undefined
    const cut=(!!end||s.onCoach)&&!epilogue
    if(end&&epilogue)state('end',end)
    else if(root.hasAttribute('data-end'))delete root.dataset.end
    state('cut',String(cut))
    state('coach',String(s.onCoach))
    state('chase',String(s.chasing))
    state('sending',String(s.sending))
    hide(taps,!s.sending)
    state('danger',String(s.danger))
    hide(ending,!epilogue)
    text(ending,epilogue?.kind??'')
    text(warning,over?'':s.warning)
    hide(look,over||!inspect.opened&&!inspect.available(s,focus))
    const label=inspect.opened?'Đặt xuống':'Xem gần'
    text(lookText,label)
    state('examining',String(!!inspect.opened))
    if(inspect.opened){
      text(speaker,inspect.opened.title)
      text(words,settings.mobile?'Vuốt để xoay vật':'Di chuột hoặc dùng phím mũi tên để xoay vật')
      text(helpText,'')
      return
    }
    let opacity=clamp(s.blackout,0,1)
    if(dead)opacity=s.death!.fade
    else if(end==='false'){
      const cutToAisle=step(s.age,falseRide.aisle-.15,falseRide.aisle)*(1-step(s.age,falseRide.aisle+.03,falseRide.aisle+.25))
      opacity=Math.max(.91*cutToAisle,step(s.age,falseRide.death+.24,falseRide.title))
    }else if(end){
      opacity=Math.max(opacity,.91*step(s.age,endingTime[end]-1.16,endingTime[end]))
      if(end==='bad')opacity=Math.max(opacity,step(s.age,badEnding.door-.62,badEnding.door)*(1-step(s.age,badEnding.door+.02,badEnding.door+.54)))
    }
    fadeLayer.style.opacity=String(opacity)
    state('over',String(over))
    state('falling',String(dead&&!s.canRecover))
    text(time,'Ngày '+s.day+' / 5　·　'+s.stage)
    text(location,place(p))
    text(cue,s.cue)
    text(clock,s.chasing&&!dead&&s.seconds<=9?Math.ceil(s.seconds)+' s':'')
    const line=s.voice
    const name=line?.speaker.endsWith(' · ghế sau')?coach?.sawVoice?'Vương Vũ Ngưng':'Giọng phía sau':line?.speaker??''
    text(speaker,epilogue?.title??(dead?'Lần này dừng ở đây':name))
    text(words,epilogue?.line??(dead?s.failure:line?.words??''))
    const {view,crouched}=s.rooms
    state('pose',view?.kind??(crouched?'low':'standing'))
    let action=roomOptions[0]?.verb??focus?.verb??''
    if(s.act==='transfer'&&!s.ready)action=''
    let second=roomOptions[1]?.verb??''
    let third=!over&&!s.sending&&options.length>1?'Đổi mục tiêu':''
    if(s.sending){action='Rời song';second=''}
    if(dead||s.ending){
      action=s.canRecover?s.retryLabel:s.canLeave?'Về đại sảnh':coach?.inspectAction??''
      second=s.canRecover?'Trùng sinh về sân':''
    }else if(s.onCoach){
      action=s.canDepart?s.rescued&&!s.gate?.seated?'Ra hiệu chạy · Ấu Bình còn ở trụ':'Ra hiệu chạy':
        !s.realCoach&&s.canStepOff?'Xuống xe':''
      second=s.realCoach&&s.canStepOff?'Xuống xe':''
      third=s.gate?.canPullAubinh?'Đỡ Ấu Bình lên xe':''
      if(s.gate?.companionBoarding&&!line)text(words,'Ấu Bình đang bước qua bậc xe.')
    }
    hide(alt,!second)
    text(alternate,second)
    hide(other,!third)
    text(otherAction,third)
    hide(crouch,s.trapped||s.carrying)
    pressed(crouch,crouched)
    text(stance,crouched?'Đứng':'Cúi')
    hide(button,!action)
    text(verb,action)
    pressed(sprint,run)
    pressed(hintToggle,guideOn)
    const help=settings.mobile?'Vuốt để nhìn quanh　·　Cần trái để đi':'WASD   Di chuyển　　 Chuột   Nhìn quanh　　 Shift   Chạy　　 C   Cúi　　 E / Q   Tương tác　　 Esc   Tạm dừng'
    text(helpText,over||view?'':!s.stored?'Trình duyệt đang chặn lưu tiến độ.':s.time<15?help:'')
    const intent=s.intent
    const disoriented=idle>16&&!s.danger||s.chasing&&(settings.mobile||idle>1.8)
    hide(guide,over||!!view||!intent||!(guideOn||s.branch.hunt||disoriented))
    if(!guide.hidden){
      text(hint,intent)
      const main=targets.find(t=>!t.optional)
      hide(arrow,!main||s.act==='wind'||s.act==='wait'&&!s.feeding||s.closed||s.branch.loop||s.chasing&&p.level===0&&p.z>19.5)
      if(main&&!arrow.hidden){
        const access=s.access,floor=plan(p.level,access)
        if(route?.floor!==floor||route.to.level!==main.level||route.to.x!==main.x||route.to.z!==main.z||
           route.from.x!==p.x||route.from.z!==p.z){
          route={floor,from:{level:p.level,x:p.x,z:p.z},to:main,goal:nextCorner(p,main.id==='flask'?shelterPlaces.fill:main,access)}
        }
        const {goal}=route
        const angle=atan2(goal.x-p.x,p.z-goal.z)+p.yaw
        arrow.style.transform='rotate('+(angle-.7854)+'rad)'
      }
    }
  }
  function use(){
    if(book.opened)return book.close()
    if(story.fatal||story.onCoach||story.ending){
      if(story.won&&!story.canLeave&&coach?.inspect())return
      if(!story.ending&&!story.realCoach&&story.canStepOff){seatListener=undefined;return story.stepOffCoach()}
      return story.use()
    }
    if(story.sending)return story.use(story.targets().find(t=>t.id==='cancelSignal'))
    if(inspect.opened)return inspect.close()
    selected=undefined
    const first=roomOptions[0]
    if(first)return story.rooms.perform(first.id)
    story.use(focus)
  }
  return {
    turn(dx,dy){
      if(book.opened)return
      if(story.onCoach)return coach?.turn(dx,dy)
      if(inspect.opened)return inspect.turn(dx,dy)
      if(story.trapped||story.sending||pose.turn(dx,dy))return
      if(abs(dx)+abs(dy)>.003)idle=0
      p.yaw+=dx;p.pitch=clamp(p.pitch+dy,-1.38,1.27)
    },
    use,
    suspend(){dub.pause();story.persistProgress()},
    action(key){
      if(story.fatal||story.ending){if(key==='KeyQ')story.recover(true);return}
      if(story.onCoach){
        if(key==='KeyQ'&&story.canStepOff){seatListener=undefined;story.stepOffCoach()}
        if(key==='KeyT')story.pullAubinh()
        return
      }
      if(key==='KeyJ'&&story.chasing)return
      if(!inspect.opened&&book.action(key)){dub.pause();return}
      if(story.sending){
        const id=key==='Digit1'?'short':key==='Digit2'?'long':undefined
        if(id)story.use(story.targets().find(t=>t.id===id))
        return
      }
      if(!inspect.opened&&key==='KeyC'){
        run=false
        story.rooms.crouch()
        return
      }
      if(!inspect.opened&&key==='KeyQ'){
        const option=roomOptions[1]
        if(option)story.rooms.perform(option.id)
        return
      }
      if(key==='KeyT'&&options.length>1&&!inspect.opened){
        selected=options[(options.indexOf(focus!)+1)%options.length].id
        return
      }
      if(key==='KeyF')return inspect.toggle(story,focus)
      if(key==='F3')debug.toggle()
      if(key==='KeyR'){guideOn=!guideOn;idle=0;if(guideOn)story.prompt()}
      if(key==='run'&&!story.rooms.view){
        run=!run
        if(run)story.rooms.crouched=false
      }
    },
    update(dt,input){
      if(book.opened)return
      viewport.adapt(dt)
      const s=story,reduced=settings.reduced
      if(inspect.opened){
        dub.pause()
        hud([])
        inspect.draw(screen.renderer,reduced?0:s.time)
        return
      }
      const ox=p.x,oz=p.z
      const fast=!s.rooms.crouched&&(input.run||run||(s.chasing||!!s.branch.hunt)&&settings.mobile)
      if(!s.trapped&&!s.rooms.view&&!s.sending&&s.blackout<.71){
        const {forward,right}=input
        const speed=(s.rooms.crouched?1.33:s.carrying?1.95:fast?5.16:2.76)*dt/max(1,hypot(forward,right))
        move(p,(cos(p.yaw)*right-sin(p.yaw)*forward)*speed,(-cos(p.yaw)*forward-sin(p.yaw)*right)*speed,s.access,solids)
        if(s.act==='transfer'&&p.z<gateLine)p.z=gateLine
      }
      const dist=hypot(p.x-ox,p.z-oz)
      if(fast&&dist>.001)s.branch.sprint(s,dist)
      pace+=dist*4.16
      bob+=(min(1,dist/max(.001,dt*2.52))-bob)*(1-exp(-13*dt))
      foot-=dt
      if(dist>.001&&foot<=0){
        if(audio.ready)audio.footstep(s.rooms.crouched?.15:fast?.71:.36,p.level?'wood':p.z>10?'gravel':'stone')
        foot=s.rooms.crouched?.69:s.carrying?.59:fast?.306:.463
      }
      seatListener=s.onCoach?coach?.listener():undefined
      s.update(dt,solids)
      if(priorRevision!==s.revision){
        priorRevision=s.revision
        guideOn=run=false
        route=undefined
        bob=pace=foot=low=idle=0
        selected=undefined
      }
      if(s.act!==previous){previous=s.act;idle=0}
      const line=s.voice
      if(s.onCoach){
        coach??=ride(facade,gardenGate,shade,jewel,screen.software)
        coach.update(s,camera.aspect,reduced,dt)
        const stopped=s.ending==='false'?step(s.age,falseRide.house,falseRide.stop):0
        const living=s.ending==='false'?1-step(s.age,falseRide.death,falseRide.title):1
        const moving=step(s.age,s.won?trueRide.departure:falseRide.departure,s.won?2.4:11.6)*(1-stopped)
        const approach=s.realCoach?0:step(s.age,falseRide.engine,falseRide.nearHorn)*(1-step(s.age,falseRide.mirror,falseRide.latch))
        sounds.coach(living,moving,approach,coach.approachPan)
        sounds.weather((.91-.79*step(s.age,.04,1.6))*living,false,true)
        s.mouth=line?dub.speak(line.words,line,line.speaker.endsWith(' · ghế sau'),coach.voicePan(line.speaker)):dub.speak('')
        focus=selected=undefined
        roomOptions=[]
        options.length=0
        hide(mark,true)
        hide(other,true)
        hud([])
        coach.draw(s,screen.renderer,reduced)
        return
      }
      if(coach){coach.dispose();coach=undefined}
      const gate=s.act==='transfer'?s.gate:undefined
      const arriving=gate?step(gate.age,gate.approachAt,gate.stopAt-.3)*(1-step(gate.age,gate.stopAt,gate.stopAt+1.8)):0
      sounds.coach(0,0,arriving,.78*cos(p.yaw))
      idle=dist>.004||s.voice?0:idle+dt
      if(idle>14.5)s.prompt()
      if(s.act==='grab'){
        const angle=atan2(p.x-studyX,p.z-7.48)
        p.yaw+=atan2(sin(angle-p.yaw),cos(angle-p.yaw))*(1-exp(-dt*9))
        p.pitch+=(.093-p.pitch)*(1-exp(-dt*8))
      }
      low+=((s.rooms.crouched?.82:s.act==='grab'?.146*step(s.age,0,.86)*(1-step(s.age,1.64,3.21)):0)-low)*(1-exp(-dt*5.82))
      const shake=reduced?0:s.shake,sway=reduced?0:bob
      const eye=elevation(p)+1.603-low+(s.carrying?-.155:0)
      camera.position.set(p.x,eye+.026*sway*sin(pace)+shake*sin(s.time*46)*.08,p.z)
      camera.rotation.set(p.pitch+shake*.076*sin(s.time*29),p.yaw,.005*sway*cos(pace)+shake*.045*sin(s.time*43),'YXZ')
      pose.apply(dt,reduced)
      fall.frame(s,reduced)
      const outside=p.z>9
      const rain=!s.storm?0:outside?.91:s.closed?.22:.41
      const hush=s.ending==='bad'?1-step(s.age,badEnding.first,badEnding.impact):1
      sounds.weather(rain*hush*(s.fatal?1-step(s.deadTime,1.49,5.82):1),outside,s.closed)
      const waking=s.cycle>0&&s.act==='welcome'&&s.age<1.06
      s.mouth=line&&!waking?dub.speak(line.words,line,line.speaker.includes(' · '),voicePan(s)):dub.speak('')
      if(s.ending==='bad'){
        if(s.age>=badEnding.door){
          finalDoor??=lastNames(name,screen.software)
          hud([])
          finalDoor.draw(s.age,camera.aspect,reduced,screen.renderer)
          return
        }
        const down=reduced?.52:step(s.age,badEnding.fall-.21,badEnding.impact+.77)
        if(s.day===4){
          camera.position.set(4.62-.37*down,8.32-.73*down,5.62)
          camera.lookAt(3.35,7.56-.46*down,4.13+.95*down)
        }else{
          camera.position.set(-4.38+.49*down,5.12-1.06*down,-4.93)
          camera.lookAt(-5.12+.81*down,4.54-.91*down,-6.42+.79*down)
        }
      }else if(finalDoor){finalDoor.dispose();finalDoor=undefined}
      world(s,dt,reduced,sway,viewport.detailReduced)
      const targets=s.targets()
      locate(targets)
      hud(targets)
      debug.draw(plan(p.level,s.access),p,p.yaw)
      screen.renderer.render(scene,camera)
    },
    pause:{
      title:'Huyết Môn I',
      description:'Tiến độ lưu theo tên trên máy này. Sau khi thất bại, có thể thử lại từ mốc gần nhất hoặc trùng sinh về sân. C để cúi, E và Q tương tác, R tìm đường, J đọc sổ, T đổi mục tiêu.',
      leave:'Về trình đơn'
    },
    dispose(){
      story.persistProgress()
      dub.pause();book.close();coach?.dispose();finalDoor?.dispose();fall.dispose();debug.dispose();root.hidden=true;inspect.dispose();disposeTree(scene)
    }
  }
}
