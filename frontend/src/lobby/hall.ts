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
import {warning,duration,threshold} from './dialogue.ts'
import {salon} from './salon.ts'
import {hud,type Prompt} from './hud.ts'
import type {GameScene,SceneContext} from '../scenes.ts'
import {createHallAudio} from './soundscape.ts'
import {play} from '../audio/effects.ts'
import type {Controls} from '../core/controls.ts'

const {sin,cos,hypot,max,min,exp,abs,atan2}=Math
const wrap=(a:number)=>atan2(sin(a),cos(a))
type Chapter='fireside'|'stairs'|'inscription'|'opening'|'epilogue'|'crossing'|'explore'

function cullPointLights(scene:T.Scene){
  const lights:T.PointLight[]=[]
  scene.traverse(object=>{
    if(object instanceof T.PointLight&&object.distance>0)lights.push(object)
  })
  const viewProjection=new T.Matrix4(),frustum=new T.Frustum(),bounds=new T.Sphere()
  return (camera:T.PerspectiveCamera)=>{
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const light of lights){
      light.getWorldPosition(bounds.center)
      bounds.radius=light.distance+.2
      // Keep scene visibility intact. The camera can omit bulbs whose full
      // influence is off-screen even if the room containing them is visible.
      if(frustum.intersectsSphere(bounds))light.layers.enable(0)
      else light.layers.disable(0)
    }
  }
}

function prepareStairRendering(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,
  hardware:boolean,prepare:(preview:T.PerspectiveCamera)=>void){
  const visibility:{object:T.Object3D;visible:boolean}[]=[]
  const lights:{light:T.Light;mask:number;intensity:number}[]=[]
  scene.traverse(object=>{
    visibility.push({object,visible:object.visible})
    if(object instanceof T.Light)lights.push({light:object,mask:object.layers.mask,intensity:object.intensity})
  })
  const preview=camera.clone()
  const viewport=renderer.getViewport(new T.Vector4()),scissor=renderer.getScissor(new T.Vector4())
  const scissorTest=renderer.getScissorTest(),width=64/renderer.getPixelRatio(),height=width/camera.aspect
  try{
    // Draw into the default framebuffer behind the loading veil. A narrow
    // scissor keeps shading cheap while the driver prepares draw pipelines.
    renderer.setViewport(0,0,width,height)
    renderer.setScissor(0,0,width,height)
    renderer.setScissorTest(true)
    // Sample the foyer, the next room as it comes into view, and the stairs.
    const roomEntry=27.12
    for(const [z,pitch] of [[28.45,.016],[roomEntry,.016],[23.9,.373]]){
      preview.position.set(0,1.62+floorHeight(z),z)
      preview.rotation.set(pitch,0,0,'YXZ')
      prepare(preview)
      // The room lights change the shader variants even for surfaces outside
      // the preview's frustum. Compile those before the player can turn.
      if(hardware&&z===roomEntry)renderer.compile(scene,preview)
      renderer.render(scene,preview)
    }
    renderer.getContext().finish()
  }finally{
    for(const {object,visible} of visibility)object.visible=visible
    for(const {light,mask,intensity} of lights){light.layers.mask=mask;light.intensity=intensity}
    renderer.setViewport(viewport)
    renderer.setScissor(scissor)
    renderer.setScissorTest(scissorTest)
  }
}

export function returnTogether(context:SceneContext){
  return createScene(context,true,true)
}
export function returnToHall(context:SceneContext){
  return createScene(context,true)
}

export function createScene({screen,name,audio:sound,settings,online,go}:SceneContext,returned=false,rescued=false):GameScene{
  const stage=createBloodDoor(screen.software)
  const camera=new T.PerspectiveCamera(66,1,.035,35)
  const viewport=createViewport(screen,camera,{detailFirst:screen.software})
  const walker=createWalker(),p=walker.pose
  const section=$('hall'),tags=$('guestNames')
  const planView=createPlanView(section)
  const manor=buildManor(stage,screen.software),fire=salon(stage,sound,screen.software)
  const host=keeper(stage.scene,screen.software),companions=arrivals(stage.scene,screen.software)
  const cullLights=screen.software?cullPointLights(stage.scene):null
  if(screen.backend==='webgl'){
    if(cullLights)softwareLighting(stage.scene)
    if(!returned)prepareStairRendering(screen.renderer,stage.scene,camera,!screen.software,preview=>{
      const z=preview.position.z
      manor(0,z,1)
      fire(0,z,true)
      host(0,preview.position,0,0,1)
      companions(0,preview.position,threshold,0,'',z<25.2,0)
      cullLights?.(preview)
    })
  }
  const guestStep=createHallAudio(sound)
  const speech=warning(sound),show=hud()
  const epilogue=returned?dubbing(sound,'estateVi',false):null
  let time=0,yaw=returned?0:-.495,pitch=-.117,foot=0,phase=0,bob=0,lastLook=-10
  let chapter:Chapter=returned?'explore':'stairs',age=0,voice=0,auto=false,upstairs=false
  const passage={x:0,z:0}
  let sealedAt=-1,exitAt=-1
  const landing=hall.flights.at(-1)!.to
  const canReplay=()=>p.z>=landing&&(chapter==='stairs'||chapter==='explore')&&!auto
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
      if(chapter==='fireside'||chapter==='crossing')return
      yaw=returned?atan2(p.x-keeperX,p.z-29.95):angle
      if(chapter!=='explore'&&chapter!=='stairs')enter('stairs')
    }
  }):null
  if(!network)status('offline')
  const send=network?.send??(()=>null)
  $('guestName').textContent=name
  section.hidden=tags.hidden=false
  if(sound.active)sound.smooth(sound.active.bed.gain,.49)

  function enter(next:Chapter,guide=false){
    if(next==='fireside'||next==='stairs')returned=false
    age=0;chapter=next;lastLook=-10
    speech.pause()
    if(next==='fireside'){
      voice=0
      speech.reset()
    }
    auto=guide
    if(next==='opening'){
      play(sound,'door',0,'heavy')
      void import('../estate/scene.ts').catch(()=>{})
    }
    if(next==='crossing'){
      Object.assign(passage,p)
      sealedAt=exitAt=-1
    }
    if(sound.active)sound.smooth(sound.active.bed.gain,next==='crossing'?.22:next==='fireside'?.54:1,.4)
  }
  function turn(dx:number,dy:number){
    if(!dx&&!dy)return
    if(abs(dx)+abs(dy)>.002)lastLook=time
    yaw+=dx
    pitch=clamp(pitch+dy,-1.28,1.22)
  }
  function use(){
    switch(chapter){
      case 'fireside':enter('stairs');break
      case 'stairs':auto=!auto;lastLook=-10;break
      case 'inscription':enter('opening');break
      case 'epilogue':case 'crossing':if(exitAt<0)auto=!auto;break
      case 'explore':enter('stairs',true);break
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
    }else if(chapter==='epilogue'){
      if(forward||right)auto=false
      if(auto){
        lookAt(atan2(p.x,p.z),.033,dt)
        towards(0,2,.74)
      }
      else cmd=motion(yaw,forward,right,run)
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
    }else lookAt(atan2(p.x,p.z),.116,dt)
    if(camera.zoom!==zoom){
      camera.zoom=Math.abs(zoom-camera.zoom)<.001?zoom:camera.zoom+(zoom-camera.zoom)*(1-exp(-dt*4))
      camera.updateProjectionMatrix()
    }
    cmd.yaw=motion(yaw,0,0,false).yaw
    walker.update(dt,cmd,send)
    if(chapter==='epilogue'&&p.z<=2.11&&abs(p.x)<1.21&&(cmd.dz<0||auto))enter('crossing',auto)
    if(p.z<25.2)upstairs=true
    if(p.z>30.2)upstairs=false
    walkSound(hypot(p.x-ox,p.z-oz),dt,run)
  }
  function walkSound(traveled:number,dt:number,run:boolean,stone=false){
    phase+=traveled*4.2
    bob+=(min(1,traveled/max(.001,dt*2.2))-bob)*(1-exp(-dt*12))
    foot=max(0,foot-dt)
    if(traveled>.002&&!foot){
      if(sound.ready)sound.footstep(run?.76:stone?.29:.35,stone?'stone':'wood')
      foot=run?.32:.48
    }
  }
  function walkPassage(dt:number,{forward,right,run}:Controls){
    if(exitAt>=0)return
    if(forward||right)auto=false
    const {x,z}=passage
    const pace=(run?3.28:2.45)*dt/max(1,hypot(forward,right))
    if(auto){
      lookAt(0,.01,dt)
      passage.x=x*(1-exp(-dt*4))
      passage.z-=dt*2.1
    }else{
      passage.z=clamp(z+(-cos(yaw)*forward-sin(yaw)*right)*pace,-8.15,sealedAt<0?3.35:-.52)
      const width=passage.z>.5?1.29:1.15
      passage.x=clamp(x+(cos(yaw)*right-sin(yaw)*forward)*pace,-width,width)
    }
    // Keep the rhythm of the existing walk on both sides of the threshold.
    walkSound(hypot(passage.x-x,passage.z-z),dt,run,passage.z<0)
    if(sealedAt<0&&passage.z>p.z+.32){enter('epilogue');return}
    if(sealedAt<0&&passage.z< -1.63){
      sealedAt=age
      play(sound,'door',.08,'metal')
    }
    if(passage.z< -7.55)exitAt=age
  }
  function message():Prompt{
    const floor=p.z>22.9?'Tầng I   ·   Phòng khách':p.z>14.25?'Tầng II   ·   Hành lang':'Tầng III   ·   Huyết Môn'
    switch(chapter){
      case 'fireside':{
        const cue=speech.cue,active=voice>=cue.start-.12&&voice<=cue.end+.47
        return {floor,talking:true,label:active?cue.speaker:'',line:active?cue.text:'',verb:'Dừng nghe'}
      }
      case 'inscription':return {floor,verb:'Mở Huyết Môn'}
      case 'opening':return {floor,talking:true}
      case 'epilogue':return {floor,verb:auto?'Dừng bước':'Bước qua Huyết Môn',replay:true,end:true}
      case 'crossing':return {floor,passage:true,verb:exitAt>=0?'':auto?'Dừng bước':'Đi tiếp',replay:sealedAt<0,end:sealedAt<0,
        line:sealedAt>=0&&age-sealedAt<2.35?'Cánh cửa khép lại sau lưng.':'',fade:exitAt<0?0:step(age,exitAt,exitAt+.56)}
      case 'stairs':return {floor,fade:1-step(time,0,.52),verb:auto?'Dừng bước':'Đi tới Huyết Môn',replay:canReplay()}
      case 'explore':return {floor,verb:p.z<10.8?'Xem lại Huyết Môn':'Lên tầng ba',replay:canReplay(),
        line:returned&&time<8?rescued?echoes.home[1]:'Lại là chậu lửa ấy… Chỉ có Thừa Phong về cùng mình.':''}
    }
  }
  function update(dt:number,controls:Controls){
    time+=dt;age+=dt
    viewport.adapt(dt)
    if(chapter==='fireside'){
      voice=speech.advance(dt)
      if(voice>=threshold)enter('stairs')
    }else if(chapter==='opening'&&age>=3.36)enter('epilogue')
    if(chapter==='crossing'){
      if(exitAt>=0&&age-exitAt>.59){go('estate');return}
      walkPassage(dt,controls)
    }else walk(dt,controls)
    const reduced=settings.reduced,animation=reduced?0:time
    const sway=reduced?0:bob
    camera.position.set(p.x,1.62+floorHeight(p.z)+.023*sway*sin(phase),p.z)
    camera.rotation.set(pitch,yaw,.004*sway*sin(phase+Math.PI/2),'YXZ')
    if(chapter==='crossing'){camera.position.x=passage.x;camera.position.z=passage.z}
    const speaking=chapter==='fireside'
    const speaker=speaking?speech.cue.role:''
    const dim=reduced||!speaking?1:1-.37*step(voice,44,46)*(1-step(voice,48.7,50.22))
    manor(animation,p.z,dim)
    const closing=chapter==='crossing'&&sealedAt>=0?step(age,sealedAt,sealedAt+.83):0
    if(stage.upper.visible)stage.update(time,reduced,chapter==='opening'?step(age,.49,3.03):chapter==='epilogue'||chapter==='crossing'?1:0,closing)
    fire(time,p.z,reduced)
    host(animation,camera.position,chapter==='fireside'?voice:0,speaker==='host'?speech.mouth:0,dim)
    const progress=speaking?voice:chapter==='stairs'?threshold:chapter==='inscription'?min(duration,threshold+age):duration
    companions(animation,camera.position,progress,speech.mouth,speaker,upstairs,bob,returned,rescued)
    crowd?.update(camera,time,dt)
    planView.draw(manorPlan,p,yaw)
    const prompt=message()
    epilogue?.speak(returned?prompt.line??'':'')
    show(prompt)
    cullLights?.(camera)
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
        if(chapter==='epilogue'||chapter==='crossing'&&sealedAt<0)enter('explore')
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
