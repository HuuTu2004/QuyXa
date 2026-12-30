import * as T from 'three'
import {buildCrawler} from '../../graphics/crawler.ts'
import {step,lerp} from '../../graphics/craft.ts'
import {breach,breaksAt,shadowAt,swerveAt,swipeAt} from '../direction.ts'

const {sin,cos,PI,max}=Math

// Axes of the rig are expressed in glass space. +Z always points into the bus.
export function invader(scene:T.Scene,software=false){
  const {root,pose}=buildCrawler(scene,breach)
  const light=new T.PointLight(0xd5fffd,0,2.12,1.94)
  scene.add(light)
  return (t:number,clock:number,steering:number)=>{
    const shadow=t>=shadowAt&&t<shadowAt+.64
    root.visible=shadow||t>=breaksAt-.088&&t<swerveAt+1.4
    if(software)light.visible=root.visible
    light.intensity=0
    if(!root.visible)return
    if(shadow){
      const pass=step(t,shadowAt,shadowAt+.64)
      const z=lerp(.61,-1.16,pass)
      root.position.set(1.61,1.74+.73*pass,z)
      root.rotation.set(0,-PI/2,-1.12,'YXZ')
      pose(t,.62,[.44,.64],0,0,0)
      return root.position
    }
    // It comes up from below the windshield after the sound on the roof dies.
    const rise=step(t,breaksAt-.088,breaksAt+.18)
    const retreat=step(t,swerveAt,swerveAt+1.4)
    const reach=step(t,breaksAt-.018,breaksAt+.49)*(1-step(t,swerveAt,swerveAt+.53))
    const swipe=step(t,swipeAt-.21,swipeAt+.04)*(1-step(t,swipeAt+.18,swerveAt))
    const curl=step(t,swipeAt-.62,swipeAt+.06)*(1-retreat)
    root.position.set(.14-.09*sin(clock*2.1)-steering*retreat*3.26,lerp(.55,1.52,rise)+.23*retreat-1.91*retreat*retreat,-2.144+.28*swipe+retreat*1.16)
    root.rotation.set(0,.071*cos(clock*1.98),-.39*(1-rise)-steering*retreat*2.81,'YXZ')
    pose(clock,0,[rise,reach],reach,curl,max(.19,.78*reach,swipe))
    light.position.set(.06,1.74,-1.566+.28*reach)
    light.color.setHex(0xe5f2e8)
    light.intensity=(.62+1.29*reach+.37*swipe)*rise*(1-retreat)
    return root.position
  }
}
