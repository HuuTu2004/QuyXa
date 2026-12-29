import './estate.css'
import * as T from 'three'
import {createViewport,disposeTree} from '../core/screen.ts'
import {createPlanView} from '../core/planView.ts'
import {clamp,step} from '../graphics/craft.ts'
import {element as el} from '../ui/dom.ts'
import type {SceneContext,GameScene} from '../scenes.ts'
import {elevation,move,rise,studyX,nextCorner,rooms,inStudy,plan,type Place} from './layout.ts'
import {Story,type Target} from './story.ts'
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
  const story=new Story(name,p=>(sounds=estateAudio(audio,p)).effect,()=>go('returned'),dub.duration)
  const p=story.p
  const {update:world,solids,inspect,voicePan}=buildWorld(scene,camera,sounds!.step)
  if(screen.software)softwareLighting(scene)
  const root=el('estate'),mark=el('estateMark'),button=el('estateAct'),guide=el('estateGuide')
  const debug=createPlanView(root),fall=collapse(root,camera,solids)
  const look=el('estateLook'),lookText=look.querySelector('span')!
  const arrow=guide.querySelector('i')!,hint=guide.querySelector('span')!,verb=button.querySelector('span')!
  let guideOn=false,run=false,bob=0,pace=0,foot=0,low=0,still=0,idle=0,previous=story.act
  let focus:Target|undefined
  const direction=new T.Vector3(),pos=new T.Vector3(),aim=new T.Vector3()
  root.hidden=false
  function locate(targets:Target[]){
    camera.updateMatrixWorld()
    camera.getWorldDirection(direction)
    let best=-Infinity,point:Target|undefined
    focus=undefined
    for(const target of targets){
      const {x,z,level,h,range,id}=target
      if(p.level!==level)continue
      const distance=hypot(p.x-x,p.z-z)
      if(distance>5.91)continue
      if(level===1&&id!=='door'){
        if((z< -2&&x< -1.66)!==(p.z< -2&&p.x< -1.6))continue
        if((z< -2&&x>1.68)!==(p.z< -2&&p.x>1.6))continue
      }
      if(level===1&&x>1.67&&p.x>1.67&&Math.round(z/4)!==Math.round(p.z/4))continue
      if(level===2&&id!=='sill'&&inStudy(p.x,p.z)!==inStudy(x,z))continue
      if(level===0&&z<5&&p.x> -1.28&&p.z<6&&x< -1.41)continue
      pos.set(x,rise*level+h,z)
      aim.copy(pos).sub(camera.position).normalize()
      const aligned=direction.dot(aim)
      const near=distance<range&&abs(elevation(p)-level*rise)<1.02
      const score=aligned-.117*distance+(near?1:0)+(target.optional?0:.31)
      if(score<best||aligned<(near?.21:.69))continue
      best=score;point=target;focus=near?target:undefined
    }
    mark.hidden=!point||story.fatal||story.escaped||story.listening||story.act==='grab'
    if(!point||mark.hidden)return
    pos.set(point.x,point.level*rise+point.h,point.z).project(camera)
    mark.hidden=abs(pos.x)>.98||abs(pos.y)>.95||pos.z>1
    mark.style.left=(pos.x+1)*50+'%';mark.style.top=(1-pos.y)*50+'%'
    mark.classList.toggle('near',!!focus)
  }
  function hud(targets:Target[]){
    const s=story,dead=s.fatal,end=s.escaped,over=dead||end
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
    const fade=dead?s.death!.fade:end?step(s.age,.2,1.82)*.84:clamp(s.blackout,0,1)
    el('estateFade').style.opacity=String(fade)
    root.dataset.over=String(over)
    root.dataset.falling=String(dead)
    text('estateTime','Ngày '+s.day+' / 5　·　'+s.stage)
    text('estatePlace',place(p))
    text('estateCue',s.cue)
    text('estateClock',s.chasing&&!dead?Math.ceil(s.seconds)+' s':'')
    const line=s.voice
    text('estateName',end?'Trở về Quỷ Xá':line?.speaker??'')
    text('estateWords',line?.words??(end?'Bạn và Thừa Phong đã về đến nơi.':''))
    const action=dead?'':end?'Về đại sảnh':s.listening?'':focus?.verb??''
    button.hidden=!action
    if(verb.textContent!==action)verb.textContent=action
    el('estateSprint').setAttribute('aria-pressed',String(run))
    el('estateHint').setAttribute('aria-pressed',String(guideOn))
    const help=settings.mobile?'Vuốt để nhìn quanh　·　Cần trái để đi':'WASD   Di chuyển　　 Chuột   Nhìn quanh　　 Shift   Chạy　　 E   Tương tác　　 Esc   Tạm dừng'
    text('estateHelp',over?'':!s.stored?'Trình duyệt đang chặn lưu tiến độ.':s.time<15?help:'')
    const main=targets.find(t=>!t.optional)
    guide.hidden=over||!s.intent||!(guideOn||s.chasing||still>24||s.time<6&&!s.voice)
    if(!guide.hidden){
      if(hint.textContent!==s.intent)hint.textContent=s.intent
      arrow.hidden=!main||s.act==='wind'||s.closed
      if(main&&!arrow.hidden){
        const goal=nextCorner(p,main,s.access)
        const angle=atan2(goal.x-p.x,p.z-goal.z)+p.yaw
        arrow.style.transform='rotate('+(angle-.7854)+'rad)'
      }
    }
  }
  function use(){
    if(inspect.opened)return inspect.close()
    story.use(focus)
  }
  return {
    turn(dx,dy){
      if(inspect.opened)return inspect.turn(dx,dy)
      if(story.trapped||story.listening)return
      p.yaw+=dx;p.pitch=clamp(p.pitch+dy,-1.38,1.27)
    },
    use,
    suspend:dub.pause,
    action(key){
      if(story.fatal)return
      if(key==='KeyF')return inspect.toggle(story,focus)
      if(key==='F3')debug.toggle()
      if(key==='KeyR'){guideOn=!guideOn;still=0;if(guideOn)story.prompt()}
      if(key==='run')run=!run
    },
    update(dt,input){
      viewport.adapt(dt)
      const s=story,reduced=settings.reduced
      if(inspect.opened){
        dub.pause()
        hud([])
        inspect.draw(screen.renderer,reduced?0:s.time)
        return
      }
      const ox=p.x,oz=p.z
      const fast=input.run||run||s.chasing&&settings.mobile
      if(!s.trapped&&!s.listening&&s.blackout<.71){
        const {forward,right}=input
        const speed=(s.carrying?1.95:fast?5.16:2.76)*dt/max(1,hypot(forward,right))
        move(p,(cos(p.yaw)*right-sin(p.yaw)*forward)*speed,(-cos(p.yaw)*forward-sin(p.yaw)*right)*speed,s.access,solids)
      }
      const dist=hypot(p.x-ox,p.z-oz)
      pace+=dist*4.16
      bob+=(min(1,dist/max(.001,dt*2.52))-bob)*(1-exp(-13*dt))
      foot-=dt
      if(dist>.001&&foot<=0){
        if(audio.ready)audio.footstep(fast?.71:.36,p.level?'wood':p.z>10?'gravel':'stone')
        foot=s.carrying?.59:fast?.306:.463
      }
      const dying=s.fatal
      s.update(dt,solids)
      if(dying&&!s.fatal){
        guideOn=run=false
        bob=pace=foot=low=still=0
      }
      if(s.act!==previous){previous=s.act;still=0}
      else still+=dt
      idle=dist>.004||s.voice||!still?0:idle+dt
      if(idle>10.6)s.prompt()
      if(s.listening){
        const angle=atan2(p.x-1.7,p.z+4)
        p.yaw+=atan2(sin(angle-p.yaw),cos(angle-p.yaw))*(1-exp(-dt*6))
        p.pitch+=(-.131-p.pitch)*(1-exp(-dt*6))
      }
      if(s.act==='grab'){
        const angle=atan2(p.x-studyX,p.z-7.48)
        p.yaw+=atan2(sin(angle-p.yaw),cos(angle-p.yaw))*(1-exp(-dt*9))
        p.pitch+=(.093-p.pitch)*(1-exp(-dt*8))
      }
      low+=((s.listening?1.36:s.act==='grab'?.146*step(s.age,0,.86)*(1-step(s.age,1.64,3.21)):0)-low)*(1-exp(-dt*5.82))
      const shake=reduced?0:s.shake,sway=reduced?0:bob
      const eye=elevation(p)+1.603-low+(s.carrying?-.155:0)
      camera.position.set(p.x,eye+.026*sway*sin(pace)+shake*sin(s.time*46)*.08,p.z)
      camera.rotation.set(p.pitch+shake*.076*sin(s.time*29),p.yaw,.005*sway*cos(pace)+shake*.045*sin(s.time*43),'YXZ')
      fall.frame(s,reduced)
      const rain=!s.storm?0:p.z>9?.91:s.closed?.22:.41
      sounds.weather(s.fatal?rain*(1-step(s.deadTime,1.49,5.82)):rain)
      const line=s.voice
      const waking=s.cycle>0&&s.act==='welcome'&&s.age<1.06
      s.mouth=line&&!waking?dub.speak(line.words,line,line.speaker.includes(' · dưới')||line.speaker.includes(' · tầng'),voicePan(s)):dub.speak('')
      world(s,dt,reduced,sway)
      const targets=s.targets()
      locate(targets)
      hud(targets)
      debug.draw(plan(p.level,s.access),p,p.yaw)
      screen.renderer.render(scene,camera)
    },
    pause:{
      title:'Huyết Môn I',
      description:'Tiến độ lưu theo tên trên máy này. Khi bị giết, bạn sẽ tỉnh lại ở ngày đầu tiên. Nhấn R để tìm đường.',
      leave:'Về trình đơn'
    },
    dispose(){
      dub.pause();fall.dispose();debug.dispose();root.hidden=true;inspect.dispose();disposeTree(scene)
    }
  }
}
