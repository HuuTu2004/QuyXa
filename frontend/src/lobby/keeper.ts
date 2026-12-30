import * as T from 'three'
import {kit,flat,step} from '../graphics/craft.ts'
import {radial} from '../graphics/textures.ts'
import {actor,sit} from '../graphics/cast.ts'
import {keeperX,keeperZ,lobbyY} from './arrivals.ts'

const {sin,PI,atan2,hypot}=Math
export function keeper(scene:T.Scene,simple=false){
  const {group,floor,put}=kit(scene)
  const root=group(keeperX,lobbyY+.018,keeperZ)
  const man=actor(10,true,simple)
  sit(man,.542)
  root.add(man.model)
  const shade=flat(0x050208,radial([[0,'#fffe'],[.43,'#fffb'],[1,'#fff0']]),{transparent:true,depthWrite:false})
  floor(shade,0,.009,.035,1.13,1.16,root)
  const fill=put(new T.PointLight(0xffc992,1.1,3.68),-.92,1.49,.82,root)
  const rim=put(new T.PointLight(0x8ad9ff,2.64,3.05),.68,1.89,-.65,root)
  return (time:number,eye:T.Vector3,voice:number,jaw:number,dim:number)=>{
    root.visible=eye.z>19&&hypot(root.position.x-eye.x,keeperZ-eye.z)>.48
    if(!root.visible)return
    const angle=T.MathUtils.clamp(atan2(eye.x-root.position.x,eye.z-keeperZ),-.7,.7)
    const point=step(voice,19.52,20.84)*(1-step(voice,24.42,26.01))
    const alert=step(voice,13.48,14.87),lean=step(voice,44,46)*(1-step(voice,53,55))
    man.model.rotation.y=PI+angle*.62
    man.chest.rotation.x=-.127+.094*alert-.129*lean+.012*sin(time*1.63)
    man.neck.rotation.y=.34*angle+.024*sin(time*1.12)+.61*point
    man.neck.rotation.x=.026*sin(time*1.11)-.19+.34*point+.279*alert+.118*lean-jaw*.024
    man.neck.rotation.z=.035+.108*step(voice,43,45.26)
    man.face.animate(time,jaw)
    for(const {shoulder,elbow,hand,s} of man.arms){
      const raised=s===-1?point:0
      shoulder.rotation.z=s*(.079+1.91*raised)
      shoulder.rotation.x=.412-raised*.61
      elbow.rotation.x=1.077+.023*sin(time*1.13)-raised*.59
      elbow.rotation.z=-.48*s*(1-raised)-.44*raised
      hand.rotation.z=s*(.12-.24*raised)
    }
    fill.intensity=.65*dim;rim.intensity=1.67*dim
  }
}
