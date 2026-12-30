import * as T from 'three'
import {batch,flat,kit,lit,rand,step} from '../graphics/craft.ts'
import {canvasMap,glass,radial,reflection} from '../graphics/textures.ts'
import {streetAlley,streetFixtures} from './layout.ts'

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
    c.translate(w/2,h/2);c.scale(w/2,h/2)
    const border=c.createRadialGradient(0,0,.36,0,0,1)
    border.addColorStop(0,'#ffffff');border.addColorStop(1,'#ffffff00')
    c.fillStyle=border;c.fillRect(-1,-1,2,2)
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
  const {x:alleyX,z:alleyZ}=streetAlley
  const reflectMap=reflection()
  function reflectionAt(x:number,z:number,w:number,d:number,color:number,opacity:number){
    const mat=flat(color,reflectMap,{transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending})
    floor(mat,x,.009,z,w,d)
  }

  // Two street fronts face across the bus. A gap on its right opens onto a deeper lane.
  const houses=[[-11.6,3.41,4.54,-4.32],[-7.68,4.11,5.87,-4.48],[-3.45,4.32,7.05,-4.26],
    [.69,3.62,6.43,-4.15],[3.9,2.64,5.23,-4.26],[10.1,3.68,6.04,-4.37],[14.23,4.42,7.34,-4.64],
    [18.4,3.71,5.1,-4.54],[22.68,4.61,6.68,-4.82],[27.37,4.62,5.49,-4.89]]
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
    if(i>0&&i<7){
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
      if(i===2||i===3||i===5){
        const balcony=z+.64
        box(masonry,x,y-.67,z+.29,w-.34,.179,.83)
        box(iron,x,y-.11,balcony,w-.42,.06,.058)
        for(let j=-4;j<=4;j++)box(iron,x+j*w*.086,y-.387,balcony,.036,.60,.051)
      }
    }
    if(i===3||i===5){
      box(tar,x,h+.22,z-.9,1.02,.17,.48)
      rod(iron,[x-.58,h+.51,z-.9],[x+.58,h+.51,z-.9],.27)
      for(const offset of [-.39,.38])rod(masonry,[x+offset,h+.51,z-.9],[x+offset+.034,h+.51,z-.9],.278)
    }
  }
  panel(flat(0xc5cbb7,shopSign('TẠP HÓA')),10.1,2.972,-4.22,2.43,.43)
  panel(flat(0xb5c5b3,shopSign('HẺM 23')),alleyX-1.89,2.18,-4.04,.67,.177)

  // Depth behind the posts lets the silhouette retreat out of sight.
  for(const side of [-1,1]){
    const x=alleyX+side*1.53
    box(shade,x+side*.43,2.04,-9.06,.91,4.08,10.12)
    box(wall,x,.38,-5.19,.29,.76,1.2)
    box(masonry,x,1.74,-5.77,.27,3.49,.38)
    box(tar,x,3.46,-5.76,.42,.18,.51)
    for(let i=0;i<5;i++)box(iron,x+side*.055,1.57,-5.94-.24*i,.041,2.81,.056)
    box(iron,x+.052*side,1.06,-6.43,.055,.046,1.34)
  }
  box(shade,alleyX,2.3,-14.81,3.08,4.6,.75)
  box(roof,alleyX,3.61,-7.04,3.38,.12,3.18).rotation.x=.09
  box(tar,alleyX,3.44,-5.49,3.17,.19,.19)
  box(black,alleyX,3.27,alleyZ,.27,.15,.225)
  box(bulb,alleyX,3.185,alleyZ,.182,.025,.157)
  box(iron,alleyX-1.47,1.43,-4.19,.27,.48,.133)
  rod(iron,[alleyX-1.47,1.68,-4.05],[alleyX-1.47,3.63,-4.05],.019)
  const alleyLight=new T.PointLight(0xb8d3b8,10.2,8,1.8)
  alleyLight.position.set(alleyX-.08,3.13,alleyZ+.34);scene.add(alleyLight)

  // The player's apartment facade, the edge of the pavement and the storm drain.
  box(tint,-3.11,3.06,8.44,7.84,6.12,1.22)
  box(black,-3.03,1.27,7.77,1.51,2.54,.145)
  box(roof,-3.03,1.25,7.65,1.26,2.35,.12)
  for(const s of [-1,1])box(masonry,-3.03+s*.77,1.24,7.68,.152,2.51,.24)
  box(tar,-3.03,2.96,7.11,2.24,.14,1.23).rotation.x=.115
  panel(flat(0xb6b29b,shopSign('58')),-2.02,1.69,7.82,.27,.156).rotation.y=PI
  box(warmBulb,-3.07,2.77,7.34,.126,.052,.09)
  for(const x of [-5.78,-.55]){
    box(black,x,1.79,7.793,.95,1.32,.096)
    panel(window,x,1.79,7.72,.83,1.19).rotation.y=PI
    for(let i=-2;i<=2;i++)box(iron,x+i*.164,1.79,7.687,.041,1.27,.035)
  }
  for(const [x,w,h] of [[2.95,4.21,5.1],[7.24,4.18,6.71],[11.7,4.68,5.78],[16.51,4.77,7.08],[21.19,4.49,5.75]]){
    box(wall,x,h/2,8.52,w,h,1.31)
    box(shade,x,.93,7.815,2.27,1.87,.13)
    panel(shutters,x,1.04,7.742,2.09,1.65).rotation.y=PI
    box(roof,x,2.59,7.42,w+.07,.094,1.02).rotation.x=.12
    box(tar,x,h,8.52,w+.16,.14,1.57)
    for(const offset of [-.87,.87]){
      box(black,x+offset,3.79,7.828,.82,1.29,.11)
      panel(window,x+offset,3.79,7.765,.69,1.12).rotation.y=PI
      box(masonry,x+offset,3.07,7.764,.93,.095,.29)
    }
  }
  const {x:lampX,z:lampZ}=streetFixtures.lamp
  rod(tar,[lampX,.03,lampZ],[lampX,4.3,lampZ],.137,.064)
  pipe(iron,[[lampX,3.92,lampZ],[lampX,4.42,lampZ-.28],[lampX,4.5,lampZ-1.22]],.029)
  box(iron,lampX,4.47,lampZ-1.28,.33,.115,.52)
  box(bulb,lampX,4.401,lampZ-1.31,.25,.029,.37)
  for(let i=0;i<4;i++)pipe(tar,[[-12.8,5.73+.22*i,4.61],[-4.6,4.76+.20*i,5.97],
    [.8,4.13+.12*i,3.86],[10.09,5.68+.11*i,-4.27]],.013)
  for(let i=-15;i<=20;i++){
    const x=i*1.18
    edge(masonry,x,.026,6.37,1.162,.072,.133)
    edge(i%4===0?tint:wall,x,.018,7.72,1.172,.071,2.52)
    edge(shade,x,.028,-3.62,1.157,.074,.122)
  }
  edge(black,-1.64,.008,6.27,.64,.012,.227)
  for(let i=0;i<8;i++)edge(iron,-1.92+i*.076,.021,6.264,.019,.012,.147)
  const marking=flat(0x8f9382,canvasMap(128,16,(c,w,h)=>{
    const random=rand(708)
    c.fillStyle='#c6c5b4';c.fillRect(0,1,w,h-2)
    for(let i=0;i<180;i++)c.clearRect(random()*w,random()*h,1+random()*4,1+random()*2)
  }),{transparent:true,depthWrite:false,opacity:.58})
  for(let i=-4;i<=5;i++)floor(marking,i*4.5+.85,.013,3.34,1.48,.102)
  for(const [x,z,w,d] of [[-2.15,4.79,3.08,1.47],[-3.1,6.0,1.4,.77],[2.1,1.5,2.85,1.61],[-7.1,2.56,2.21,1.24],[alleyX,-4.09,3.86,2.1]]){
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
  parked.box(lit(0x9a875f),bikeX+.508,.818,bikeZ,.087,.111,.164,.022)
  parked.box(flat(0x742f24),bikeX-.77,.65,bikeZ,.068,.079,.18,.014)
  batch(blocks);batch(curb);batch(near)

  const silhouette=new T.Group(),body=new T.Group(),figure=kit(body,true)
  const dark=flat(0x0b1114,null,{fog:false})
  const head=kit(silhouette,true).ball(dark,0,1.77,0,.105,.168,.105)
  figure.ball(dark,.025,1.26,0,.23,.37,.122)
  for(const s of [-1,1]){
    figure.rod(dark,[s*.1,1.08,0],[s*.135,.006,.03],.079,.044)
    figure.rod(dark,[s*.19,1.46,0],[s*.27,.69,.043],.055,.025)
  }
  silhouette.add(batch(body))
  scene.add(silhouette)
  const backlight=new T.Sprite(new T.SpriteMaterial({map:radial([[0,'#ffffffcf'],[.39,'#ffffff49'],[1,'#ffffff00']]),
    color:0xa5c4b4,fog:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.71}))
  backlight.position.set(alleyX+.66,1.49,alleyZ+.55);backlight.scale.set(2.57,3.92,1);scene.add(backlight)
  const map=mistTexture()
  const banks=[[-8.6,.9,-6.5,8.8,2.45,.27],[alleyX,1.24,-10.3,6.11,3.27,.43],[alleyX+.18,.58,-4.37,6.07,1.67,.46],
    [13.9,.94,-3.37,7.57,2.02,.29],[-5.68,.36,1.08,5.58,.93,.28],[1.08,.27,2.17,4.15,.63,.28],[-4.21,.22,4.61,5.46,.57,.24]] as const
  const mist=banks.map(([x,y,z,w,h,opacity],i)=>{
    const layer=new T.Sprite(new T.SpriteMaterial({map,color:i<4?0x6e928c:0x758a80,transparent:true,depthWrite:false,opacity}))
    layer.position.set(x,y,z);layer.scale.set(w,h,1);scene.add(layer)
    return layer
  })
  return (time:number,reduced:boolean)=>{
    const notice=step(time,1.36,1.57)
    const departure=.44*step(time,1.82,2.11)+.56*step(time,2.24,2.93)
    const dip=step(time,1.76,1.9)*(1-step(time,2.04,2.42))
    silhouette.visible=departure<1
    silhouette.position.set(alleyX-.12+.095*notice-departure*.48,-.092*dip,-4.67-departure*2.97)
    silhouette.rotation.z=-.035-.11*notice+.14*departure
    head.rotation.z=.26*notice-.38*departure
    backlight.material.opacity=.71-(reduced?.12:.31)*step(time,1.76,2.24)*(1-step(time,2.51,3.62))
    for(const [i,layer] of mist.entries()){
      const [x,y,z,,,opacity]=banks[i]
      const drift=reduced?0:sin(time*.51+i*1.65)
      layer.position.set(x+drift*.63,y+drift*.06,z)
      layer.material.opacity=opacity*(1+drift*.19)
    }
  }
}
