import * as T from 'three'
import {deathFrame} from '../core/death.ts'
import {buildCrawler} from '../graphics/crawler.ts'
import {fracture,glassShower} from './glass.ts'
import {flat,kit,rand,step,lerp} from '../graphics/craft.ts'
import {captureAt,escapeSeconds,runAt,windowHits} from './windowTiming.ts'

const {sin,cos,max}=Math
const [first,second,shatter]=windowHits

// Keep the broken perimeter in the frame after the centre has blown in.
function teeth(scene:T.Scene){
  const rng=rand(736), vertices=[]
  for(const side of [-1,1]){
    for(let i=0;i<18;i++){
      const x=-.55+i*1.1/18,y=1.46+side*.42
      vertices.push(x,y,-.992,x+.065,y,-.992,x+.086*rng(),y-side*(.015+.18*rng()**3),-.96-rng()*.074)
    }
    for(let i=0;i<13;i++){
      const x=side*.55,y=1.04+i*.84/13
      vertices.push(x,y,-.992,x,y+.069,-.994,x-side*.128*rng(),y+.076*rng(),-.98-rng()*.053)
    }
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  return kit(scene).mesh(shape,flat(0x9acfdb,null,{side:T.DoubleSide,transparent:true,opacity:.62}),0,0,0)
}

export function windowIntruder(scene:T.Scene){
  const {root,pose}=buildCrawler(scene)
  root.visible=false
  const {panel}=kit(scene)
  const splinters=teeth(scene)
  const cracks=[.155,.846].map((u,i)=>{
    const sheet=panel(flat(0xf1fbff,fracture(768,594,u,i?.36:.445,893+i),
      {transparent:true,depthWrite:false}),0,1.46,-.984+i*.002,1.1,.844)
    sheet.renderOrder=3+i
    return sheet
  })
  const shower=glassShower(scene,{x:0,y:1.56,z:-.95})
  // The two hands strike opposite sides, then the head and shoulders force
  // their way into the room. The attack cannot start on the wake-up clock.
  const hit=(t:number,at:number)=>step(t,at-.167,at)*(1-step(t,at+.073,at+.39))
  return (t:number,camera:T.PerspectiveCamera,reduced:boolean)=>{
    const player=camera.position
    shower(t-shatter)
    splinters.visible=t>=shatter
    for(const [i,glass] of cracks.entries()){
      glass.visible=t>=windowHits[i]&&t<shatter
      if(glass.visible)glass.material.opacity=.76-.26*step(t,windowHits[i],windowHits[i]+.35)
    }
    root.visible=t>=first-.144
    if(!root.visible)return
    const left=hit(t,first),right=hit(t,second),smash=hit(t,shatter)
    const lunge=step(t,first-.144,first+.014)
    const press=step(t,shatter-.1,shatter+.31)
    const cross=step(t,shatter+.45,runAt+1.18)
    const chase=step(t,runAt+.67,runAt+escapeSeconds)
    const grab=step(t-runAt-escapeSeconds,.19,captureAt+.074)
    const sway=reduced?.2:1
    const x=lerp(.055+.029*sin(4*t),player.x,chase)
    const z=lerp(lerp(-1.96,-.923,lunge)+.59*press,.61,cross)
    const height=1.502-.4*(1-lunge)+.27*cross-.42*chase
    root.position.set(x,height+sway*.034*sin(8*t),lerp(z,player.z-.76,chase))
    root.position.x+=grab*.115
    root.position.z+=grab*.27
    root.position.y=lerp(root.position.y,player.y-.06,grab)
    root.rotation.set(-.08*cross+.14*chase,0,sway*(.09*sin(5*t)-.22*left+.27*right))
    root.scale.setScalar(1+.15*press+.15*grab)
    const age=t-runAt-escapeSeconds
    if(age>=captureAt){
      const f=deathFrame(age)
      const target=camera.localToWorld(new T.Vector3(-.124*f.side,.046+.067*f.bite,-.384-.13*f.down+.204*f.bite-.057*f.tear))
      root.position.lerp(target,step(age,captureAt,.69))
      root.rotation.set(camera.rotation.x-.061,.14*f.side,-.17+.28*f.side,'YXZ')
      root.scale.setScalar(1.21-.082*f.down)
      pose(reduced?1:t,0,[1,1],0,.9,f.jaw)
      return
    }
    const reach=max(smash,grab)
    pose(t,.7*cross*(1-grab),[max(left,reach),max(right,reach)],0,.2,
      max(.11+.07*cos(7*t),.86*left,.7*right,.99*smash,press*.68,grab))
  }
}
