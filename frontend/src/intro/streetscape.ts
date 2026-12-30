import * as T from 'three'
import {batch,flat,kit,lit,rand,step} from '../graphics/craft.ts'
import {canvasMap,glass,radial,reflection} from '../graphics/textures.ts'
import {streetFixtures} from './layout.ts'

const {PI,sin}=Math

function wetPlaster(){
  const random=rand(621)
  return canvasMap(256,384,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,0,h)
    gradient.addColorStop(0,'#b0afa0');gradient.addColorStop(.61,'#8d9382');gradient.addColorStop(1,'#343d37')
    c.fillStyle=gradient;c.fillRect(0,0,w,h)
    for(let i=0;i<1450;i++){
      const x=random()*w,y=random()*h
      c.fillStyle=i%3?'#302f2921':'#d8d0ac21'
      c.fillRect(x,y,1+random()*4,1+random()**3*44)
    }
    c.fillStyle='#40473848'
    for(let i=0;i<32;i++)c.fillRect(random()*w,random()*64+h-64,4+random()*27,30+random()*38)
  })
}

function rollerShutter(){
  const random=rand(377)
  return canvasMap(256,384,(c,w,h)=>{
    c.fillStyle='#707c79';c.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=13){
      c.fillStyle='#3e4948';c.fillRect(0,y,w,2)
      c.fillStyle='#8c9a94';c.fillRect(0,y+3,w,2)
    }
    for(let i=0;i<650;i++){
      c.fillStyle=i%3?'#38252238':'#b7896333'
      c.fillRect(random()*w,random()*h,1+random()*4,2+random()**3*42)
    }
  })
}

function shopSign(text:string){
  return canvasMap(512,124,(c,w,h)=>{
    c.fillStyle='#413b2d';c.fillRect(0,0,w,h)
    c.strokeStyle='#726548';c.lineWidth=3;c.strokeRect(6,7,w-12,h-14)
    c.font='bold 69px sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#c6b38e';c.fillText(text,w/2,h/2+2,w-32)
  })
}

function mistTexture(){
  const random=rand(992)
  return canvasMap(256,128,(c,w,h)=>{
    for(let i=0;i<46;i++){
      const x=25+random()*206,y=35+random()*68,r=30+random()*46
      const glow=c.createRadialGradient(x,y,0,x,y,r)
      glow.addColorStop(0,'#ffffff55');glow.addColorStop(.42,'#ffffff2d');glow.addColorStop(1,'#ffffff00')
      c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r)
    }
    c.globalCompositeOperation='destination-in'
    const border=c.createRadialGradient(w/2,h/2,6,w/2,h/2,w/2)
    border.addColorStop(.39,'#ffffff');border.addColorStop(1,'#ffffff00')
    c.fillStyle=border;c.fillRect(0,0,w,h)
  })
}

export function createStreetscape(scene:T.Scene,simple:boolean){
  const blocks=new T.Group(),curb=new T.Group(),near=new T.Group()
  scene.add(blocks,curb,near)
  const {box,panel,rod,pipe}=kit(blocks,simple)
  const wallMap=wetPlaster(),shade=lit(0x313937,wallMap),wall=lit(0x78786b,wallMap)
  const tar=lit(0x202725),iron=lit(0x3f4945),roof=lit(0x585445,rollerShutter())
  const shutters=lit(0x64716a,roof.map),black=flat(0x101a1d),window=flat(0x384c4d,glass())
  const bulb=flat(0xd7e2c3),warmBulb=flat(0xcda77b)
  const tint=lit(0x605643,wallMap),masonry=lit(0x90958a,wallMap)
  const {box:edge,floor}=kit(curb,simple)
  const reflectMap=reflection()
  function reflectionAt(x:number,z:number,w:number,d:number,color:number,opacity:number){
    const mat=flat(color,reflectMap,{transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending})
    floor(mat,x,.009,z,w,d)
  }

  // Two street fronts face across the bus. A gap on its right opens onto a deeper lane.
  const houses=[[-11.6,3.41,4.54,-4.32],[-7.68,4.11,5.87,-4.48],[-3.45,4.32,7.05,-4.26],
    [.69,3.62,6.43,-4.15],[8.4,3.77,6.04,-4.49],[12.51,4.3,8.04,-4.79]]
  for(const [i,[x,w,h,z]] of houses.entries()){
    box(i%2===0?wall:tint,x,h/2,z-1.12,w,h,2.26)
    box(shade,x,.33,z+.031,w,.66,.13)
    box(tar,x,h+.03,z-1.12,w+.19,.20,2.63)
    box(masonry,x,2.43,z+.082,w+.07,.19,.21)
    const door=x-(i%2?.28:-.24),dw=w*(i===3?.52:.64)
    box(black,door,1.17,z+.052,dw+.24,2.32,.13)
    panel(shutters,door,1.17,z+.136,dw,2.13)
    for(const side of [-1,1])box(iron,door+side*(dw*.5+.042),1.14,z+.17,.055,2.24,.08)
    box(iron,door,.43,z+.16,.22,.075,.13)
    if(i!==0&&i!==5){
      box(roof,x,2.62,z+.53,w+.15,.105,1.1).rotation.x=-.14
      box(tar,x,2.54,z+1.06,w+.19,.14,.096)
      for(const s of [-1,1])rod(iron,[x+s*w*.4,2.25,z+.11],[x+s*w*.4,2.54,z+.93],.033)
    }
    for(let y=3.9;y<h-.53;y+=1.77){
      for(const s of [-1,1]){
        const wx=x+s*w*.235
        box(black,wx,y,z+.052,.92,1.24,.12)
        panel((i+y)%3<1.29?window:black,wx,y,z+.119,.79,1.09)
        for(const dx of [-.27,0,.27])box(iron,wx+dx,y,z+.146,.035,1.12,.043)
        box(masonry,wx,y-.63,z+.143,1.07,.105,.29)
      }
      if(i===2||i===3){
        const balcony=z+.64
        box(masonry,x,y-.67,z+.29,w-.34,.179,.83)
        box(iron,x,y-.11,balcony,w-.42,.06,.058)
        for(let j=-4;j<=4;j++)box(iron,x+j*w*.086,y-.387,balcony,.036,.60,.051)
      }
    }
  }
  panel(flat(0xc5cbb7,shopSign('TẠP HÓA')),.33,3.102,-3.99,2.69,.61)
  panel(flat(0xb5ab85,shopSign('HẺM 23')),7.05,2.01,-4.365,.72,.195)

  // Gate posts, recessed shutters and overhead wires define the narrow alley.
  for(const side of [-1,1]){
    const x=4.45+side*1.53
    box(shade,x+side*.43,2.04,-9.06,.91,4.08,10.12)
    box(wall,x,.38,-5.19,.29,.76,1.2)
    box(masonry,x,1.74,-5.77,.27,3.49,.38)
    box(tar,x,3.46,-5.76,.42,.18,.51)
    for(let i=0;i<5;i++)box(iron,x+side*.055,1.57,-5.94-.24*i,.041,2.81,.056)
    box(iron,x+.052*side,1.06,-6.43,.055,.046,1.34)
  }
  box(shade,4.46,2.3,-14.81,3.08,4.6,.75)
  box(roof,4.44,3.61,-7.04,3.38,.12,3.18).rotation.x=.09
  box(tar,4.46,3.44,-5.49,3.17,.19,.19)
  box(black,4.52,3.27,-6.63,.27,.15,.225)
  box(bulb,4.52,3.185,-6.62,.182,.025,.157)
  box(iron,2.83,1.43,-4.18,.27,.48,.133)
  rod(iron,[2.82,1.68,-4.05],[2.82,3.63,-4.05],.019)

  // The player's apartment facade, the edge of the pavement and the storm drain.
  box(tint,-3.11,3.06,8.44,7.84,6.12,1.22)
  box(black,-3.03,1.27,7.77,1.51,2.54,.145)
  box(roof,-3.03,1.25,7.65,1.26,2.35,.12)
  for(const s of [-1,1])box(masonry,-3.03+s*.77,1.24,7.68,.152,2.51,.24)
  box(tar,-3.03,2.96,7.11,2.24,.14,1.23).rotation.x=.115
  panel(flat(0xb6b29b,shopSign('58')),-2.02,1.69,7.79,.27,.156)
  box(warmBulb,-3.07,2.77,7.34,.126,.052,.09)
  for(const x of [-5.78,-.55]){
    box(black,x,1.79,7.793,.95,1.32,.096)
    panel(window,x,1.79,7.72,.83,1.19).rotation.y=PI
    for(let i=-2;i<=2;i++)box(iron,x+i*.164,1.79,7.687,.041,1.27,.035)
  }
  const {x:lampX,z:lampZ}=streetFixtures.lamp
  rod(tar,[lampX,.03,lampZ],[lampX,4.3,lampZ],.137,.064)
  pipe(iron,[[lampX,3.92,lampZ],[lampX,4.42,lampZ-.28],[lampX,4.5,lampZ-1.22]],.029)
  box(iron,lampX,4.47,lampZ-1.28,.33,.115,.52)
  box(bulb,lampX,4.401,lampZ-1.31,.25,.029,.37)
  for(let i=0;i<4;i++)pipe(tar,[[-12.8,5.73+.22*i,4.61],[-4.6,4.76+.20*i,5.97],
    [.8,4.13+.12*i,3.86],[8.72,5.68+.11*i,-4.46]],.013)
  for(let i=-12;i<=14;i++){
    const x=i*1.18
    edge(masonry,x,.026,6.37,1.162,.072,.133)
    edge(i%4===0?tint:wall,x,.018,7.72,1.172,.071,2.52)
    edge(shade,x,.028,-3.62,1.157,.074,.122)
  }
  edge(black,-1.64,.008,6.27,.64,.012,.227)
  for(let i=0;i<8;i++)edge(iron,-1.92+i*.076,.021,6.264,.019,.012,.147)
  for(const [x,z,w,d] of [[-2.15,4.79,3.08,1.47],[-3.1,6.0,1.4,.77],[2.1,1.5,2.85,1.61],[-7.1,2.56,2.21,1.24],[4.63,-4.09,3.86,2.1]]){
    reflectionAt(x,z,w,d,0x526f6d,.21)
  }
  reflectionAt(-3.07,6.64,1.26,1.8,0xb38848,.41)

  const {x:bikeX,z:bikeZ}=streetFixtures.bike
  const parked=kit(near,simple),rubber=lit(0x0d1213),enamel=lit(0x5c322b)
  for(const x of [bikeX-.64,bikeX+.63]){
    parked.mesh(new T.TorusGeometry(.244,.045,7,18),rubber,x,.287,bikeZ)
    parked.mesh(new T.TorusGeometry(.197,.015,6,18),iron,x,.287,bikeZ)
    parked.rod(iron,[x,.287,bikeZ-.07],[x,.287,bikeZ+.074],.052)
    for(const a of [0,PI/3,-PI/3]){
      const dx=.181*Math.cos(a),dy=.181*sin(a)
      parked.rod(iron,[x-dx,.287-dy,bikeZ],[x+dx,.287+dy,bikeZ],.006)
    }
  }
  parked.ball(enamel,bikeX-.24,.646,bikeZ,.57,.147,.22)
  parked.box(tar,bikeX-.31,.762,bikeZ,.76,.098,.293,.033)
  parked.ball(enamel,bikeX+.34,.655,bikeZ,.17,.247,.208)
  parked.rod(iron,[bikeX+.63,.28,bikeZ],[bikeX+.37,.92,bikeZ],.039)
  parked.rod(iron,[bikeX+.32,.93,bikeZ-.247],[bikeX+.37,.96,bikeZ+.245],.02)
  parked.rod(iron,[bikeX-.16,.405,bikeZ],[bikeX-.39,.06,bikeZ+.181],.021)
  parked.box(warmBulb,bikeX+.508,.818,bikeZ,.087,.111,.164,.022)
  parked.box(flat(0x742f24),bikeX-.77,.65,bikeZ,.068,.079,.18,.014)
  batch(blocks);batch(curb);batch(near)

  const silhouette=new T.Group(),figure=kit(silhouette,true)
  const dark=flat(0x10191b)
  figure.ball(dark,0,1.77,0,.105,.168,.105)
  figure.ball(dark,.025,1.26,0,.23,.37,.122)
  for(const s of [-1,1]){
    figure.rod(dark,[s*.1,1.08,0],[s*.135,.006,.03],.079,.044)
    figure.rod(dark,[s*.19,1.46,0],[s*.27,.69,.043],.055,.025)
  }
  scene.add(batch(silhouette))
  const backlight=new T.Sprite(new T.SpriteMaterial({map:radial([[0,'#ffffffb0'],[.28,'#ffffff38'],[1,'#ffffff00']]),
    color:0xa5c4b4,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55}))
  backlight.position.set(4.48,2.19,-8.52);backlight.scale.set(3.08,5.66,1);scene.add(backlight)
  const map=mistTexture()
  const banks=[[-8.6,.9,-6.5,8.8,2.45,.27],[4.73,1.14,-10.3,6.11,3.27,.38],[5.18,.52,-4.15,5.94,1.53,.38],
    [-5.68,.36,1.08,5.58,.93,.22],[1.08,.27,2.17,4.15,.63,.25],[-4.21,.22,4.61,5.46,.57,.25]] as const
  const mist=banks.map(([x,y,z,w,h,opacity],i)=>{
    const layer=new T.Sprite(new T.SpriteMaterial({map,color:i<3?0x628481:0x758a80,transparent:true,depthWrite:false,opacity}))
    layer.position.set(x,y,z);layer.scale.set(w,h,1);scene.add(layer)
    return layer
  })
  return (time:number,reduced:boolean)=>{
    const departure=step(time,1.45,2.83)
    silhouette.visible=departure<1
    silhouette.position.set(4.83+departure*1.18,0,-6.64-departure*1.29)
    silhouette.rotation.z=-.055+departure*.12
    backlight.material.opacity=.52-.15*step(time,1.5,2.1)*(1-step(time,2.23,3.26))
    for(const [i,layer] of mist.entries()){
      const [x,y,z,,,opacity]=banks[i]
      const drift=reduced?0:sin(time*.51+i*1.65)
      layer.position.set(x+drift*.63,y+drift*.06,z)
      layer.material.opacity=opacity*(1+drift*.19)
    }
  }
}
