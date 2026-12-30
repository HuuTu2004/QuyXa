import type {Scene} from 'three'
import {flat,kit} from './craft.ts'
import {radial} from './textures.ts'
import {actor} from './cast.ts'

// The same six guests appear on the approach and inside the mansion.
export function createParty(scene:Scene,y:number,simple=false) {
  const {group,floor}=kit(scene)
  const ground=flat(0x090303,radial([[0,'#fffe'],[.37,'#fffa'],[1,'#fff0']]),{transparent:true,depthWrite:false})
  return [0,1,2,3,4,5].map(style=>{
    const rig=actor(style,false,simple),body=group(0,y,0)
    body.add(rig.model)
    const shadow=floor(ground,0,.011,0,1.11,.83,body)
    return {rig,body,shadow}
  })
}
