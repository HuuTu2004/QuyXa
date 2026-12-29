import * as T from 'three'
import {step,rand,lerp} from '../graphics/craft.ts'
import {elevation,move,type Pose,type Access} from './layout.ts'
import type {Body} from './physics.ts'
import type {Story} from './story.ts'

const {sin,cos,atan2}=Math
// Prefer the line of sight the player already has, unless it ends in a wall,
// shutter or closed door. Probe with the same swept motion used for walking.
function openAngle(p:Pose,access:Access,solids:Body[]){
  let best=-Infinity,answer=p.yaw
  for(let i=-8;i<8;i++){
    const delta=i*Math.PI/8,a=p.yaw+delta
    const q={...p}
    move(q,-sin(a)*1.82,-cos(a)*1.82,access,solids)
    const score=(p.x-q.x)*sin(a)+(p.z-q.z)*cos(a)-.18*Math.abs(delta)
    if(score>best){best=score;answer=a}
  }
  return answer
}

function stain(canvas:HTMLCanvasElement){
  const c=canvas.getContext('2d')!,r=rand(872)
  const w=canvas.width=1440,h=canvas.height=900
  const fog=c.createRadialGradient(w/2,h/2,178,w/2,h/2,798)
  fog.addColorStop(0,'#37000100');fog.addColorStop(.48,'#71040542')
  fog.addColorStop(.75,'#5b0101a1');fog.addColorStop(1,'#250001fb')
  c.fillStyle=fog;c.fillRect(0,0,w,h)
  for(let j=0;j<9;j++){
    const x=j%2?w*r()*.18:w*(1-r()*.16),y=h*r()
    for(let i=0;i<86;i++){
      const a=r()*6.28,d=367*r()**1.56,f=1-d/408
      const u=x+sin(a)*d,v=y+cos(a)*d
      const radius=.62+22*r()**5*f
      c.beginPath();c.fillStyle=i%2?'#61030592':'#350203bc'
      c.ellipse(u,v,radius,radius*(1+r()*.86),-a,0,6.29);c.fill()
      if(radius>9){
        c.beginPath();c.moveTo(u,v);c.lineTo(u-2,v+radius*(r()*9+2))
        c.lineWidth=radius*.36;c.strokeStyle='#5200019c';c.lineCap='round';c.stroke()
      }
    }
  }
}

export function collapse(root:HTMLElement,camera:T.PerspectiveCamera,solids:Body[]){
  const lids=document.createElement('div'),injury=document.createElement('canvas')
  lids.className='dying-eyes';injury.className='injury'
  injury.hidden=lids.hidden=true
  root.prepend(injury,lids)
  let angle:number|undefined,drag=0,drawn=false
  return {
    frame(s:Story,reduced:boolean){
      const {p,death:f,deadTime:t}=s
      const waking=s.cycle>0&&s.act==='welcome'&&s.age<2.18
      if(!f&&!waking&&angle===undefined&&lids.hidden&&!s.branch.lids)return
      injury.hidden=!f
      if(f){
        if(!drawn){stain(injury);drawn=true}
        if(angle===undefined){angle=openAngle(p,s.access,solids);drag=0}
        const force=reduced?0:1
        const drift=.39*f.down-.116*f.jerk
        move(p,sin(angle)*(drift-drag),cos(angle)*(drift-drag),s.access,solids)
        drag=drift
        const yaw=p.yaw+atan2(sin(angle-p.yaw),cos(angle-p.yaw))*f.reach
        const slump=lerp(p.pitch,-.113,f.reach)+.67*f.down-.16*f.weak
        const kick=f.bite*.08+f.rebound*.14+.036*f.tear*sin(t*46)
        const eye=elevation(p)+1.603+.076*f.grip*(1-f.down)-1.377*f.floor
        camera.position.set(p.x,eye+force*(kick-.092*f.jerk*(1-f.down)),p.z)
        camera.rotation.set(slump+force*(kick-.194*f.jerk*(1-f.down)),
          yaw+force*.097*f.side,force*(-.44*f.down+.117*f.side+.19*f.rebound-.13*f.weak),'YXZ')
        injury.style.opacity=String(Math.min(1,.19*f.grip+.71*f.wound+.29*f.tear*force))
      }else{
        angle=undefined
        if(waking&&!reduced){
          const lift=1-step(s.age,.25,1.86)
          camera.position.y-=.51*lift
          camera.rotation.x-=.53*lift
          camera.rotation.z+=.09*lift
        }
      }
      const blink=waking&&!reduced?.46*(step(s.age,.88,1.16)-step(s.age,1.16,1.6)):0
      const closed=f?(reduced?f.weak:f.lids):waking?1-step(s.age,.25,1.62)+blink:reduced?0:s.branch.lids
      lids.hidden=closed<.018
      lids.style.setProperty('--lid',String(Math.min(1,closed)))
      lids.style.backdropFilter=reduced?'none':'blur('+Math.round(closed*6)+'px)'
    },
    dispose(){injury.remove();lids.remove()}
  }
}

