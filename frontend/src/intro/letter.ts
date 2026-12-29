import {apartment,roomPlan} from './layout.ts'
import type {Stage,Frame} from './stage.ts'
import * as T from 'three'
import {batch, step} from '../graphics/craft.ts'
import {bleedingLetter,hornAt} from './lettering.ts'
import {furnishApartment,plaster} from './apartment.ts'
import { canvasMap,radial,distress,paintedWood,glass } from '../graphics/textures.ts'
import { createFurniture } from '../graphics/furniture.ts'
import {windowIntruder} from './intrusion.ts'
import {runAt,escapeSeconds,windowHits} from './windowTiming.ts'

const { PI,sin }=Math
function envelopeMap(name:string){
  return canvasMap(1024,576,(c,w,h)=>{
    const g=c.createRadialGradient(512,h/2,50,512,h/2,607)
    g.addColorStop(0,'#f1e3bc');g.addColorStop(.67,'#d5c395');g.addColorStop(1,'#83633f')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let j=0;j<370;j++){
      c.fillStyle='#5e39150a'
      c.beginPath();c.arc(Math.random()*w,Math.random()*h,Math.random()**3*90,0,PI*2);c.fill()
    }
    {
      c.shadowColor='#150903';c.shadowBlur=18;c.shadowOffsetY=8
      c.beginPath();c.moveTo(0,0);c.lineTo(512,337);c.lineTo(w,0);c.fillStyle=g;c.fill()
      c.shadowBlur=0;c.shadowOffsetY=0
    }
    c.strokeStyle='#80291f';c.lineWidth=3;c.strokeRect(26,26,w-52,h-52)
    c.strokeRect(32,32,w-64,h-64)
    c.fillStyle='#34231e';c.textAlign='center'
    c.font='italic bold 60px Georgia,serif'
    c.fillText('Gửi '+name,512,155,756)
    distress(c,w,h,39000)
  })
}

function woodGrain(){
  return canvasMap(1024,512,(c,w,h)=>{
    c.fillStyle='#57341e';c.fillRect(0,0,w,h)
    for(let i=0;i<21000;i++){
      c.fillStyle=i%3?'#170f0830':'#f3d1951f'
      c.fillRect(Math.random()*1300-300,Math.random()*h,4+Math.random()**4*440,Math.random()*2)
    }
    for(let i=0;i<h;i+=128){
      c.fillStyle='#1f100a';c.fillRect(0,i,w,5)
      c.fillStyle='#ad866a';c.fillRect(0,i+5,w,1)
    }
    distress(c,w,h,4500)
  })
}

export function createLetter(name:string,camera:T.PerspectiveCamera):Stage{
  const scene=new T.Scene()
  scene.background=new T.Color(0x030608)
  scene.fog=new T.FogExp2(0x0b1c22,.139)
  const room=new T.Group()
  scene.add(camera,room)
  const mat=(color:T.ColorRepresentation,map:T.Texture|null=null,specular=0x181310)=>new T.MeshPhongMaterial({color,map,specular,shininess:18})
  const basic=(color:T.ColorRepresentation,opts:T.MeshBasicMaterialParameters={})=>new T.MeshBasicMaterial({color,...opts})
  function add(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,parent:T.Object3D=room){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o
  }
  const box=(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,parent?:T.Object3D)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,parent)
  const rod=(m:T.Material,x:number,y:number,z:number,r:number,h:number,parent?:T.Object3D)=>add(new T.CylinderGeometry(r,r,h,24),m,x,y,z,parent)
  const iron=mat(0x291912),brass=mat(0x9e7445,null,0xffcc8d),wood=mat(0xc6b296,woodGrain())
  const wall=mat(0xd1c5bb,plaster())
  const furnish=furnishApartment(scene,room,wood,iron,brass)
  const flat=(m:T.Material,x:number,y:number,z:number,w:number,d:number,parent:T.Object3D=room)=>{
    const o=add(new T.PlaneGeometry(w,d),m,x,y,z,parent)
    o.rotation.x=-PI/2;return o
  }
  const shelf=createFurniture()
  for(const [angle,item] of [[PI/2,'shelf'],[PI,'boxes']] as const){
    const {x,z}=apartment[item]
    const o=shelf[item]();o.position.set(x,0,z);o.rotation.y=angle;scene.add(o)
  }
  box(wood,0,-.061,1.43,4.4,.12,5.27)
  box(iron,0,3.16,1.43,4.4,.12,5.27)
  for(const side of [-1,1]){
    box(wall,side*2.2,1.5,1.5,.12,3.2,5.4)
    box(wall,side*1.7,1.5,-1.1,1.08,3.2,.1)
  }
  // Leave an actual opening for the outward-swinging leaf.
  for(const s of [-1,1]){
    box(wall,s*1.47,1.5,4.1,1.46,3.2,.12)
    box(iron,s*.763,1.22,3.95,.08,2.44,.21)
  }
  box(wall,0,2.72,4.1,1.48,.76,.12)
  box(iron,0,2.39,3.95,1.6,.1,.21)
  box(iron,0,-.064,5.21,1.56,.12,2.4)
  const exit=new T.Group();exit.position.set(.665,0,3.83);scene.add(exit)
  box(mat(0xb48b74,paintedWood()),-.665,1.17,0,1.33,2.32,.1,exit)
  box(brass,-1.189,1.1,-.065,.103,.321,.056,exit)
  add(new T.SphereGeometry(.064,16,12),brass,-1.19,1.12,-.143,exit)
  const slit=basic(0xff9d5c)
  box(slit,0,.026,3.782,1.31,.023,.025)
  box(slit,-.673,1.13,3.809,.012,2.26,.04)
  const glimmer=new T.PointLight(0xff742d,0,2.9)
  glimmer.position.set(-.42,1.88,3.044);scene.add(glimmer)
  box(wall,0,.45,-1.1,2.33,.9,.1)
  box(wall,0,2.9,-1.1,2.33,.5,.1)
  box(wood,0,.91,-1,2.59,.085,.24)
  const windowMat=basic(0x7ae1ec,{map:glass()})
  add(new T.PlaneGeometry(6,4.3),windowMat,0,1.6,-2.82)
  for(let i=-2;i<=2;i++)box(iron,i*.58,i?1.8:2.27,-1,.059,i?1.77:.72,.085)
  for(let y of [1.01,1.91,2.63])box(iron,0,y,-1,2.38,.055,.089)
  const rainPos=new Float32Array(450*6)
  for(let i=0;i<rainPos.length;i+=6){
    rainPos[i]=Math.random()*3.6-1.8;rainPos[i+3]=rainPos[i]+.007
    rainPos[i+1]=Math.random()*2.6+.45
    rainPos[i+2]=rainPos[i+5]=-1.06-Math.random()*.56
  }
  const rain=new T.BufferGeometry()
  rain.setAttribute('position',new T.BufferAttribute(rainPos,3))
  scene.add(new T.LineSegments(rain,new T.LineBasicMaterial({color:0x9ddddc,transparent:true,opacity:.34})))
  // Writing desk, blotter and envelope. The red thread crosses the actual paper.
  const {desk}=apartment
  box(wood,desk.x,.823,desk.z,desk.width,.09,desk.depth)
  for(let x of [-1.12,1.12])for(let z of [-.56,.41])box(wood,x,.394,z,.115,.8,.115)
  const leather=mat(0x1f2420)
  box(brass,0,.872,.045,1.22,.007,.737)
  box(leather,0,.878,.045,1.206,.006,.725)
  const darkPaper=mat(0xbca67c)
  for(let j=0;j<4;j++){
    let x=-.831+Math.sin(j*2)*.051,z=-.18+j*.012
    const book=new T.Group();book.position.set(x,.9+.067*j,z);room.add(book);book.rotation.y=.4-.09*j
    box(darkPaper,0,0,0,.308,.058,.39,book)
    for(let a of [-1,1])box(j%2?leather:iron,0,a*.029,0,.325,.012,.407,book)
    box(iron,-.16,0,0,.02,.068,.41,book)
    box(brass,.02,.037,0,.16,.002,.012,book)
  }
  rod(iron,-.557,.941,-.22,.061,.114);rod(brass,-.557,1.015,-.22,.044,.046)
  rod(iron,-.583,1.177,-.22,.008,.33).rotation.z=.24
  const envelope=new T.Group()
  envelope.position.set(0,.895,.133)
  envelope.rotation.y=.158
  scene.add(envelope)
  const scarlet=mat(0x951507,null,0xff8b65)
  box(darkPaper,0,0,0,.53,.011,.30,envelope)
  flat(mat(0xffffff,envelopeMap(name)),0,.006,0,.53,.30,envelope)
  box(scarlet,0,.009,.023,.531,.004,.005,envelope)
  box(scarlet,0,.009,.016,.531,.004,.003,envelope)
  rod(scarlet,0,.014,.021,.058,.014,envelope)
  const seal=mat(0xffc6a9,canvasMap(256,256,c=>{
    c.fillStyle='#960e06';c.fillRect(0,0,256,256)
    c.strokeStyle='#570500';c.lineWidth=11
    c.beginPath();c.arc(128,128,113,0,PI*2);c.stroke()
    c.beginPath();c.moveTo(36,128);c.quadraticCurveTo(128,22,220,128);c.quadraticCurveTo(128,234,36,128);c.stroke()
    c.beginPath();c.arc(128,128,31,0,2*PI);c.stroke()
    c.fillStyle='#430100';c.beginPath();c.arc(128,128,12,0,PI*2);c.fill()
  }))
  add(new T.CircleGeometry(.058,36),seal,0,.0215,.021,envelope).rotation.x=-PI/2
  const glowMap=radial([[0,'#ffffffe0'],[.16,'#ff96478f'],[.44,'#fb6d2533'],[1,'#fb6d2500']])
  const flame=basic(0xffe7a1)
  const candles:{halo:T.Sprite;fire:T.Mesh}[]=[]
  for(const [x,z,h] of [[.59,-.23,.24],[.76,-.11,.109],[.823,-.27,.16]]){
    rod(brass,x,.893,z,.078,.031)
    rod(darkPaper,x,.904+h*.5,z,.043,h)
    rod(iron,x,.918+h,z,.003,.025)
    const fire=add(new T.SphereGeometry(.01,9,7),flame,x,.954+h,z,scene)
    fire.scale.y=3.5
    const halo=new T.Sprite(new T.SpriteMaterial({map:glowMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
    halo.position.copy(fire.position);halo.scale.setScalar(.52);scene.add(halo)
    candles.push({halo,fire})
  }
  const attack=windowIntruder(scene)
  const amber=new T.PointLight(0xff953f,1.45,3.9),cold=new T.PointLight(0x74dbef,4.6,4.4)
  amber.position.set(.53,1.25,-.12)
  cold.position.set(-.23,1.81,-.77)
  scene.add(amber,cold,new T.HemisphereLight(0xc7dfe3,0x55443c,.39))
  const letter=bleedingLetter(camera,name)
  const headlights=new T.PointLight(0xffe3bc,0,6)
  scene.add(headlights)
  batch(room)
  const stage:Stage={scene,spawn:[.53,1.53,2.872,.204,-.17],plan:roomPlan,target:[0,.15],update}
  function update(t:number,dt:number,reduced:boolean,{sit,read,lower,exitTime,intrusion=-1}:Frame){
    const beam=read-hornAt
    const passing=step(beam,-.1,.34)*(1-step(beam,1.52,2.32))
    const flicker=reduced?1:1+.083*sin(19*t)+.04*sin(12*t)
    const dark=step(intrusion,.38,.87)*(1-step(intrusion,.99,1.07))
    const broken=step(intrusion,windowHits[2],windowHits[2]+.18)
    const hit=reduced?0:windowHits.reduce((v,at)=>intrusion<at?v:Math.max(v,Math.exp(-10*(intrusion-at))),0)
    attack(intrusion,camera,reduced)
    furnish(t,sit,Math.max(passing,broken,dark))
    exit.rotation.y=step(exitTime,0,.79)*1.56
    glimmer.intensity=beam>0?1.93+sin(t)*.17+broken*1.41:0
    slit.color.setHex(beam>0?0xffb665:0x190900)
    if(intrusion>=windowHits[0]-.16){
      headlights.position.set(.63,1.74,.32+broken*.92)
      headlights.intensity=(.88+hit*1.72)*(1-dark)
      headlights.color.setHex(0xa7dcea)
    }else{
      headlights.position.set(-1.46+step(beam,0,2.7)*3.26,1.28,-.774)
      headlights.intensity=passing*(reduced?2:10)*(1-dark)
    }
    if(intrusion>=runAt+escapeSeconds){
      headlights.position.copy(camera.position)
      headlights.color.setHex(0xff7547)
      headlights.intensity=1.1
    }
    cold.intensity=((intrusion<0?3.42:1.44)+hit*2.67)*(1-dark*.92)
    windowMat.color.setHex(dark>.58?0x0d242d:hit>.49?0xbdf4ff:passing>.46?0xf6d7b6:0x4fadb6)
    amber.intensity=1.23*flicker*(1-broken)*(1-dark*.88)
    for(const {fire,halo} of candles){
      fire.scale.y=3.4*flicker
      fire.visible=halo.visible=broken<.86
      halo.material.opacity=.67*flicker*(1-broken)
    }
    for(let i=0;i<rainPos.length;i+=6){
      rainPos[i+1]-=dt*(1.9+i%13*.13)
      if(rainPos[i+1]<.54)rainPos[i+1]+=2.46
      rainPos[i+4]=rainPos[i+1]+.076
    }
    rain.attributes.position.needsUpdate=true
    envelope.visible=read<0
    letter(read,lower,reduced)
  }
  return stage
}
