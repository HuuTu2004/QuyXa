import * as T from 'three'
import {rand as seeded} from '../../graphics/craft.ts'

export type BusMaterials=ReturnType<typeof busMaterials>
const {PI}=Math
export const basic=(map:T.Texture|null,opts?:T.MeshBasicMaterialParameters)=>new T.MeshBasicMaterial({map,vertexColors:true,...opts})
const matte=(map:T.Texture|null,roughness=.9,metalness=.05)=>new T.MeshStandardMaterial({map,roughness,metalness,vertexColors:true})
export const metalTint=0xa2a49b, leatherTint=0x255050, dark=0x1a1e1d

export function paint(w:number,h:number,draw:(ctx:CanvasRenderingContext2D,width:number,height:number,rng:()=>number)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d')!,w,h,seeded(487))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
export function grain(c:CanvasRenderingContext2D,w:number,h:number,r:()=>number,n=16000){
  for(let i=0;i<n;i++){
    c.fillStyle=r()<.6?'#0000004b':'#ffffff24'
    c.fillRect(r()*w,r()*h,r()*2,r()*2)
  }
}
export function worn(kind:'metal'|'fabric'|'leather'|'rubber') {
  return paint(384,384,(c,w,h,r)=>{
    c.fillStyle='#e0e0dd';c.fillRect(0,0,w,h)
    for(let i=0;i<450;i++){
      const x=r()*w,y=r()*h,s=3+r()**4*43
      const g=c.createRadialGradient(x,y,1,x,y,s)
      g.addColorStop(0,i%2?'#18100f77':'#33363266')
      g.addColorStop(1,'#25150900')
      c.fillStyle=g;c.fillRect(x-s,y-s,2*s,2*s)
      if(kind==='metal'&&i%3===0){
        for(let j=0;j<30;j++){
          c.fillStyle=j%2?'#7a3f2390':'#422006aa'
          c.fillRect(x+(r()-.5)*s,y+(r()-.5)*s,1+r()*4,1+r()**3*9)
        }
        c.fillStyle='#63351655'
        c.fillRect(x,y,r()*4,r()*88)
      }
      if(i%4===0){
        c.strokeStyle='#ffffff7e';c.lineWidth=.3+r()
        c.beginPath();c.moveTo(x,y);c.lineTo(x+r()*24-12,y+r()*34-17);c.stroke()
      }
    }
    if(kind==='leather'){
      for(let j=0;j<4;j++){
        for(let x=9;x<377;x+=6){
          c.fillStyle='#100a08';c.fillRect(x,9,5,2)
          c.fillStyle='#e5c285';c.fillRect(x,9,4,1)
        }
        c.translate(w,0); c.rotate(PI/2)
      }
    }
    if(kind==='rubber'){
      for(let x=0;x<w;x+=12){
        c.fillStyle='#0000009f';c.fillRect(x,0,5,h)
        c.fillStyle='#ffffff99';c.fillRect(x+5,0,1.5,h)
      }
    }
    grain(c,w,h,r,35000)
    for(let j=0;j<4;j++){
      const g=c.createLinearGradient(0,0,0,33)
      g.addColorStop(0,'#0a0604ca');g.addColorStop(1,'#0a060400')
      c.fillStyle=g;c.fillRect(0,0,w,34)
      c.translate(w,0);c.rotate(PI/2)
    }
  })
}
export function windowMap(front:boolean){
  return paint(1024,512,(c,w,h,r)=>{
    for (let n=0;n<2;n++){
      const g=c.createLinearGradient(0,0,0,88)
      g.addColorStop(0,'#0a0e0fe1');g.addColorStop(1,'#17231f00')
      c.fillStyle=g;c.fillRect(0,0,w,88)
      for(let i=0;i<1250;i++){
        const x=r()*w,y=r()*h*.09
        const h0=r()**4*(front?77:137)
        c.fillStyle=i%3?'#0e1c1b66':'#9bbbb42e'
        c.fillRect(x,y,r()*3,h0)
      }
      c.translate(w,h);c.rotate(PI)
    }
    for(let i=0;i<4200;i++){
      const x=r()*w,y=r()*h,radius=r()**3*2.2
      c.fillStyle='#06151183'
      c.beginPath();c.arc(x,y,radius,0,2*PI);c.fill()
      c.fillStyle='#c1ffea50'
      c.fillRect(x,y,radius,.9)
      if(i%12===0)c.fillRect(x,y,.6,r()**3*64)
    }
    if(!front) return
    function crack(x:number,y:number,a:number,n:number){
      for(let i=0;i<n;i++){
        const length=6+r()*12,dx=Math.cos(a)*length,dy=Math.sin(a)*length
        c.strokeStyle='#a2e5dbaf';c.lineWidth=.65+r()*.8
        c.beginPath();c.moveTo(x,y);c.lineTo(x+=dx,y+=dy);c.stroke()
        c.strokeStyle='#051412d1';c.lineWidth=.6
        c.beginPath();c.moveTo(x-dx,y-dy+2);c.lineTo(x,y+2);c.stroke()
        if(i%9===3&&n>9)crack(x,y,a+(r()>.5?1:-1),6)
        a+=(r()-.5)*.26
      }
    }
    crack(48,498,-1.02,35);crack(171,295,-2.38,20)
    crack(1020,54,1.84,32);crack(980,187,2.88,10)
  })
}
export function dashboard(){
  return paint(1024,212,(c,w,h,r)=>{
    c.fillStyle='#0c0c0c';c.fillRect(0,0,w,h)
    c.shadowColor='#fc1e06';c.shadowBlur=9
    for(const [x,radius] of [[87,62],[232,77],[429,97],[623,77],[757,56]]){
      const y=106
      for(const [scale,col] of [[1,'#742421'],[.96,'#0f0c0d'],[.89,'#471813'],[.87,'#181110']] as const){
        c.fillStyle=col;c.beginPath();c.arc(x,y,radius*scale,0,PI*2);c.fill()
      }
      c.save();c.translate(x,y);c.scale(radius/95,radius/95)
      for(let i=0;i<=40;i++){
        const a=-2.31+i*.116
        c.save();c.rotate(a);c.fillStyle='#fd6952'
        c.fillRect(-1,-80,i%4?2:4,i%4?5:11)
        c.restore()
        if(i%4===0){
          c.fillStyle='#ef6c58';c.font='bold 12px sans-serif';c.textAlign='center'
          c.fillText(String(i*4),Math.sin(a)*57,-Math.cos(a)*57+4)
        }
      }
      c.fillStyle='#f53720';c.rotate(r()*3-1.6)
      c.fillRect(-2,-71,4,86); c.fillRect(-6,-6,12,12);c.restore()
    }
    for(let i=0;i<3;i++)for(let j=0;j<3;j++) {
      c.fillStyle=i===j?'#ff3a20':'#68271d';c.fillRect(845+i*50,42+j*45,30,20)
    }
    grain(c,w,h,r,8000)
  })
}

export function busMaterials(){
  const m={
    metal:matte(worn('metal'),.51,.29),leather:matte(worn('leather'),.47),
    cloth:matte(worn('fabric')),rubber:matte(worn('rubber'),.7),
    unlit:basic(null),lamp:basic(null),side:basic(windowMap(false),{transparent:true,depthWrite:false}),
    glow:paint(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64)
      for(const [k,col] of [[0,'#fff'],[.16,'#ffffffab'],[.5,'#ffffff36'],[1,'#ffffff00']] as const)g.addColorStop(k,col)
      c.fillStyle=g;c.fillRect(0,0,128,128)
    })
  }
  m.cloth.side=T.DoubleSide
  return m
}
