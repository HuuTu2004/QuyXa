import * as T from 'three'
import {disposeTree,type SceneRenderer} from '../core/screen.ts'
import {flat,kit,step} from '../graphics/craft.ts'
import {canvasMap} from '../graphics/textures.ts'
import {createBloodDoor} from '../lobby/blooddoor.ts'
import {names} from './crew.ts'
import {badEnding} from './finale.ts'

export function lastNames(player:string,software:boolean){
  const {scene,update}=createBloodDoor(software)
  const camera=new T.PerspectiveCamera(54,1,.034,26)
  const {panel}=kit(scene,true)
  const ink=canvasMap(256,40,(c,w,h)=>{
    c.fillStyle='#ec4529'
    c.beginPath()
    c.moveTo(2,h*.69)
    c.lineTo(w*.26,h*.39)
    c.lineTo(w-3,h*.2)
    c.lineTo(w-1,h*.45)
    c.lineTo(w*.58,h*.64)
    c.lineTo(0,h*.86)
    c.fill()
    c.fillStyle='#75211b'
    c.fillRect(w*.15,h*.62,w*.8,1.8)
  })
  const labels=[...names.slice(0,6),player||'Thu Thủy'].map((name,i)=>{
    const last=i===6
    const x=last?0:(i<3?-1:1)*.784,y=last?2.69:3.81-(i%3)*.337
    const paper=canvasMap(640,128,(c,w,h)=>{
      const glow=c.createLinearGradient(0,0,w,0)
      glow.addColorStop(0,'#14080500');glow.addColorStop(.16,'#190805c8')
      glow.addColorStop(.84,'#190805c8');glow.addColorStop(1,'#14080500')
      c.fillStyle=glow;c.fillRect(0,17,w,h-34)
      c.globalCompositeOperation='destination-in'
      const feather=c.createLinearGradient(0,12,0,h-14)
      feather.addColorStop(0,'#0000');feather.addColorStop(.27,'#000')
      feather.addColorStop(.73,'#000');feather.addColorStop(1,'#0000')
      c.fillStyle=feather;c.fillRect(0,0,w,h)
      c.globalCompositeOperation='source-over'
      c.font='700 '+(last?72:67)+'px Georgia, serif'
      c.textAlign='center'
      c.shadowColor='#a7190d';c.shadowBlur=13
      c.fillStyle=last?'#fff0d5':'#f3bf98'
      c.fillText(name,w/2,87,552)
    })
    const width=last?1.46:1.26
    const label=panel(flat(0xffffff,paper,{transparent:true,depthWrite:false,fog:false}),x,y,.27,width+.09,.27)
    const strike=panel(flat(0xffffff,ink,{transparent:true,depthWrite:false,fog:false}),x,y,.29,width,.093)
    strike.renderOrder=3
    return {label,strike,x,width}
  })
  const dropMap=canvasMap(64,108,(c,w,h)=>{
    c.fillStyle='#b63320'
    c.beginPath();c.moveTo(w*.62,0);c.bezierCurveTo(w*.54,h*.32,w*.68,h*.68,w*.63,h*.85)
    c.bezierCurveTo(w*.59,h,w*.19,h*.99,w*.27,h*.85);c.bezierCurveTo(w*.43,h*.59,w*.48,h*.1,w*.35,0)
    c.closePath();c.fill()
    c.fillStyle='#f9673680';c.fillRect(w*.46,h*.02,w*.065,h*.81)
  })
  const drip=panel(flat(0xffffff,dropMap,{transparent:true,depthWrite:false,fog:false}),.556,2.69,.292,.069,.194)
  drip.renderOrder=4
  return {
    draw(age:number,aspect:number,reduced:boolean,renderer:SceneRenderer){
      const close=step(age,badEnding.door,badEnding.letter+.3)
      const portrait=aspect<.82
      if(camera.aspect!==aspect){
        camera.aspect=aspect;camera.fov=portrait?66:54
        camera.updateProjectionMatrix()
      }
      camera.position.set(0,2.03,(portrait?5.16:3.96)-(reduced?0:.42*close))
      camera.lookAt(.045,2.29,.18)
      update(age,reduced)
      for(const [i,{label,strike,x,width}] of labels.entries()){
        const first=badEnding.names+i*badEnding.interval,last=i===labels.length-1
        const erased=step(age,first,first+(last?.42:.26))
        strike.visible=erased>0
        strike.scale.x=erased
        strike.position.x=x-width*.5*(1-erased)
        strike.material.opacity=last?1:.96-.26*step(age,first+.47,first+1.82)
        label.material.opacity=1-.78*step(age,first+.08,first+(last?1.51:.48))
      }
      const lastStrike=badEnding.names+(labels.length-1)*badEnding.interval
      const running=step(age,lastStrike+.3,lastStrike+1.44)
      drip.visible=running>.01
      drip.scale.y=running
      drip.position.y=2.69-.097*running
      drip.material.opacity=.91-.46*step(age,lastStrike+1.44,lastStrike+3.15)
      renderer.render(scene,camera)
    },
    dispose(){disposeTree(scene)}
  }
}
