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
import {outcomes} from './branches.ts'
import {Story,type Target} from './story.ts'
import type {RoomAction} from './rooms.ts'
import {posture} from './posture.ts'
import {collapse} from './collapse.ts'
import {buildWorld} from './world.ts'
import {dubbing} from '../audio/dubbing.ts'
import {estateAudio} from './sound.ts'
import {softwareLighting} from '../graphics/softwareLighting.ts'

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
function text(id:string,value:string){
  const node=el(id)
  if(node.textContent!==value)node.textContent=value
}

export function createScene({screen,name,settings,audio,go}:SceneContext):GameScene{
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(68,1,.034,78)
  scene.add(camera)
  const viewport=createViewport(screen,camera,68,84)
  let sounds:ReturnType<typeof estateAudio>
  const dub=dubbing(audio,'estateVi')
  const story=new Story(name,p=>(sounds=estateAudio(audio,p,camera)).effect,rescued=>go(rescued?'reunited':'returned'),dub.duration)
  const book=journal(story)
  let coach:ReturnType<typeof ride>|undefined
  const p=story.p
  const pose=posture(camera,story)
  const {update:world,solids,inspect,voicePan}=buildWorld(scene,camera,sounds!.step)
  if(screen.software)softwareLighting(scene)
  const root=el('estate'),mark=el('estateMark'),button=el('estateAct'),guide=el('estateGuide')
  const debug=createPlanView(root),fall=collapse(root,camera,solids)
  const look=el('estateLook'),lookText=look.querySelector('span')!
  const arrow=guide.querySelector('i')!,hint=guide.querySelector('span')!,verb=button.querySelector('span')!
  let guideOn=false,run=false,bob=0,pace=0,foot=0,low=0,still=0,idle=0,previous=story.act
  let priorCycle=story.cycle
  let focus:Target|undefined,selected:Target['id']|undefined
  let options:Target[]=[],roomOptions:RoomAction[]=[]
  const other=el('estateOther'),alt=el('estateAlt'),crouch=el('estateCrouch')
  const alternate=alt.querySelector('span')!,stance=crouch.querySelector('span')!
  const direction=new T.Vector3(),pos=new T.Vector3(),aim=new T.Vector3()
  root.hidden=false
  function locate(targets:Target[]){
    camera.updateMatrixWorld()
    camera.getWorldDirection(direction)
    let best=-Infinity,point:Target|undefined
    focus=undefined;options=[]
    for(const target of targets){
      const {x,z,level,h,range,id}=target
      if(p.level!==level||id==='nap')continue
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
      const near=distance<range&&abs(elevation(p)-level*rise)<1.02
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
      options=[]
    }
    const choice=options.find(t=>t.id===selected)
    if(choice)focus=point=choice
    else selected=undefined
    other.hidden=options.length<2
    mark.hidden=!point||story.fatal||story.escaped||story.act==='grab'
    if(!point||mark.hidden)return
    pos.set(point.x,point.level*rise+point.h,point.z).project(camera)
    mark.hidden=abs(pos.x)>.98||abs(pos.y)>.95||pos.z>1
    mark.style.left=(pos.x+1)*50+'%';mark.style.top=(1-pos.y)*50+'%'
    mark.classList.toggle('near',!!focus)
  }
  function hud(targets:Target[]){
    const s=story,dead=s.fatal,end=s.ending,over=dead||!!end
    const epilogue=end&&outcomes[end],cut=!!end&&s.age<(s.won?5.62:6)
    if(end&&!cut)root.dataset.end=end
    else delete root.dataset.end
    root.dataset.cut=String(cut)
    root.dataset.sending=String(s.branch.sending)
    el('estateTaps').hidden=!s.branch.sending
    root.dataset.danger=String(s.danger)
    el('estateEnding').hidden=!epilogue||cut
    text('estateEnding',epilogue?epilogue.kind+'　 ·　 '+s.endings.length+' / 4':'')
    text('estateWarning',over?'':s.warning)
    look.hidden=!inspect.opened&&!inspect.available(s,focus)
    const label=inspect.opened?'Đặt xuống':'Xem gần'
    if(lookText.textContent!==label)lookText.textContent=label
    root.dataset.examining=String(!!inspect.opened)
    if(inspect.opened){
      text('estateName',inspect.opened.title)
      text('estateWords',settings.mobile?'Vuốt để xoay vật':'Di chuột hoặc dùng phím mũi tên để xoay vật')
      text('estateHelp','')
      return
    }
    const fade=dead?s.death!.fade:end?step(s.age,4.1,6)*.9:clamp(s.blackout,0,1)
    el('estateFade').style.opacity=String(fade)
    root.dataset.over=String(over)
    root.dataset.falling=String(dead)
    text('estateTime','Ngày '+s.day+' / 5　·　'+s.stage)
    text('estatePlace',place(p))
    text('estateCue',s.cue)
    text('estateClock',s.chasing&&!dead?Math.ceil(s.seconds)+' s':'')
    const line=s.voice
    text('estateName',epilogue&&!cut?epilogue.title:line?.speaker??'')
    text('estateWords',epilogue&&!cut?epilogue.line:line?.words??'')
    const {view,crouched}=s.rooms
    const poseName=view?.kind??(crouched?'low':'standing')
    if(root.dataset.pose!==poseName)root.dataset.pose=poseName
    const action=dead||cut?'':end?s.won?'Về đại sảnh':'Trùng sinh':roomOptions[0]?.verb??focus?.verb??''
    const second=roomOptions[1]?.verb??''
    alt.hidden=!second
    if(alternate.textContent!==second)alternate.textContent=second
    crouch.hidden=s.trapped||s.carrying
    crouch.setAttribute('aria-pressed',String(crouched))
    const postureLabel=crouched?'Đứng':'Cúi'
    if(stance.textContent!==postureLabel)stance.textContent=postureLabel
    button.hidden=!action
    if(verb.textContent!==action)verb.textContent=action
    el('estateSprint').setAttribute('aria-pressed',String(run))
    el('estateHint').setAttribute('aria-pressed',String(guideOn))
    const help=settings.mobile?'Vuốt để nhìn quanh　·　Cần trái để đi':'WASD   Di chuyển　　 Chuột   Nhìn quanh　　 Shift   Chạy　　 C   Cúi　　 E / Q   Tương tác　　 Esc   Tạm dừng'
    text('estateHelp',over||view?'':!s.stored?'Trình duyệt đang chặn lưu tiến độ.':s.time<15?help:'')
    const main=targets.find(t=>t.id==='bind')??targets.find(t=>!t.optional)
    guide.hidden=over||!!view||!s.intent||!(guideOn||s.chasing||s.branch.hunt||still>24||s.time<6&&!s.voice)
    if(!guide.hidden){
      if(hint.textContent!==s.intent)hint.textContent=s.intent
      arrow.hidden=!main||s.act==='wind'||s.closed||s.branch.loop||s.chasing&&p.level===0&&p.z>19.5
      if(main&&!arrow.hidden){
        const goal=nextCorner(p,main,s.access)
        const angle=atan2(goal.x-p.x,p.z-goal.z)+p.yaw
        arrow.style.transform='rotate('+(angle-.7854)+'rad)'
      }
    }
  }
  function use(){
    if(book.opened)return book.close()
    if(root.dataset.cut==='true'||story.branch.sending)return
    if(inspect.opened)return inspect.close()
    selected=undefined
    const first=roomOptions[0]
    if(first)return story.rooms.perform(first.id)
    story.use(focus)
  }
  return {
    turn(dx,dy){
      if(book.opened)return
      if(inspect.opened)return inspect.turn(dx,dy)
      if(story.trapped||story.branch.sending||pose.turn(dx,dy))return
      p.yaw+=dx;p.pitch=clamp(p.pitch+dy,-1.38,1.27)
    },
    use,
    suspend:dub.pause,
    action(key){
      if(story.fatal||story.ending)return
      if(!inspect.opened&&book.action(key)){dub.pause();return}
      if(story.branch.sending){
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
      if(key==='KeyR'){guideOn=!guideOn;still=0;if(guideOn)story.prompt()}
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
      if(!s.trapped&&!s.rooms.view&&!s.branch.sending&&s.blackout<.71){
        const {forward,right}=input
        const speed=(s.rooms.crouched?1.33:s.carrying?1.95:fast?5.16:2.76)*dt/max(1,hypot(forward,right))
        move(p,(cos(p.yaw)*right-sin(p.yaw)*forward)*speed,(-cos(p.yaw)*forward-sin(p.yaw)*right)*speed,s.access,solids)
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
      s.update(dt,solids)
      if(priorCycle!==s.cycle){
        priorCycle=s.cycle
        guideOn=run=false
        bob=pace=foot=low=still=idle=0
        selected=undefined
      }
      if(s.act!==previous){previous=s.act;still=0}
      else still+=dt
      idle=dist>.004||s.voice||!still?0:idle+dt
      if(idle>10.6)s.prompt()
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
      const rain=!s.storm?0:p.z>9?.91:s.closed?.22:.41
      sounds.weather(s.fatal?rain*(1-step(s.deadTime,1.49,5.82)):rain)
      const line=s.voice
      const waking=s.cycle>0&&s.act==='welcome'&&s.age<1.06
      s.mouth=line&&!waking?dub.speak(line.words,line,line.speaker.includes(' · '),voicePan(s)):dub.speak('')
      if(s.ending&&s.ending!=='bad'){
        coach??=ride()
        hud([])
        coach.draw(s,screen.renderer,reduced)
        return
      }
      if(s.ending==='bad'){
        const down=reduced?.4:step(s.age,1.08,3.36)
        if(s.day===4){
          camera.position.set(4.62-.37*down,8.32-.73*down,5.62)
          camera.lookAt(3.35,7.56-.46*down,4.13+.95*down)
        }else{
          camera.position.set(-4.38+.49*down,5.12-1.06*down,-4.93)
          camera.lookAt(-5.12+.81*down,4.54-.91*down,-6.42+.79*down)
        }
      }
      world(s,dt,reduced,sway)
      const targets=s.targets()
      locate(targets)
      hud(targets)
      debug.draw(plan(p.level,s.access),p,p.yaw)
      screen.renderer.render(scene,camera)
    },
    pause:{
      title:'Huyết Môn I',
      description:'Tiến độ lưu theo tên trên máy này. Khi bị giết, bạn sẽ tỉnh lại ở ngày đầu tiên. C để cúi, E và Q để chọn thao tác khi nhìn vào cửa hoặc giường. R tìm đường, J đọc sổ, T đổi mục tiêu.',
      leave:'Về trình đơn'
    },
    dispose(){
      dub.pause();book.close();coach?.dispose();fall.dispose();debug.dispose();root.hidden=true;inspect.dispose();disposeTree(scene)
    }
  }
}
