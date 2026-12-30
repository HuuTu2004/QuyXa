import {cabinPlan} from '../layout.ts'
import * as T from 'three'
import type {Stage,Frame} from '../stage.ts'
import type {XYZ} from './geometry.ts'
import {step} from '../../graphics/craft.ts'
import {invader} from './invader.ts'
import {createFractures} from '../glass.ts'
import {brakeAt,breaksAt,endRide,hushAt,swerveAt} from '../direction.ts'
import {busMaterials} from './materials.ts'
import {highway, destination} from './road.ts'
import {cabin} from './cabin.ts'
import {cockpit} from './cockpit.ts'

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
  mesh.matrix.copy(model.matrix)
  mesh.matrixAutoUpdate=false
  mesh.add(...model.children.slice())
  model.skeleton.dispose()
  return mesh
}

export function createBus(simple=false):Stage{
  const scene=new T.Scene()
  scene.background=new T.Color(0x214849)
  const fog=new T.Fog(0x366666,4.8,21)
  scene.fog=fog
  const m=busMaterials()
  const travel=highway(scene,m,true)
  const passengers=cabin(scene,m,simple)
  // These passengers hold the same seated pose for the entire prologue ride.
  if(simple)for(const {model} of passengers){
    const mesh=bakeSeatedPose(model)
    scene.remove(model)
    scene.add(mesh)
  }
  const {wheel,charm,windshield}=cockpit(scene,m)
  const haunt=invader(scene,simple)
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
  function update(t:number,_dt:number,reduced:boolean,{danger:q}:Frame){
    // Integral of acceleration, constant cruise and a three-second braking ramp.
    const start=Math.min(t,2.3),braking=Math.max(0,Math.min(3,q-brakeAt))
    const travelTime=start*start/4.6+Math.max(0,t-2.3)-braking*braking/6
    if(q<endRide)travel(travelTime)
    const escaped=step(q,swerveAt+.43,brakeAt+.33)
    fog.color.copy(fogColor).lerp(nightColor,escaped)
    fog.near=4.8+escaped*1.7
    gate(-10.5-15.5*(3-braking)**2/6)
    wheel.rotation.z=(.46*Math.sin(t*1.62)+.29*Math.sin(t*.63))*(1-braking/3)
      +1.54*step(q,swerveAt-.13,swerveAt+.22)*(1-step(q,swerveAt+.31,swerveAt+1.41))
    charm.rotation.z=reduced?0:.117*Math.sin(t*2.5)+.72*Math.sin((q-swerveAt)*6)*step(q,swerveAt,swerveAt+.21)*(1-step(q,swerveAt+.48,swerveAt+1.96))
    const hush=step(q,hushAt,hushAt+.41)*(1-step(q,breaksAt,breaksAt+.32))
    const emergency=step(q,breaksAt,breaksAt+.31)*(1-escaped)
    const brightness=1-hush*(reduced?.44:.71)
    ambient.intensity=.382*brightness
    front.intensity=(2.42-1.17*emergency)*brightness
    lamp.intensity=1.77*brightness
    dash.intensity=2.26+emergency*1.1
    m.lamp.color.setScalar(.038+.962*brightness)
    if(q<endRide)glint.position.z=(travelTime*15.5%16)-5
    glint.intensity=reduced?0:.45*(1-hush)
    shatter(q)
    return haunt(q)
  }
  return {scene,update,spawn:[0,1.5,4.71,0,-.115],target:[0,-1.27],plan:cabinPlan}
}
