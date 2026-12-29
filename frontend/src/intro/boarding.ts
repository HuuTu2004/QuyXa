import {streetPlan} from './layout.ts'
import type {Stage} from './stage.ts'
import * as T from 'three'
import {canvasMap,distress,radial,reflection,glass} from '../graphics/textures.ts'
import {kit,lit,flat,rand,step,rainfall,batch} from '../graphics/craft.ts'

const {PI,sin,cos}=Math
function livery(){
  const r=rand()
  return canvasMap(1024,256,(c,w,h)=>{
    c.fillStyle='#a5a596';c.fillRect(0,0,w,h)
    c.fillStyle='#4d1a0c';c.fillRect(0,62,w,50)
    c.fillStyle='#b38c6b';c.fillRect(0,70,w,3);c.fillRect(0,97,w,3)
    c.fillStyle='#163635';c.fillRect(0,116,w,140)
    for(let i=0;i<13;i++){
      const x=i*83
      c.fillStyle='#03080885';c.fillRect(x,115,2,150)
      c.fillStyle='#efe1b470';c.fillRect(x+2,115,1,153)
      for(let j=0;j<8;j++)c.fillRect(x+7,125+j*14,2,2)
    }
    for(let i=0;i<990;i++){
      const x=r()*w,y=r()**3*h,l=r()**2*70
      c.fillStyle=i%3?'#30100448':'#8d3e1066';c.fillRect(x,y,1+r()*3,l)
      for(let j=0;j<10;j++)c.fillRect(x+7*r()-3,y+r()*l,r()*3,r()*4)
    }
    distress(c,w,h,21200)
  })
}

export function createBoarding():Stage{
  const scene=new T.Scene()
  scene.background=new T.Color(0x0b1e24)
  scene.fog=new T.FogExp2(0x153036,.089)
  const scenery=new T.Group()
  scene.add(scenery)
  const {group,box,rod,ball,panel,floor,pipe}=kit(scenery)
  const ink=lit(0x151817),tire=lit(0x101212),steel=lit(0x545e56,null,{specular:0x77776c,shininess:28})
  const pale=lit(0xb5ae8c),paint=lit(0xd3ccbb,livery()),red=flat(0xff2910)
  const gold=lit(0xad7c2e),black=flat(0x060909)
  const moonlight=flat(0xc7f8ff),glazing=flat(0x41726e,glass())
  const halo=radial([[0,'#fffff0df'],[.13,'#fff6'],[.6,'#ffffff10'],[1,'#fff0']])
  const road=canvasMap(512,512,(c,w,h)=>{
    c.fillStyle='#4e4e48';c.fillRect(0,0,w,h)
    distress(c,w,h,65000)
  })
  road.wrapS=road.wrapT=T.RepeatWrapping;road.repeat.set(9,9)
  const wet=lit(0x8b9b96,road,{specular:0x879a94,shininess:15,bumpMap:road,bumpScale:.017})
  floor(wet,0,0,0,56,56)
  const ripple=reflection()
  const light=(x:number,y:number,z:number,color:T.ColorRepresentation,power:number,range:number)=>{
    const l=new T.PointLight(color,power,range,1.8);l.position.set(x,y,z);scene.add(l);return l
  }
  function glare(x:number,y:number,z:number,col:T.ColorRepresentation,w:number,h:number,opacity:number){
    const m=new T.SpriteMaterial({color:col,map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity})
    const o=new T.Sprite(m);o.position.set(x,y,z);o.scale.set(w,h,1);scene.add(o)
    return o
  }
  function reflect(x:number,z:number,w:number,d:number,color:T.ColorRepresentation,opacity:number){
    const m=flat(color,ripple,{transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending})
    floor(m,x,.007,z,w,d)
  }
  scene.add(new T.HemisphereLight(0xbcd9e8,0x4e4139,.6))
  light(-4.2,3.82,3.2,0x78c9da,14,8)
  const rng=rand(310)
  for(let i=-6;i<=6;i++){
    let x=i*4.6
    box(ink,x,0,5.98,4.59,.13,.182)
    box(ink,x,.018,7.76,4.59,.082,3.37)
    box(pale,x,.011,2.43,1.32,.008,.085)
    for(let s of [-1,1]){
      const z=s*10.42
      box(ink,x,4.7,z,4.59,9.4,1.66)
      for(let j=0;j<4;j++)for(let k=-1;k<=1;k++){
        box(rng()<.17?glazing:black,x+k*1.35,1+j*2.2,z-s*.85,.94,1.32,.12)
      }
    }
    if(i%2===0)continue
    rod(ink,[x,.14,6.04],[x,6.9,6.04],.137,.072)
    pipe(ink,[[x,4.751,6],[x,5.503,5.63],[x,5.6,4.35]],.04)
    box(ink,x,5.568,4.366,.417,.145,.796)
    box(moonlight,x,5.49,4.366,.368,.025,.745)
    glare(x,5.371,4.368,0xb0fffe,3.2,2,.45)
    for(let j=0;j<4;j++)pipe(ink,[[x,6.22+.19*j,6],[x+5,5+j*.18,6],[x+9.2,6.22+.19*j,6]],.018)
  }
  for(let i=0;i<13;i++)glare(rng()*29-13,.53+rng(),-4+rng()*6,0x6b9299,7,1.32,.17)
  // Rear folding entrance at the curb. The last row lines up with the aisle spawn.
  box(ink,-3.36,.783,-1.392,9.04,.361,2.56,.1)
  box(steel,-3.36,3.394,-1.346,9.22,.37,2.69,.18)
  box(ink,-3.36,2.12,-2.635,8.995,2.56,.105)
  box(steel,-7.85,1.96,-1.327,.23,2.732,2.55,.099)
  box(steel,1.078,1.856,-1.315,.239,2.938,2.652,.09)
  box(paint,-4.273,1.02,-.052,7.29,1.33,.133,.042)
  box(paint,.896,1.015,-.041,.538,1.337,.158,.042)
  for(const y of [.449,1.61,1.67,3.06,3.224])box(steel,-4.287,y,.052,7.31,.049,.069,.021)
  for(let i=0;i<6;i++){
    const x=-7.251+1.188*i
    box(ink,x,2.352,-.088,1.203,1.423,.142,.08)
    box(steel,x,2.352,-.019,1.15,1.291,.021,.043)
    panel(glazing,x,2.355,.002,1.088,1.231)
    box(ink,x,2.732,.022,1.137,.033,.061)
    box(ink,x+.06,2.89,.022,.03,.355,.061)
    if(i!==2&&i!==4){
      ball(black,x-.1,2.146,.008,.116,.179,.039)
      ball(black,x-.152,1.862,.005,.3,.178,.037)
    }
    for(const y of [.54,1.528,3.264])ball(steel,x+.58,y,.073,.022,.022,.022)
    reflect(x,1.64,.952,3.51,0x41938e,.37)
  }
  for(const x of [-6.6,-1.745]){
    for(const [r,z,m] of [[.67,.042,ink],[.568,.073,tire],[.365,.082,steel],[.293,.103,ink],[.22,.134,steel],[.136,.158,ink]] as const){
      rod(m,[x,.586,z-.16],[x,.586,z],r)
    }
    for(let j=0;j<8;j++)ball(pale,x+.178*cos(PI*j/4),.586+.178*sin(PI*j/4),.14,.022,.022,.023)
  }
  for(const x of [-7.52,.915]){
    const color=x>0?0xff220d:0xffcf8e
    box(ink,x,1.02,.04,.237,.45,.112,.03)
    for(let y of [.94,1.10])ball(x>0?red:moonlight,x,y,.11,.074,.061,.021)
    glare(x,1.01,.154,color,1.48,1.58,.78)
    reflect(x,2,1.36,4.2,color,.73);light(x,1.155,.367,color,1.91,4.2)
  }
  // Route board, pinched rubber gaskets, stairs and accordion door leaves.
  const sign=flat(0xffcf92,canvasMap(768,144,(c,w,h)=>{
    c.fillStyle='#16130e';c.fillRect(0,0,w,h)
    c.fillStyle='#ffda9c';c.font='bold 94px Georgia,serif';c.textAlign='center';c.fillText('07   QUỶ XÁ',384,106)
    for(let y=0;y<h;y+=4){c.fillStyle='#09060398';c.fillRect(0,y,w,1)}
    distress(c,w,h,4100)
  }))
  box(ink,-3.881,2.664,.048,2.308,.458,.096)
  panel(sign,-3.881,2.664,.099,2.25,.394)
  for(let j=0;j<4;j++){
    const y=.14+.236*j,z=.058-.298*j
    box(ink,0,y,z,1.27,.227,.36)
    box(steel,0,y+.104,z,.994,.037,.356)
    box(gold,0,y+.103,z+.162,1.066,.043,.042)
  }
  for(let s of [-1,1]){
    box(ink,s*.659,1.83,.037,.128,2.91,.145,.023)
    pipe(gold,[[s*.585,.904,.149],[s*.585,1.17,.234],[s*.585,1.928,.234],[s*.585,2.166,-.097]],.026)
    for(let j=0;j<2;j++){
      const p=group(s*(.575-j*.079),1.789,-.24)
      p.rotation.y=s*(-1.29-j*.49)
      box(steel,0,0,0,.628,2.714,.048,.016,p)
      for(let y of [-.513,.698])box(black,0,y,.033,.502,1.162,.037,.015,p)
    }
  }
  box(ink,0,1.455,-1.744,1.78,.947,.49,.075)
  box(moonlight,0,3.158,-.215,.428,.021,.175)
  const bulb=light(0,2.979,-.099,0xffc07a,4.96,4.3)
  glare(0,3.046,.12,0xffc794,1.78,1,.73)
  light(0,.537,.226,0xe76b31,1.12,2.4)
  reflect(.19,2.947,2.52,6.472,0xff9743,.73)
  const rain=rainfall(scene,2740,17,6,16,.234)
  batch(scenery)
  return {
    scene,spawn:[-3.025,1.542,6.089,.021,.03],plan:streetPlan,target:[0,.186],
    update(t,dt,_reduced,{board}){
      rain(dt)
      bulb.intensity=(4.87+.36*sin(t*19))*(1-step(board,.4,1)*.89)
    }
  }
}
