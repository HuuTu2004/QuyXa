import * as T from 'three'
import {batch,flat,kit,rand,step} from '../graphics/craft.ts'
import {canvasMap,radial} from '../graphics/textures.ts'

// The playable passage continues past the hall's shared collision bounds.
export function threshold(scene:T.Scene){
  const r=rand(32074)
  const {group,box,panel,floor,rod}=kit(scene)
  const passage=group(0,0,-.41),trim=group(0,0,0,passage)
  const stone=flat(0x160f10),dark=flat(0x060509),ember=flat(0x72201b)
  const haze=radial([[0,'#ffd5a7df'],[.14,'#da391962'],[.62,'#9a190b1e'],[1,'#70020800']])
  const flare=flat(0xff682d,haze,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const line=flat(0x963b2e)
  box(dark,0,-.059,-6.6,5,.108,14,0,trim)
  for(let i=0;i<16;i++){
    const z=-.37-i*.79
    for(let x=-1;x<=1;x++)box(i%3?stone:dark,x,.001,z,.981,.018,.772,0,trim)
    if(i%3!==1)continue
    for(const s of [-1,1]){
      box(dark,s*1.76,2.3,z,.48,4.6,.46,0,trim)
      box(ember,s*1.497,2.21,z,.021,4.42,.04,0,trim)
      for(const y of [.12,.53,3.46,4.08]){
        box(stone,s*1.723,y,z,.594,.093,.551,0,trim)
        box(line,s*1.423,y,z,.017,.021,.477,0,trim)
      }
      rod(stone,[s*1.53,3.34,z],[s*.68,4.06,z],.066,.066,trim)
      box(ember,s*1.453,1.57,z,.19,.32,.14,0,trim)
      for(const y of [1.39,1.763])box(stone,s*1.453,y,z,.24,.086,.263,0,trim)
      panel(flare,s*1.269,1.525,z+.11,1.23,1.47,trim)
    }
    box(stone,0,4.15,z,3.41,.18,.339,0,trim)
  }
  batch(trim)
  const vapour=canvasMap(512,128,(c,w,h)=>{
    for(let i=0;i<720;i++){
      const x=w*r(),y=h*(.23+r()*.54),q=10+r()*30
      const g=c.createRadialGradient(x,y,0,x,y,q)
      g.addColorStop(0,'#c3e6f011');g.addColorStop(1,'#bbd4eb00')
      c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)
    }
  })
  const air=flat(0x83989a,vapour,{transparent:true,depthWrite:false,opacity:.37,blending:T.AdditiveBlending})
  const layers=[0,1,2].map(i=>panel(air,0,.25+i*.22,-1.3-i*2,7.51,1.53+i*.37,passage))
  floor(flare,0,.024,-1.73,3.26,5.89,passage)
  const glimpse=canvasMap(192,320,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#acb9ba')
    sky.addColorStop(.66,'#a8b6ab')
    sky.addColorStop(1,'#728376')
    c.fillStyle=sky
    c.fillRect(0,0,w,h)
    for(const [x,side] of [[11,-1],[169,1]]){
      c.strokeStyle='#5d736c74'
      c.lineCap='round'
      c.lineWidth=8
      c.beginPath();c.moveTo(x,h);c.quadraticCurveTo(x+side*18,192,x-side*4,79);c.stroke()
      for(let i=0;i<8;i++){
        const y=96+i*17,tip=x-side*(5+r()*60)
        c.lineWidth=1.7+r()*2.4
        c.beginPath();c.moveTo(x+side*4,y+34);c.quadraticCurveTo(x-side*15,y+4,tip,y-12-r()*19);c.stroke()
      }
    }
    const fog=c.createLinearGradient(0,158,0,h)
    fog.addColorStop(0,'#d9e3d100');fog.addColorStop(.6,'#d9e3d197');fog.addColorStop(1,'#b7c7b545')
    c.fillStyle=fog;c.fillRect(0,158,w,h-158)
  })
  const daylight=flat(0xffffff,glimpse,{fog:false})
  const exitGlow=flat(0xd7e5c3,radial([[0,'#ffffffd9'],[.53,'#ffffff73'],[1,'#ffffff00']]),
    {transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})
  const exit=group(0,0,-8.24,passage)
  box(dark,0,1.88,-.044,3.27,3.74,.25,0,exit)
  panel(daylight,0,1.53,.086,1.76,3.06,exit)
  panel(exitGlow,0,1.43,.16,3.12,3.47,exit)
  floor(exitGlow,0,.016,1.62,2.66,4.32,exit)
  for(const side of [-1,1]){
    box(stone,side*.94,1.55,.17,.173,3.1,.26,0,exit)
    box(dark,side*.876,1.57,.3,.032,3.13,.04,0,exit)
  }
  box(stone,0,3.13,.16,2.01,.18,.29,0,exit)
  batch(exit)
  return (opening:number,t:number)=>{
    passage.visible=opening>.038
    air.opacity=.29*step(opening,.17,.92)
    exitGlow.opacity=.38*step(opening,.51,.99)
    for(const [i,layer] of layers.entries())layer.position.x=1.19*Math.sin(t*.41+i*1.83)
  }
}

