import * as T from 'three'
import {canvasMap} from '../graphics/textures.ts'

type GalleryTools = {
  add(m:T.Material, g:T.BufferGeometry, x:number, y:number, z:number, rx?:number, ry?:number, rz?:number):void
  box(m:T.Material, x:number, y:number, z:number, w:number, h:number, d:number, rz?:number, rx?:number):void
  post(m:T.Material, x:number, y:number, z:number, r:number, h:number, rb?:number, rz?:number):void
  ball(m:T.Material, x:number, y:number, z:number, w:number, h?:number, d?:number, rz?:number):void
  ring(m:T.Material, x:number, y:number, z:number, r:number, t:number):void
  frame(m:T.Material, x:number, y:number, z:number, w:number, h:number, t:number, d?:number):void
  plane(m:T.Material, x:number, y:number, z:number, w:number, h:number, rz?:number, rx?:number):void
  glow(color:T.ColorRepresentation, x:number, y:number, z:number, w:number, h:number, opacity:number):void
  streak(color:T.ColorRepresentation, x:number, z:number, w:number, h:number, opacity:number):void
} & Record<'black'|'patina'|'brass'|'iron'|'moon'|'panel'|'seal', T.Material>

// The back of the hall is playable. Keep the path between the staircases and
// the gallery clear. Trim, lamps and window bars join the hall's static batches.
export function gallery({add,box,post,ball,ring,frame,plane,glow,streak,black,patina,brass,iron,moon,panel,seal}:GalleryTools){
  const {PI,sin,cos}=Math
  const silk=canvasMap(128,256,(c,w,h)=>{
    const light=c.createRadialGradient(w/2,h/2,6,w/2,h/2,h*.54)
    light.addColorStop(0,'#fff6bd')
    light.addColorStop(.41,'#ffae50')
    light.addColorStop(1,'#b73312')
    c.fillStyle=light
    c.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=10){
      c.fillStyle='#62190d55'
      c.fillRect(0,y,w,1.7)
    }
  })
  const amber=new T.MeshBasicMaterial({map:silk})
  function lantern(x:number,y:number,z:number){
    post(iron,x,(y+7.17)/2,z,.014,6.8-y)
    post(patina,x,y+.355,z,.063,.13,.18)
    post(amber,x,y,z,.161,.6,.161)
    for(const u of [-1,1]){
      post(black,x,y+.293*u,z,.195,.053)
      post(brass,x,y+.245*u,z,.169,.021)
      post(patina,x,y+.313*u,z,.154,.04)
    }
    for(let i=0;i<6;i++){
      const a=PI*i/3
      post(iron,x+sin(a)*.16,y,z+cos(a)*.16,.012,.54)
    }
    ball(brass,x,y-.39,z,.055,.096,.055)
    post(panel,x,y-.57,z,.016,.24,.051)
    glow(0xff8939,x,y,z+.13,1.55,1.63,.53)
    streak(0xff8939,x,z+.17,.65,2.93,.36)
  }
  for(const s of [-1,1]){
    lantern(3.35*s,3.18,3.14)
    lantern(4.82*s,3.46,9.72)
    // Tall panes on both sides catch the moon behind the starting position.
    for(let j=0;j<3;j++){
      const z=6.35+j*1.95
      add(moon,new T.PlaneGeometry(1.49,3.68),s*6.04,3.67,z,0,-s*PI/2)
      for(const dz of [-.74,-.25,.25,.74])box(black,6*s,3.67,z+dz,.106,3.74,.06)
      for(const y of [1.81,2.28,4.73,5.52])box(black,6*s,y,z,.13,.08,1.56)
      box(patina,s*5.94,1.76,z,.28,.068,1.64)
      box(black,s*5.99,1.67,z,.26,.16,1.61)
      streak(0x68b8cf,4.93*s,z,1.7,2.24,.36)
    }
    glow(0x75c3dd,s*5.8,3.96,8.28,4.42,5,.24)
    for(let j=0;j<4;j++){
      const x=s*(2.33+j*.93)
      box(moon,x,3.92,11.293,.82,3.47,.025)
      frame(black,x,3.92,11.249,.91,3.6,.076)
      box(black,x,3.92,11.226,.036,3.47,.06)
      for(let k=0;k<5;k++)box(black,x,2.56+k*.67,11.211,.84,.033,.04)
    }
    for(const x of [1.77,5.87]){
      box(black,x*s,3.5,11.15,.21,7,.31)
      for(const y of [.2,.42,1.31,2,5.92])box(patina,x*s,y,11.12,.34,.083,.36)
    }
    glow(0x6fc1d8,s*3.68,3.94,10.93,5.44,5.94,.29)
  }
  // Brass face of the stopped clock on the wall opposite the Blood Gate.
  const dial=(m:T.Material,r:number,z:number)=>add(m,new T.CylinderGeometry(r,r,.055,48),0,4.9,z,PI/2)
  dial(black,1.51,11.21)
  dial(moon,1.29,11.17)
  ring(brass,0,4.9,11.124,1.3,.042)
  ring(patina,0,4.9,11.125,1.45,.055)
  for(let i=0;i<60;i++){
    const a=i*PI/30
    box(black,sin(a)*1.1,4.9+cos(a)*1.1,11.114,i%5?.018:.068,i%5?.086:.29,.028,-a)
  }
  box(black,.042,5.42,11.08,.043,1.19,.046,-.08)
  box(black,-.15,5.21,11.08,.079,.784,.049,.45)
  ball(brass,0,4.9,11.015,.113)
  for(const s of [-1,1])plane(seal,s*1.65,1.41,11.00,.19,.59,s*.21)
}
