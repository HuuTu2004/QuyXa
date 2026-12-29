import * as T from 'three'
import {batch,kit,lit,rand} from '../graphics/craft.ts'
import {canvasMap} from '../graphics/textures.ts'
import type {Palette} from './materials.ts'

const {PI,cos,sin}=Math
export function tableware(m:Palette){
  const rng=rand(512)
  const silver=lit(0xffffff,canvasMap(512,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,71)
    for(const [t,col] of [[0,'#85979d'],[.22,'#faf3df'],[.3,'#a2a8b3'],[.54,'#707880'],[.71,'#fffceb'],[1,'#828892']] as const)g.addColorStop(t,col)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let j=0;j<4100;j++){
      c.fillStyle=j%2?'#fff8e323':'#2621292b'
      c.fillRect(rng()*w,rng()*h,2,.5+rng()*25)
    }
  }),{shininess:38,specular:0xdde8f5})
  const porcelain=lit(0xffffff,canvasMap(1024,256,(c,w,h)=>{
    c.fillStyle='#eee7cc';c.fillRect(0,0,w,h)
    c.strokeStyle='#244257'
    for(const y of [15,24,41,78,148,154,212,219,238]){
      c.lineWidth=y===41?11:3
      c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()
    }
    for(let i=0;i<24;i++){
      c.save();c.translate((i+.5)*w/24,113)
      c.fillStyle=i%2?'#20526b':'#384764'
      for(let k=0;k<6;k++){
        c.rotate(PI/3);c.beginPath();c.ellipse(0,13,4.8,11,0,0,2*PI);c.fill()
      }
      c.fillStyle='#b08340';c.beginPath();c.arc(0,0,5,0,2*PI);c.fill();c.restore()
    }
  }),{side:T.DoubleSide,shininess:62,specular:0x999797})
  const grain=lit(0xf4e7c2),beef=lit(0x914437,m.plaster.map),spring=lit(0x5a8335)
  function porridge(plain:boolean){
    const root=new T.Group(),{mesh,ball,rod,pipe}=kit(root)
    const path=[[.001,.005],[.079,.005],[.081,.019],[.112,.028],[.139,.057],[.155,.086],[.165,.128],[.158,.128],[.148,.087],[.122,.049],[.001,.028]]
    mesh(new T.LatheGeometry(path.map(([x,y])=>new T.Vector2(x,y)),56),porcelain,0,0,0)
    for(const [rad,h] of [[.165,.127],[.082,.016]]){
      mesh(new T.TorusGeometry(rad,.0028,6,48),m.gilt,0,h,0).rotation.x=PI/2
    }
    rod(plain?m.linen:m.edge,[0,.092,0],[0,.108,0],.143,.152)
    for(let j=0;j<159;j++){
      const a=2*PI*rng(),radius=.141*Math.sqrt(rng())
      const x=cos(a)*radius,z=sin(a)*radius
      const cube=!plain&&j%16===0
      const g=ball(cube?beef:!plain&&j%7===0?spring:grain,x,.108+.006*rng(),z,cube?.019:.004,cube?.014:.003,cube?.024:.008)
      g.rotation.y=PI*rng()
    }
    ball(silver,.062,.109,.046,.023,.008,.037).rotation.y=1
    pipe(silver,[[.076,.109,.055],[.132,.129,.069],[.211,.184,.087],[.235,.19,.092]],.0055)
    const handle=ball(silver,.219,.183,.091,.03,.006,.011)
    handle.rotation.z=.377;handle.rotation.y=-.22
    return batch(root)
  }
  function cutlery(){
    const root=new T.Group(),{mesh,box,ball,group}=kit(root)
    const handle=lit(0x724030,m.boards.map,{shininess:43,specular:0x827261})
    for(const s of [-1,1]){
      const g=group(s*.059,0,0)
      g.rotation.y=-s*.081
      box(silver,0,.019,.049,.025,.006,.254,.002,g)
      box(handle,0,.019,.112,.038,.026,.184,.012,g)
      for(const z of [.045,.113,.181])ball(m.gilt,0,.034,z,.004,.0019,.004,g)
      for(const z of [.027,.199])box(silver,0,.019,z,.039,.025,.013,.004,g)
      if(s===1){
        const outline=new T.Shape()
        outline.moveTo(-.017,0);outline.lineTo(-.018,.193)
        outline.quadraticCurveTo(.021,.178,.023,.117)
        outline.lineTo(.023,.027);outline.lineTo(.013,.014);outline.lineTo(.013,0)
        const blade=mesh(new T.ExtrudeGeometry(outline,{depth:.0035,bevelSize:.0011,bevelThickness:.001,bevelSegments:2}),silver,0,.017,.018,g)
        blade.rotation.x=-PI/2
      }else{
        box(silver,0,.017,-.089,.051,.008,.048,.004,g)
        for(let j=0;j<4;j++){
          const x=(j-1.5)*.014
          box(silver,x,.015,-.141,.007,.005,.074,.002,g)
        }
      }
    }
    return batch(root)
  }
  const {wrap,label}=packaging()
  function packet(marked:boolean){
    const g=new T.Group()
    const {box,pipe,panel}=kit(g)
    box(m.linen,0,0,-.038,.414,.195,.237,.029)
    box(wrap,0,0,.089,.379,.154,.087,.028)
    for(const s of [-1,1]){
      box(m.white,s*.195,0,.064,.016,.191,.1,.007)
      box(m.white,0,s*.089,.067,.392,.016,.082,.006)
    }
    if(marked)panel(label,.029,.004,.135,.195,.118).rotation.z=.047
    else for(let i=0;i<9;i++){
      const x=.139*rng()-.098
      pipe(m.ink,[[x,.076,.131],[x+.018,.042,.137],[x+rng()*.04,.015,.138],[x+.052,-.03,.137],[x+.124*rng(),-.089,.123]],.0013,undefined,9)
    }
    return batch(g)
  }
  return {plain:porridge(true),beef:porridge(false),pair:cutlery(),tray:packet(true),bag:packet(false)}
}

function packaging(){
  const r=rand(280)
  const wrap=lit(0xffffff,canvasMap(512,256,(c,w,h)=>{
    c.fillStyle='#8a2726';c.fillRect(0,0,w,h)
    for(let i=0;i<3600;i++){
      const x=r()*w,y=r()*h
      c.fillStyle=i%2?'#ffe9b326':'#47090b5b'
      c.beginPath();c.ellipse(x,y,r()*26,r()*9,-.38,0,6.29);c.fill()
    }
    for(let i=0;i<85;i++){
      const x=r()*w,y=r()*h
      c.lineWidth=.5+r()**5*5;c.strokeStyle='#ffe7cca8';c.beginPath();c.moveTo(x,y)
      c.bezierCurveTo(x+27,y+16,x+27,y-37,x+76,y-26);c.stroke()
    }
    for(let i=0;i<1100;i++){
      c.fillStyle='#ccf0fc96';c.fillRect(r()*w,r()**4*h,1+r()*5,1+r()*3)
    }
    c.strokeStyle='#fff6';c.lineWidth=6;c.strokeRect(2,3,w-5,h-7)
  }),{specular:0xc9e3ea,shininess:77})
  const label=lit(0xffffff,canvasMap(384,216,(c,w,h)=>{
    c.fillStyle='#f3e5bc';c.fillRect(0,0,w,h)
    c.fillStyle='#841910';c.fillRect(10,11,364,59)
    c.fillStyle='#fff0e6';c.font='bold 42px Arial';c.fillText('THĂN BÒ',24,58)
    c.fillStyle='#271d15';c.font='28px Arial';c.fillText('Bảo quản lạnh',21,110);c.fillText('500 g',293,110)
    for(let i=0;i<96;i++)c.fillRect(22+i*3.54,131,1+r()**3*3,57)
  }))
  return {wrap,label}
}

