import * as T from 'three'
import {batch,flat,kit,rand,step} from '../graphics/craft.ts'
import {canvasMap,radial} from '../graphics/textures.ts'

// A short recess behind the moving leaves. The hall renderer owns it until
// crossing triggers disposal of the lobby and loads the estate.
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
  return (opening:number,t:number)=>{
    passage.visible=opening>.038
    air.opacity=.29*step(opening,.17,.92)
    for(const [i,layer] of layers.entries())layer.position.x=1.19*Math.sin(t*.41+i*1.83)
  }
}

