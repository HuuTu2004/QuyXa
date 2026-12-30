import {cabinPlan} from '../layout.ts'
import * as T from 'three'
import type {Stage,Frame} from '../stage.ts'
import type {XYZ} from './geometry.ts'
import {batch,kit,lit,step} from '../../graphics/craft.ts'
import {invader} from './invader.ts'
import {createFractures} from '../glass.ts'
import {brakeAt,breaksAt,endRide,hushAt,shadowAt,swerveAt,swipeAt,windshieldImpact} from '../direction.ts'
import {busMaterials} from './materials.ts'
import {highway, destination} from './road.ts'
import {cabin} from './cabin.ts'
import {cockpit} from './cockpit.ts'
import {roadside} from './roadside.ts'

function bakeSeatedPose(model:T.SkinnedMesh){
  model.updateMatrixWorld(true)
  const {geometry,material}=model
  const {position,normal}=geometry.attributes
  const vertex=new T.Vector3(),tip=new T.Vector3()
  for(let i=0;i<position.count;i++){
    vertex.fromBufferAttribute(position,i)
    tip.fromBufferAttribute(normal,i).add(vertex)
    model.applyBoneTransform(i,vertex)
    // Transform the end of the normal and subtract the transformed origin
    // so both points use exactly the same skin weights.
    model.applyBoneTransform(i,tip).sub(vertex).normalize()
    position.setXYZ(i,vertex.x,vertex.y,vertex.z)
    normal.setXYZ(i,tip.x,tip.y,tip.z)
  }
  geometry.deleteAttribute('skinIndex')
  geometry.deleteAttribute('skinWeight')
  const mesh=new T.Mesh(geometry,material)
  mesh.position.copy(model.position)
  mesh.quaternion.copy(model.quaternion)
  mesh.scale.copy(model.scale)
  mesh.add(...model.children.slice())
  model.skeleton.dispose()
  return mesh
}

function grips(scene:T.Scene,wheel:T.Group,camera:T.PerspectiveCamera,simple:boolean){
  const group=new T.Group(),{ball}=kit(group,simple)
  const skin=lit(0xbd9274),sleeve=lit(0x40383c)
  const armGeometry=new T.CylinderGeometry(.044,.063,1,simple?7:12)
  const arms=[-1,1].map(s=>{
    ball(skin,s*.206,.049,.044,.056,.081,.053)
    ball(skin,s*.176,.084,.068,.028,.052,.026)
    for(let i=0;i<4;i++)ball(skin,s*(.191+i*.014),.076,.026,.014,.035,.02)
    const arm=new T.Mesh(armGeometry,sleeve)
    arm.visible=false
    scene.add(arm)
    return {s,arm}
  })
  group.visible=false
  wheel.add(batch(group))
  const shoulder=new T.Vector3(),wrist=new T.Vector3(),direction=new T.Vector3(),up=new T.Vector3(0,1,0)
  return (visible:boolean,reach:number)=>{
    group.visible=visible
    group.position.z=.13*(1-reach)
    for(const {s,arm} of arms){
      arm.visible=visible
      if(!visible)continue
      camera.localToWorld(shoulder.set(s*.36,-.61,-.16))
      group.localToWorld(wrist.set(s*.207,.014,.067))
      arm.position.lerpVectors(shoulder,wrist,.5)
      direction.subVectors(wrist,shoulder)
      arm.scale.y=direction.length()
      arm.quaternion.setFromUnitVectors(up,direction.normalize())
    }
  }
}

export function createBus(camera:T.PerspectiveCamera,simple=false):Stage{
  const scene=new T.Scene()
  scene.background=new T.Color(0x214849)
  const fog=new T.Fog(0x366666,4.8,21)
  scene.fog=fog
  const m=busMaterials()
  const exterior=new T.Group()
  scene.add(exterior)
  const travel=highway(exterior,m,true),figures=roadside(exterior)
  const passengers=cabin(scene,m,simple)
  const seats=passengers.map(({model})=>model.position)
  const bodies=passengers.map(({model},i)=>{
    if(!simple||i<2)return model
    const mesh=bakeSeatedPose(model)
    scene.remove(model)
    scene.add(mesh)
    return mesh
  })
  const {wheel,charm,windshield}=cockpit(scene,m)
  const hands=grips(scene,wheel,camera,simple)
  const haunt=invader(scene,camera,simple)
  const shatter=createFractures(scene,windshield)
  const gate=destination(scene)
  const ambient=new T.HemisphereLight(0x91d1cd,0x373537,.382)
  scene.add(ambient)
  function point(p:XYZ,color:T.ColorRepresentation,power:number,range:number){
    const light=new T.PointLight(color,power,range,1.7)
    light.position.set(...p);scene.add(light)
    return light
  }
  const dash=point([-.427,1.015,-1.535],0xff190b,2.26,2.15)
  const front=point([-.58,1.67,-1.295],0xb8d5cd,2.42,3.1)
  const lamp=point([0,2.004,2.74],0x93d9d7,1.77,3.67)
  point([.079,1.966,5.554],0xe72815,1.87,3.48)
  const glint=point([1.841,1.5,0],0xfa3118,.87,3.5)
  point([0,1.698,.515],0xb3e6db,.66,3.29)
  const fogColor=new T.Color(0x366666),nightColor=new T.Color(0x112329)
  function update(t:number,_dt:number,reduced:boolean,{danger:q,speaker,mouth,steering}:Frame){
    // Integral of acceleration, constant cruise and a three-second braking ramp.
    const start=Math.min(t,2.3),braking=Math.max(0,Math.min(3,q-brakeAt))
    const travelTime=start*start/4.6+Math.max(0,t-2.3)-braking*braking/6
    if(q<endRide)travel(travelTime)
    figures(travelTime*15.5,t,q,reduced)
    const turn=step(q,swerveAt,swerveAt+.26)*(1-step(q,swerveAt+.42,swerveAt+1.55))
    const strike=windshieldImpact(q)
    exterior.position.x=-steering*turn*.64+(reduced?0:.087*strike)
    exterior.rotation.y=-steering*turn*.072+(reduced?0:.026*strike)
    const escaped=step(q,swerveAt+.43,brakeAt+.33)
    fog.color.copy(fogColor).lerp(nightColor,escaped)
    fog.near=4.8+escaped*1.7
    gate(-10.5-15.5*(3-braking)**2/6)
    wheel.rotation.z=(.46*Math.sin(t*1.62)+.29*Math.sin(t*.63))*(1-braking/3)
      -steering*1.42*turn+(reduced?0:.68*strike)
    hands(!!steering&&q>=swerveAt&&q<swerveAt+1.64,step(q,swerveAt,swerveAt+.21))
    charm.rotation.z=reduced?0:.117*Math.sin(t*2.5)-.62*strike
      +.72*Math.sin((q-swerveAt)*6)*step(q,swerveAt,swerveAt+.21)*(1-step(q,swerveAt+.48,swerveAt+1.96))
    charm.rotation.x=reduced?0:.84*strike
    const hush=step(q,hushAt,hushAt+.41)*(1-step(q,breaksAt,breaksAt+.32))
    const emergency=step(q,breaksAt,breaksAt+.31)*(1-escaped)
    const brightness=1-hush*(reduced?.44:.71)
    ambient.intensity=.382*brightness
    front.intensity=(2.42-1.17*emergency)*brightness+(reduced?.36:1.07)*strike
    lamp.intensity=1.77*brightness
    dash.intensity=2.26+emergency*1.1
    m.lamp.color.setScalar(.038+.962*brightness)
    if(q<endRide)glint.position.z=(travelTime*15.5%16)-5
    glint.intensity=reduced?0:.45*(1-hush)
    const crouch=step(q,swipeAt-.27,swipeAt+.12)*(1-step(q,swerveAt+1.24,endRide))
    for(const [i,{model,face,neck,chest,arms}] of passengers.entries()){
      const answering=speaker===i
      const delay=.047*i
      const listen=step(q,shadowAt+.21+delay,shadowAt+.53+delay)*(1-step(q,hushAt-.18,hushAt+.46))
      const flinch=windshieldImpact(q-delay)
      const brace=step(q,breaksAt+.14+delay,breaksAt+.61+delay)*(1-step(q,swerveAt+1.21,endRide))
      const side=Math.sign(model.position.x)
      bodies[i].rotation.z=reduced?0:steering*.18*turn+side*(.16*flinch-.075*crouch)
      if(bodies[i]!==model)continue
      face.animate(reduced?0:t,answering?mouth:0)
      neck.rotation.x=-.15-.29*flinch+.28*brace+.31*crouch
      const panickedLook=i===0&&q>=breaksAt?-.87:.59
      neck.rotation.y=answering?side*panickedLook:.62*listen-side*.45*brace
      chest.rotation.x=-.19-.23*flinch+.23*brace+.38*crouch
      for(const [arm,{shoulder,elbow}] of arms.entries()){
        shoulder.rotation.x=.44-.83*flinch-(arm===i%2?.67:.43)*brace-.33*crouch
        elbow.rotation.x=1.079+.39*brace+.29*crouch
      }
    }
    shatter(q)
    return haunt(q,t,steering,reduced)
  }
  return {scene,update,spawn:[0,1.5,4.71,0,-.115],target:[0,-1.27],plan:cabinPlan,seats}
}
