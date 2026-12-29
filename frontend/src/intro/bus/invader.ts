import * as T from 'three'
import {buildCrawler} from '../../graphics/crawler.ts'
import {step,lerp} from '../../graphics/craft.ts'
import {breach,breaksAt,windows} from '../direction.ts'

const {sin,cos,PI,max}=Math

// Axes of the rig are expressed in glass space. +Z always points into the bus.
export function invader(scene:T.Scene){
  const {root,pose}=buildCrawler(scene,breach)
  const light=new T.PointLight(0xd5fffd,0,2.12,1.94)
  scene.add(light)
  function strike(t:number,at:number){return step(t,at-.21,at)*(1-step(t,at+.04,at+.43))}
  return (t:number)=>{
    root.visible=t>.66&&t<16.38
    light.intensity=0
    if(!root.visible)return
    if(t<7.63){
      const s=t<4.49?1:-1
      const slide=s===1?step(t,2.44,4.26):step(t,4.8,6.98)
      const z=lerp(s===1?.697:3.03,-1.568,slide)
      let y=1.391
      if(s===1)y+=1.6*(1-step(t,.66,1.58))+1.45*step(t,3.93,4.44)
      else y+=1.38*step(t,6.94,7.58)
      const clutch=[.1,.1]
      for(const [time,side] of windows){
        if(side!==s)continue
        const i=Math.round(time*2)%2
        clutch[i]=max(clutch[i],strike(t,time))
      }
      root.position.set(s*1.397,y,z);root.rotation.set(0,-s*PI/2,s*(.7+.31*sin(t*4.3)),'YXZ')
      pose(t,.95,clutch,0,0,.26+.51*clutch[1])
      light.position.set(.86*s,1.471,z+.071)
      light.color.setHex(0xaedde8);light.intensity=.63
      return root.position
    }
    // An inverted silhouette drops from the roof and drags itself upright.
    const climb=step(t,7.62,8.79)
    const twist=step(t,8.91,9.65)
    const lunge=step(t,10.63,11.49),retreat=step(t,14.71,16.36)
    const reach=step(t,breaksAt-.025,breaksAt+.4)*(1-step(t,14.41,15.16))
    const curl=step(t,12.55,13.61)*(1-step(t,13.76,14.69))
    const first=strike(t,8.94),second=strike(t,9.8)
    root.position.set(-.059-.093*sin(t*2.1)-retreat*2.87,1.528+1.15*(1-climb)+.21*retreat,-2.121-.46*(1-climb)-retreat*.66)
    root.rotation.set(0,.071*cos(t*1.98),lerp(PI*.956,.062,twist)+retreat*2.81,'YXZ')
    pose(t,0,[max(first,lunge),max(second,lunge)],reach,curl,max(.14,first,second,.93*reach))
    light.position.set(-.197,1.74,-1.566+.28*reach)
    light.color.setHex(reach>.26?0xffd4b8:0xc7fafe)
    light.intensity=(.58+.38*first+.54*second+.79*reach)*climb*(1-retreat)
    return root.position
  }
}
