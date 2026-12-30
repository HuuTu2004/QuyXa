import './hall.css'
import {echoes} from '../estate/echoes.ts'
import * as T from 'three'
import {softwareLighting} from '../graphics/softwareLighting.ts'
import {createPlanView} from '../core/planView.ts'
import {dubbing} from '../audio/dubbing.ts'
import {createBloodDoor} from './blooddoor.ts'
import {createViewport,disposeTree} from '../core/screen.ts'
import {createCrowd} from './crowd.ts'
import {connectHall} from './connection.ts'
import {createWalker,motion,floorHeight,hall,manorPlan} from './movement.ts'
import {element as $} from '../ui/dom.ts'
import {step,clamp} from '../graphics/craft.ts'
import {buildManor} from './manor.ts'
import {arrivals,keeperX,conversationView} from './arrivals.ts'
import {keeper} from './keeper.ts'
import {warning,cues,duration,threshold} from './dialogue.ts'
import {salon} from './salon.ts'
import {hud,type Prompt} from './hud.ts'
import type {GameScene,SceneContext} from '../scenes.ts'
import {createHallAudio} from './soundscape.ts'
import {play} from '../audio/effects.ts'
import type {Controls} from '../core/controls.ts'

const {sin,cos,hypot,max,min,exp,abs,atan2}=Math
const wrap=(a:number)=>atan2(sin(a),cos(a))
type Chapter='fireside'|'stairs'|'inscription'|'opening'|'epilogue'|'crossing'|'explore'

export function returnTogether(context:SceneContext){
  return createScene(context,true,true)
}
export function returnToHall(context:SceneContext){
  return createScene(context,true)
}

export function createScene({screen,name,audio:sound,settings,online,go}:SceneContext,returned=false,rescued=false):GameScene{
  const guestStep=createHallAudio(sound)
  const stage=createBloodDoor(screen.software)
  const camera=new T.PerspectiveCamera(66,1,.035,35)
  const viewport=createViewport(screen,camera)
  const walker=createWalker(),p=walker.pose
  const section=$('hall'),tags=$('guestNames')
  const planView=createPlanView(section)
  const manor=buildManor(stage,screen.software),fire=salon(stage,sound,screen.software)
  const host=keeper(stage.scene),companions=arrivals(stage.scene,screen.software)
  if(screen.software)softwareLighting(stage.scene)
  const speech=warning(sound),show=hud()
  const epilogue=returned?dubbing(sound,'estateVi',false):null
  let time=0,yaw=-.495,pitch=-.117,foot=0,phase=0,bob=0,lastLook=-10
  let chapter:Chapter='fireside',age=0,voice=0,auto=true,upstairs=false
  const landing=hall.flights.at(-1)!.to
  if(returned){chapter='explore';auto=false;yaw=0}
  const canReplay=()=>p.z>=landing&&chapter!=='fireside'&&!auto
  function status(state:'online'|'joining'|'retry'|'offline',number=0,count=0,capacity=0){
    section.dataset.state=state
    $('hallNumber').textContent=state==='online'?'Sảnh '+String(number).padStart(2,'0'):'Đại sảnh'
    $('hallCount').textContent=state==='online'?count+' / '+capacity:
      state==='offline'?'Ngoại tuyến':state==='joining'?'Đang kết nối':'Mất kết nối · Đang thử lại'
  }
  const crowd=online?createCrowd(stage.scene,tags,screen.software||settings.mobile,(position,stride)=>{
    guestStep?.({x:p.x,y:floorHeight(p.z),z:p.z,yaw},position,stride)
  }):null
  const network=crowd?connectHall(name,walker,crowd,{
    status,
    spawn(angle){
      if(chapter==='fireside')return
      yaw=returned?atan2(p.x-keeperX,p.z-29.95):angle
      if(chapter==='explore')auto=false
      else enter('stairs')
    }
  }):null
  if(!network)status('offline')
  const send=network?.send??(()=>null)
  $('guestName').textContent=name
  section.hidden=tags.hidden=false
  if(sound.active)sound.smooth(sound.active.bed.gain,.49)

  function enter(next:Chapter){
    if(next==='fireside'||next==='stairs')returned=false
    age=0;chapter=next;lastLook=-10
    speech.pause()
    if(next==='fireside'||next==='inscription'){
      voice=next==='fireside'?0:threshold
      speech.reset(voice)
    }
    if(next==='stairs'||next==='fireside')auto=true
    if(next==='explore')auto=false
    if(next==='opening')play(sound,'door',0,'heavy')
    if(sound.active)sound.smooth(sound.active.bed.gain,next==='fireside'?.54:1,.4)
  }
  function turn(dx:number,dy:number){
    if(!dx&&!dy||chapter==='epilogue'||chapter==='crossing')return
    if(abs(dx)+abs(dy)>.002)lastLook=time
    yaw+=dx
    pitch=clamp(pitch+dy,-1.28,1.22)
  }
  function use(){
    switch(chapter){
      case 'fireside':enter('stairs');break
      case 'stairs':auto=!auto;lastLook=-10;break
      case 'inscription':enter('opening');break
      case 'epilogue':enter('crossing');break
      case 'explore':enter('stairs');break
    }
  }
  function lookAt(angle:number,up:number,dt:number){
    if(time-lastLook<2.81)return
    const k=1-exp(-dt*3.49)
    yaw+=wrap(angle-yaw)*k
    pitch+=(up-pitch)*k
  }
  function walk(dt:number,{forward,right,run}:Controls){
    const ox=p.x,oz=p.z
    let cmd=motion(yaw,0,0,false),zoom=1
    function towards(x:number,z:number,speed:number){
      const next=manorPlan.waypoint(p,{x,z})
      const distance=hypot(next.x-p.x,next.z-p.z)
      const ratio=min(1,distance/max(.065,dt)/hall.walk,speed)
      cmd=motion(atan2(p.x-next.x,p.z-next.z),ratio,0,false)
      return hypot(x-p.x,z-p.z)
    }
    if(chapter==='fireside'){
      const view=conversationView(p.x,p.z,voice)
      lookAt(view.angle,view.pitch,dt)
      if(time-lastLook>2.81&&!settings.reduced)zoom+=view.focus
      towards(keeperX,voice>12.4?30.52:31.65,voice>12.4?.31:.67)
    }else if(chapter==='stairs'||chapter==='explore'){
      if(forward||right)auto=false
      const climbing=hall.flights.some(f=>p.z<f.end+1.14&&p.z>f.start-.08)
      if(auto){
        const approaching=p.z>=30.4&&abs(p.x)>.14
        const z=approaching?max(p.z,30.55):4.18
        const face=approaching?atan2(p.x,1.16):atan2(p.x,max(1.67,p.z-4.18))
        lookAt(face,climbing?.373:p.z>11.6?.016:.099,dt)
        if(towards(0,z,approaching?.75:.89)<.13&&!approaching)enter('inscription')
      }else{
        if(time-lastLook>2.25&&forward)pitch+=((climbing?.385*cos(yaw):.056)-pitch)*(1-exp(-dt*3.48))
        cmd=motion(yaw,forward,right,run)
        if(chapter==='stairs'&&p.z<4.59&&abs(p.x)<1.41)enter('inscription')
      }
    }else if(chapter!=='epilogue'){
      const lady=chapter==='inscription'?step(voice,cues[14].start-.71,cues[14].start+.15)*(1-step(voice,cues[14].end-.15,cues[14].end+.68)):0
      lookAt(atan2(p.x,p.z)-.87*lady,.116-.166*lady,dt)
    }
    if(camera.zoom!==zoom){
      camera.zoom=Math.abs(zoom-camera.zoom)<.001?zoom:camera.zoom+(zoom-camera.zoom)*(1-exp(-dt*4))
      camera.updateProjectionMatrix()
    }
    cmd.yaw=motion(yaw,0,0,false).yaw
    walker.update(dt,cmd,send)
    if(p.z<25.2)upstairs=true
    if(p.z>30.2)upstairs=false
    const traveled=hypot(p.x-ox,p.z-oz)
    phase+=traveled*4.2
    bob+=(min(1,traveled/max(.001,dt*2.2))-bob)*(1-exp(-dt*12))
    foot=max(0,foot-dt)
    if(traveled>.002&&!foot){
      if(sound.ready)sound.footstep(run?.76:.35,'wood')
      foot=run?.32:.48
    }
  }
  function message():Prompt{
    const floor=p.z>22.9?'Tầng I   ·   Phòng khách':p.z>14.25?'Tầng II   ·   Hành lang':'Tầng III   ·   Huyết Môn'
    switch(chapter){
      case 'fireside':case 'inscription':{
        const cue=speech.cue,active=voice>=cue.start-.12&&voice<=cue.end+.47
        return {floor,talking:true,fade:chapter==='fireside'?1-step(age,0,.81):0,
          label:active?cue.speaker:'',line:active?cue.text:'',
          verb:chapter==='fireside'?'Bỏ qua đối thoại':'Xem cửa mở'}
      }
      case 'opening':return {floor,talking:true}
      case 'epilogue':return {floor,talking:true,label:'Huyết Môn I',line:'Khu biệt thự không người',verb:'Bước qua Huyết Môn',replay:true,end:true}
      case 'crossing':return {floor,talking:true,fade:step(age,.95,1.82)}
      case 'stairs':return {floor,verb:auto?'Dừng bước':'Đi tiếp',replay:canReplay()}
      case 'explore':return {floor,verb:p.z<10.8?'Xem lại Huyết Môn':'Lên tầng ba',replay:canReplay(),
        line:returned&&time<8?rescued?echoes.home[1]:'Lại là chậu lửa ấy… Chỉ có Thừa Phong về cùng mình.':''}
    }
  }
  function update(dt:number,controls:Controls){
    time+=dt;age+=dt
    viewport.adapt(dt)
    if(chapter==='fireside'||chapter==='inscription'){
      voice=speech.advance(dt)
      if(chapter==='fireside'&&voice>=threshold)enter('stairs')
      if(chapter==='inscription'&&voice>=duration)enter('opening')
    }else if(chapter==='opening'&&age>=3.36)enter('epilogue')
    else if(chapter==='epilogue'&&age>.32&&controls.forward>0)enter('crossing')
    else if(chapter==='crossing'&&age>1.9){go('estate');return}
    walk(dt,controls)
    const reduced=settings.reduced,animation=reduced?0:time
    const sway=reduced?0:bob
    camera.position.set(p.x,1.62+floorHeight(p.z)+.023*sway*sin(phase),p.z)
    camera.rotation.set(pitch,yaw,.004*sway*sin(phase+Math.PI/2),'YXZ')
    if(chapter==='crossing'){
      const k=step(age,0,1.89)
      camera.position.x*=1-k
      camera.position.z+=(.09-camera.position.z)*k
      camera.rotation.y-=wrap(yaw)*k
      camera.rotation.x*=1-k
    }
    const speaking=chapter==='fireside'||chapter==='inscription'
    const speaker=speaking?speech.cue.role:''
    const dim=reduced||!speaking?1:1-.37*step(voice,44,46)*(1-step(voice,48.7,50.22))
    manor(animation,p.z,dim)
    if(stage.upper.visible)stage.update(time,reduced,chapter==='opening'?step(age,.49,3.03):chapter==='epilogue'||chapter==='crossing'?1:0)
    fire(time,p.z,reduced)
    host(animation,camera.position,chapter==='fireside'?voice:0,speaker==='host'?speech.mouth:0,dim)
    const progress=speaking?voice:chapter==='stairs'?threshold:duration
    companions(animation,camera.position,progress,speech.mouth,speaker,upstairs,bob,returned,rescued)
    crowd?.update(camera,time,dt)
    planView.draw(manorPlan,p,yaw)
    const prompt=message()
    epilogue?.speak(returned?prompt.line??'':'')
    show(prompt)
    screen.renderer.render(stage.scene,camera)
  }
  function dispose(){
    speech.pause();epilogue?.pause()
    network?.dispose()
    planView.dispose()
    tags.replaceChildren()
    section.hidden=true
    disposeTree(stage.scene)
  }
  return {
    turn,update,dispose,use,
    suspend(){speech.pause();epilogue?.pause()},
    action(key) {
      if(key==='F3')planView.toggle()
      if(key==='hallUse')use()
      if(key==='replay'||key==='KeyR'){
        if(chapter==='epilogue')enter('explore')
        else if(canReplay())enter('fireside')
      }
    },
    pause: {
      title:'Quỷ Xá',
      description: online ? 'Khám phá biệt thự cùng những Quỷ Khách khác.' : 'Bạn đang khám phá biệt thự ở chế độ ngoại tuyến.',
      leave:'Rời đại sảnh'
    }
  }
}
