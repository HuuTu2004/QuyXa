import './opening.css'
import * as T from 'three'
import {attackAudio} from '../audio/attack.ts'
import {deathFrame,deathSounds} from '../core/death.ts'
import {dubbing} from '../audio/dubbing.ts'
import {panePan} from '../audio/spatial.ts'
import {createPlanView} from '../core/planView.ts'
import {clipSoftwarePointLighting} from '../graphics/softwareLighting.ts'
import {createViewport,disposeTree} from '../core/screen.ts'
import {createLetter} from './letter.ts'
import {createBoarding} from './boarding.ts'
import {createBus} from './bus/stage.ts'
import {createVilla} from './villa.ts'
import {element as $} from '../ui/dom.ts'
import type {Place,Phase,Stage} from './stage.ts'
import type {GameScene, SceneContext} from '../scenes.ts'
import {createOpeningAudio} from './soundscape.ts'
import type {Controls} from '../core/controls.ts'
import {clamp,step,lerp} from '../graphics/craft.ts'
import {brakeAt,breaksAt,busDialogue,cues,curtainUp,dodgeOpen,endRide,enterHallAt,hornAt,impacts,introLineLength,latchAt,letterLine,letterLineAt,standSeconds,swerveAt,swipeAt,windshieldImpact} from './direction.ts'
import {captureAt,escapeSeconds,retryAt,roomTime,runAt,turnAway,windowHits} from './windowTiming.ts'

const {sin,cos,hypot,PI,exp,atan2,min,max}=Math
const shortest=(a:number)=>atan2(sin(a),cos(a))
const write=(el:HTMLElement,value:string)=>{if(el.textContent!==value)el.textContent=value}

// Each entry owns one Three.js scene. Phases within a scene keep the same clock,
// camera and audio context. Only player actions can open the letter or board.
type Location=[(name:string,camera:T.PerspectiveCamera,software:boolean)=>Stage,Phase]
const places:Record<Place,Location>={
  letter:[createLetter,'wake'],
  street:[createBoarding,'street'],
  bus:[(_name,camera,software)=>createBus(camera,software),'aisle'],
  villa:[createVilla,'villa']
}
const walks:Partial<Record<Phase,[number,number,string,string]>>={
  desk:[1.17,-.5,'Đến bàn viết','Mở thư'],
  exit:[.82,-.12,'Chạy ra cửa','Mở cửa'],
  street:[1.51,-.078,'Đến xe buýt','Lên xe'],
  aisle:[.85,-.119,'Đi lên đầu xe',''],
  villa:[2.05,.06,'Đến cửa biệt thự','Gõ cửa'],
}

export function createScene({screen,name,audio,settings,go}: SceneContext): GameScene {
  const sound=createOpeningAudio(audio),dub=dubbing(audio,'introVi',true)
  const biteSound=attackAudio(audio)
  const letterLineEnd=letterLineAt+introLineLength(letterLine)+.19
  const finalBoardingLine=busDialogue.aisle!.at(-1)!
  const talkEnds=finalBoardingLine.at+introLineLength(finalBoardingLine.text)
  let reborn=false
  const done=()=>go('hall')
  const {renderer}=screen,canvas=renderer.domElement
  const camera=new T.PerspectiveCamera(66,1,.025,90)
  camera.rotation.order='YXZ'
  const viewport=createViewport(screen,camera)
  const section=$('prologue'),next=$<HTMLButtonElement>('nextScene'),label=next.querySelector('span')!
  const subtitle=$('sceneLines')
  const planView=createPlanView(section)
  const fade=$('fadeStory'),lids=document.createElement('div')
  const previousFilter=canvas.style.filter
  lids.className='eyelids'
  section.prepend(lids)
  let stage:Stage,place:Place,phase:Phase,t:number,age:number,auto:boolean,pace:number,foot:number,leaving:number,destination:Place|null
  let initialTarget:Stage['target']
  type Pose={x:number;z:number;yaw:number;pitch:number;eye:number}
  let x:number,z:number,yaw:number,pitch:number,eye:number,roll:number
  let readAt:number,duckAt:number,escapedAt:number,steering=0,from:Pose
  function eyes(aperture=1,blur=0){
    lids.hidden=aperture>=1
    if(!lids.hidden)lids.style.setProperty('--open',aperture.toFixed(3))
    const filter=blur>.04&&!viewport.detailReduced?'blur('+blur.toFixed(2)+'px) '+(previousFilter==='none'?'':previousFilter):previousFilter
    if(canvas.style.filter!==filter)canvas.style.filter=filter
  }
  function change(id:Phase){
    phase=id;age=0;auto=false
    section.dataset.phase=phase
    section.classList.toggle('reading',id==='reading')
    section.classList.toggle('cinema',!walks[id]&&id!=='stop')
    from={x,z,yaw,pitch,eye}
  }
  function releaseScene(){
    if(stage)disposeTree(stage.scene)
    camera.removeFromParent();camera.clear()
    eyes()
  }
  function enter(id:Place){
    const [create,initial]=places[id]
    if(!stage||id!==place){
      releaseScene()
      stage=create(name,camera,screen.software)
      if(screen.backend==='webgl'){
        if(screen.software)clipSoftwarePointLighting(stage.scene)
        if(id==='bus'){
          // Load the hidden crawler and glass materials during the fade into the bus.
          const materials=screen.renderer.compile(stage.scene,camera)
          const textures=new Set<T.Texture>()
          for(const material of materials){
            for(const value of Object.values(material))if(value instanceof T.Texture)textures.add(value)
          }
          for(const texture of textures)screen.renderer.initTexture(texture)
        }
      }
      initialTarget=stage.target
    }
    place=id
    stage.target=initialTarget
    ;[x,eye,z,yaw,pitch]=stage.spawn
    roll=t=pace=foot=leaving=0
    escapedAt=steering=0
    duckAt=readAt=Infinity
    section.hidden=false
    section.dataset.scene=id
    if(id!=='letter')$('storageWarning').hidden=true
    change(initial)
    sound.enter(id)
    render(0)
  }
  function leave(to:Place|null){
    leaving=.001;destination=to
    next.disabled=true
  }
  function turn(dx:number,dy:number){
    if(leaving||(!walks[phase]&&phase!=='assault'&&phase!=='swerve'&&phase!=='stop'&&phase!=='knock'))return
    if(Math.abs(dx)+Math.abs(dy)>.007)auto=false
    yaw+=dx;pitch=clamp(pitch+dy,-1.29,1.25)
  }
  const distance=()=>hypot(stage.target[0]-x,stage.target[1]-z)
  const near=()=>{const walk=walks[phase];return !!walk&&distance()<=walk[0]+.03}
  const canSteer=()=>phase==='assault'&&age>=swerveAt
  function steer(direction:number){
    steering=direction
    change('swerve')
    sound.play('swerve',direction*.36)
  }
  function action(){
    if(leaving)return ''
    const walk=walks[phase]
    if(walk)return auto?'Dừng lại':near()?walk[3]:walk[2]
    if(phase==='wake'&&age>=curtainUp)return 'Ngồi dậy'
    if(phase==='reading'&&age>=hornAt+.84)return 'Hạ thư'
    if(phase==='assault'&&dodgeOpen(age)&&duckAt===Infinity)return 'Cúi xuống!'
    if(canSteer())return 'Bẻ lái!'
    if(phase==='stop')return 'Xuống xe'
    return ''
  }
  function use(){
    if(!action())return
    if(walks[phase]&&!near()){auto=!auto;return}
    switch(phase){
      case 'wake':sound.play('fabric');change('rise');break
      case 'desk':readAt=t;sound.play('paper');change('reading');break
      case 'reading':sound.play('paper');change('intrusion');break
      case 'exit':escapedAt=age;sound.play('door');change('outside');break
      case 'street':sound.play('brakes');change('board');break
      case 'assault':
        if(canSteer())steer(-1)
        else {duckAt=age;sound.play('fabric')}
        break
      case 'stop':sound.play('door');leave('villa');break
      case 'villa':sound.play('knock');change('knock');break
    }
  }
  function walk(dt:number,{forward,right,run}:Controls){
    const len=hypot(forward,right)
    if(len>.1)auto=false
    const [range,tilt]=walks[phase]!
    let dx=(-sin(yaw)*forward+cos(yaw)*right)/max(len,1)
    let dz=(-cos(yaw)*forward-sin(yaw)*right)/max(len,1)
    const sprint=run||phase==='exit'
    const speed=phase==='aisle'?1.14:sprint?3.85:auto?2.27:2.02
    const body={x,z}
    let stride=speed*dt
    if(auto){
      // Aim for a reachable spot just inside interaction range, never the
      // centre of a desk, door, or driver's station.
      const goal={x:stage.target[0],z:stage.target[1]+(phase==='exit'?-.8:.8)*range}
      const next=stage.plan.waypoint(body,goal)
      const d=max(.001,hypot(next.x-x,next.z-z))
      stride=min(stride,d)
      dx=(next.x-x)/d;dz=(next.z-z)/d
      const mix=1-exp(-7*dt)
      yaw+=shortest(atan2(-dx,-dz)-yaw)*mix
      pitch+=(tilt-pitch)*mix
    }
    stage.plan.move(body,dx*stride,dz*stride)
    const traveled=hypot(body.x-x,body.z-z)
    x=body.x;z=body.z
    if(auto&&distance()<=range)auto=false
    pace+=traveled*5.28
    if(traveled>.001&&!foot){
      sound.footstep(sprint?.91:.54)
      foot=sprint?.28:.49
    }
    if(phase==='aisle'&&near()&&age>=talkEnds)change('assault')
  }
  function wake(){
    const focus=step(t,.41,1.87)
    const blink=step(t,.1,.52)*.47-step(t,.65,.79)*.47+step(t,.82,1.67)
    const sit=phase==='rise'?step(age,0,standSeconds):0
    const lift=step(sit,0,.63),stand=step(sit,.52,1)
    const amount=settings.reduced?0:1
    eyes(settings.reduced?step(t,.12,1.52):blink,(1-focus)*amount*5)
    x=1.409-.496*lift-.383*stand;z=3.414-.54*lift
    eye=.873+.295*lift+.363*stand
    pitch=lerp(.44,-.143,focus)-.094*lift+.066*stand
    yaw=.308+.045*focus+.68*lift-.829*stand
    roll=(-.34+.089*focus+.069*sin(t*2.8)*(1-focus))*(1-lift)*amount
    return sit
  }
  function ride(danger:number){
    const reduced=settings.reduced
    const moving=1-step(danger,brakeAt,endRide)
    const duck=duckAt===Infinity?0:step(danger-duckAt,0,.265)*(1-step(danger,swipeAt+.17,swerveAt))
    let vibration=0
    for(const strike of impacts){
      if(strike===swerveAt&&!steering)continue
      const gap=danger-strike
      if(gap>=0&&gap<.37)vibration+=exp(-gap*9)*(strike===swerveAt?1:.32)
    }
    const swipe=duckAt===Infinity&&danger>=swipeAt&&danger<swipeAt+.48
    if(!reduced){
      roll=(.012*sin(t*2.67)+.003*sin(t*39))*moving+.049*vibration*sin(t*51)
      roll+=steering*.132*sin(4.9*(danger-swerveAt))*step(danger,swerveAt,swerveAt+.18)*(1-step(danger,swerveAt+.36,swerveAt+1.48))
      if(swipe)roll+=.051*cos(t*13)
      eyes(1,swipe?3.5:0)
    }
    eye=1.5-duck*.59+(reduced?0:(.015*sin(t*2.21)+.004*sin(t*39))*moving+.041*vibration*cos(t*46))
    return duck
  }
  function render(dt:number){
    viewport.adapt(dt)
    const motion=settings.reduced?0:1
    const sit=phase==='wake'||phase==='rise'?wake():1
    const danger=phase==='assault'?min(age,swerveAt):phase==='swerve'?swerveAt+age:phase==='stop'?endRide:-1
    const duck=place==='bus'?ride(danger):0
    const board=phase==='board'?step(age,0,1.79):0
    const knock=phase==='knock'?age:-1
    const exitTime=phase==='outside'?age:0
    const intrusion=roomTime(phase,age,escapedAt)
    const lower=phase==='intrusion'?step(age,0,.61):phase==='reading'?0:1
    const read=readAt===Infinity?-1:t-readAt
    const impact=phase==='intrusion'?windowHits.reduce((v,at)=>age<at?v:max(v,exp(-9*(age-at))),0):0
    const recoil=windshieldImpact(danger)
    const rebound=step(danger,breaksAt+.22,breaksAt+.35)*(1-step(danger,breaksAt+.37,breaksAt+.61))
    const catchGlass=step(danger,latchAt,latchAt+.042)*(1-step(danger,latchAt+.052,breaksAt))
    const focus=phase==='intrusion'?step(age,.33,1.13)*(1-step(age,3.1,turnAway)):0
    const zoom=1+focus*(settings.reduced?.16:.43)
    if(zoom!==camera.zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
    camera.position.set(x+motion*.043*recoil,
      eye+motion*(.006*sin(1.73*t)+.023*sin(pace)*min(1,foot*7)+.037*impact*sin(55*t)-.139*recoil+.036*rebound),
      z+motion*.153*recoil)
    camera.rotation.set(
      pitch+motion*(.002*cos(t*1.53)+.039*impact+.022*catchGlass-.099*recoil+.044*rebound),
      yaw+motion*(-.045*catchGlass+.061*recoil),
      roll+motion*(.003*sin(t*1.3)+.044*impact*cos(61*t)-.112*recoil+.035*rebound),'YXZ')
    const lines=busDialogue[phase]
    let line
    if(lines){
      for(const candidate of lines)if(age>=candidate.at)line=candidate
      if(line&&age>=line.at+introLineLength(line.text))line=undefined
    }
    const speaker=line?.passenger??-1
    const source=stage.seats?.[speaker]
    const words=line?.text??(!reborn&&phase==='reading'&&age>=letterLineAt&&age<letterLineEnd?letterLine:'')
    const mouth=dub.speak(words,line??words,!!source,source?panePan({x,z,yaw},source)*.84:0)
    const crawler=stage.update(t,dt,settings.reduced,{sit,read,lower,exitTime,board,danger,duck,intrusion,knock,speaker,mouth,steering})
    sound.listen({x,z,yaw,phase,t,read,exitTime,board,danger,duck,crawler,intrusion,knock})
    planView.draw(stage.plan,camera.position,yaw)
    renderer.render(stage.scene,camera)

    const prompt=action()
    write(label,prompt)
    next.hidden=next.disabled=!prompt
    write(subtitle,line?line.speaker+' · '+words:words)
    section.classList.toggle('duck',phase==='assault'&&!!prompt)
    section.classList.toggle('hit',phase==='caught'&&age>=captureAt||phase==='assault'&&age>=swipeAt&&age<swipeAt+.48&&duckAt===Infinity)
    let caught=0
    if(phase==='caught'){
      const f=deathFrame(age)
      caught=step(age,1.4,retryAt-.32)
      eyes(1-(settings.reduced?f.weak:f.lids),settings.reduced?0:5*f.lids)
      section.style.setProperty('--wound',String(f.wound))
    }
    const cut=settings.reduced&&phase==='intrusion'?step(age,turnAway,3.8)*(1-step(age,3.91,runAt)):0
    fade.style.opacity=String(leaving?min(1,leaving/.31):max(0,1-t/.37,cut,caught))
  }
  function animate(dt:number,controls:Controls){
    if(phase==='exit'&&age>=escapeSeconds){change('caught');return}
    if(walks[phase])return walk(dt,controls)
    if(phase==='wake'&&age>curtainUp&&hypot(controls.forward,controls.right)>.1)return use()
    if(phase==='rise'&&age>=standSeconds){
      roll=0;eyes();change('desk')
      auto=hypot(controls.forward,controls.right)<.1
    }else if(phase==='reading'){
      const k=1-exp(-dt*6)
      yaw+=shortest(atan2(x,z-.15)-yaw)*k;pitch+=(-.211-pitch)*k
      if(age>=hornAt+2.3)use()
    }else if(phase==='intrusion'){
      // Follow the paper down, look up at the window, recoil and turn to the exit.
      const lean=step(age,.1,.91),back=step(age,2.84,3.43)
      const turn=step(age,turnAway,runAt)
      x=lerp(from.x,.075,lean)
      z=lerp(from.z,.84,lean)+.38*back
      yaw=lerp(lerp(from.yaw,.042,lean),PI-.03,turn)
      pitch=lerp(lerp(from.pitch,.052,lean),-.12,turn)
      eye=1.525-.072*back+.058*turn
      if(age>=runAt){
        stage.target=[0,3.81]
        change('exit')
      }
    }else if(phase==='caught'){
      deathSounds(age-dt,age,biteSound)
      const f=deathFrame(age),motion=settings.reduced?0:1
      // Recoil towards the door using the apartment's solid footprints.
      const body={x,z}
      stage.plan.move(body,0,from.z+.41*f.down-z)
      z=body.z
      yaw=from.yaw+shortest(-from.yaw)*f.reach+motion*.081*f.side
      pitch=lerp(from.pitch,.016,f.reach)+.51*f.down+motion*(.084*f.bite+.17*f.rebound)
      eye=lerp(from.eye,.237,f.floor)+motion*(.048*f.tear-.091*f.jerk*(1-f.down))
      roll=motion*(-.46*f.down+.12*f.side-.059*f.weak)
      if(age>=retryAt){
        reborn=true
        enter('letter')
        biteSound('inhale')
      }
    }else if(phase==='outside'||phase==='board'){
      const outside=phase==='outside',boarding=phase==='board'
      const length=outside?1.22:1.79
      const mix=step(age,0,length)
      yaw=from.yaw+shortest((outside?PI:0)-from.yaw)*step(mix,0,.66)
      // Centre the body between the doorposts before crossing the threshold.
      x=lerp(from.x,0,step(mix,0,.44))
      const approach=boarding?lerp(from.z,max(from.z,.6),step(mix,0,.09)):from.z
      z=lerp(approach,outside?3.73:-.952,step(mix,.41,1))
      pitch=lerp(from.pitch,boarding?-.19:0,mix)
      if(boarding){
        eye=1.542+.9*step(mix,.51,1)+(settings.reduced?0:.028*sin(7*PI*mix))
        if(age>=1.28&&age-dt<1.28)sound.play('roof',-.24)
      }
      if(age>=length)leave(outside?'street':'bus')
    }else if(phase==='assault'){
      if(age>=swipeAt&&age-dt<swipeAt)sound.play(duckAt===Infinity?'scare':'swish',-.18)
      if(canSteer()&&Math.abs(controls.right)>.15)steer(Math.sign(controls.right))
    }else if(phase==='swerve'){
      if(age>=endRide-swerveAt)change('stop')
    }else if(phase==='knock'&&age>=enterHallAt)leave(null)
  }
  function update(dt:number,controls:Controls){
    t+=dt;age+=dt;foot=max(0,foot-dt)
    if(leaving){
      leaving+=dt
      if(leaving>=.35)return destination?enter(destination):done()
    }else{
      for(const [time,key,pan,pane] of cues[phase]||[]){
        if(age-dt<time&&age>=time)sound.play(key,pane?panePan({x,z,yaw},pane):pan)
      }
      animate(dt,controls)
    }
    render(dt)
  }
  function dispose(){
    dub.pause()
    releaseScene()
    planView.dispose()
    lids.remove()
    section.hidden=true
    section.classList.remove('reading','cinema','hit','duck','grabbed')
  }
  try {
    enter('letter')
  } catch(error) {
    dispose()
    throw error
  }
  return {
    turn, update, use, dispose, suspend:dub.pause,
    action(key){if(key==='F3')planView.toggle()},
    pointerLock(locked) {
      section.classList.toggle('grabbed',locked)
      $('mouseHint').textContent=locked?'Chuột để nhìn quanh':'Kéo chuột để nhìn quanh'
    }
  }
}
