import * as T from 'three'
import {buildCrawler} from '../../graphics/crawler.ts'
import {step,lerp} from '../../graphics/craft.ts'
import {breach,breaksAt,latchAt,shadowAt,swerveAt,swipeAt} from '../direction.ts'

const {sin,PI,max}=Math

// Axes of the rig are expressed in glass space. +Z always points into the bus.
export function invader(scene:T.Scene,camera:T.PerspectiveCamera,software=false){
  const {root,pose}=buildCrawler(scene,breach)
  const light=new T.PointLight(0xd5fffd,0,2.12,1.94)
  scene.add(light)
  return (t:number,clock:number,steering:number,reduced:boolean)=>{
    const shadow=t>=shadowAt&&t<shadowAt+.64
    root.visible=shadow||t>=latchAt-.069&&t<swerveAt+1.4
    if(software)light.visible=root.visible
    light.intensity=0
    if(!root.visible)return
    if(shadow){
      const grab=step(t,shadowAt,shadowAt+.32),over=step(t,shadowAt+.22,shadowAt+.64)
      root.position.set(1.61-.23*over,1.6+.22*grab+.74*over,.77-1.53*grab-.58*over)
      root.rotation.set(-.32*over,-PI/2+.51*over,-.95-.43*grab,'YXZ')
      pose(t,.69,[.54,grab],0,0,0)
      return root.position
    }
    // A wrist catches the lower edge. The weight comes through a beat later.
    const plant=step(t,latchAt,latchAt+.084)
    const rise=step(t,latchAt-.069,breaksAt+.13)
    const lunge=step(t,breaksAt-.018,breaksAt+.14)*(1-step(t,breaksAt+.21,breaksAt+.65))
    const retreat=step(t,swerveAt,swerveAt+1.4)
    const reach=step(t,breaksAt-.028,breaksAt+.29)*(1-step(t,swerveAt,swerveAt+.53))
    const grip=step(t,breaksAt+.89,breaksAt+1.09)*(1-step(t,breaksAt+1.16,breaksAt+1.55))
    const swipe=step(t,swipeAt-.15,swipeAt+.055)*(1-step(t,swipeAt+.17,swerveAt))
    const curl=step(t,swipeAt-.62,swipeAt+.06)*(1-retreat)
    const breath=reduced?0:.029*sin(t*3.9)*reach
    root.position.set(.15+.23*(1-rise)-.115*lunge-.19*swipe+.084*grip-steering*retreat*3.26,
      lerp(.57,1.51,rise)+.139*lunge-.077*grip+breath+.23*retreat-1.91*retreat*retreat,
      lerp(-2.39,-2.13,rise)+.71*lunge+.12*grip+.43*swipe+retreat*1.16)
    const gaze=Math.atan2(camera.position.x-root.position.x,max(.6,camera.position.z-root.position.z))
    root.rotation.set(.23*(1-rise)+.26*lunge-.14*swipe,gaze*.66-.16*lunge,
      -.53*(1-rise)+.25*lunge-.17*swipe-steering*retreat*2.81,'YXZ')
    pose(reduced?t*.55:clock,grip*.25,[rise,plant],reach,max(curl,.57*grip),max(.23*reach,lunge,.58*grip,swipe))
    light.position.set(root.position.x-.36,root.position.y+.4,root.position.z+.64)
    light.intensity=(.58+1.16*reach+1.78*lunge+.56*swipe)*rise*(1-retreat)
    return root.position
  }
}
