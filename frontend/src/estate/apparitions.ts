import * as T from 'three'
import {batch,flat,kit,lit,step} from '../graphics/craft.ts'
import {actor} from '../graphics/cast.ts'
import {canvasMap} from '../graphics/textures.ts'
import {rise,lastDoor} from './layout.ts'
import type {Palette} from './materials.ts'
import type {Story} from './story.ts'
import {badEnding} from './finale.ts'

const {sin,cos,PI,atan2}=Math
export function apparitions(scene:T.Scene,m:Palette,simple:boolean){
  const {group,put,rod,box,mesh,ball,floor,pipe,panel}=kit(scene)
  const bronze=lit(0xc79041,null,{specular:0xd8b374,shininess:46})
  const silk=lit(0xc72a1b,null,{emissive:0x5d0905})
  const key=group(3.75,.854,9.27)
  mesh(new T.TorusGeometry(.062,.014,8,18),bronze,0,0,0,key).rotation.x=PI/2
  rod(bronze,[0,0,0],[-.24,0,0],.016,.016,key)
  for(const x of [-.23,-.19])box(bronze,x,0,.023,.024,.028,.067,0,key)
  pipe(silk,[[.049,0,0],[.14,0,-.08],[.18,0,.15],[.09,-.15,.503]],.009,key)
  batch(key)
  const bell=group(-4.42,rise+.862,-6.58)
  rod(bronze,[0,0,0],[0,.098,0],.125,.074,bell)
  ball(bronze,0,.094,0,.074,.054,.074,bell)
  for(const [y,r] of [[.014,.12],[.09,.08],[.209,.039]]){
    mesh(new T.TorusGeometry(r,.009,6,22),m.gilt,0,y,0,bell).rotation.x=PI/2
  }
  rod(m.edge,[0,.118,0],[0,.221,0],.018,.029,bell)
  ball(m.gilt,0,.23,0,.04,.032,.04,bell)
  pipe(silk,[[0,.18,0],[.083,.14,0],[.19,.04,-.03],[.25,.026,-.12]],.009,bell)
  batch(bell)
  const thread=group(5.942,rise+.827,lastDoor+1.394)
  pipe(silk,[[0,0,0],[-.34,.045,-.103],[-.64,.031,.04],[-1.13,.012,.31],[-1.13,-.17,.47],[-1.076,-.73,.517]],.011,thread)
  batch(thread)
  const looseEarring=mesh(new T.TorusGeometry(.066,.012,6,20),m.gilt,0,0,0,thread)
  looseEarring.rotation.x=PI/2
  const spool=group(6.24,2*rise+.87,8.55)
  for(let i=0;i<9;i++)mesh(new T.TorusGeometry(.097+.018*sin(i),.009,6,23),silk,.01*i,.012*i,0,spool).rotation.x=PI/2
  pipe(silk,[[0,.038,0],[-.23,0,.04],[-.26,0,-.43],[-.21,-.32,-.83]],.008,spool)
  batch(spool)
  const candlestick=group(4.91,rise+.854,-5.32)
  rod(bronze,[0,0,0],[0,.04,0],.142,.091,candlestick)
  rod(bronze,[0,.03,0],[0,.14,0],.033,.026,candlestick)
  rod(bronze,[0,.139,0],[0,.172,0],.059,.107,candlestick)
  rod(m.linen,[0,.166,0],[0,.356,0],.043,.04,candlestick)
  for(let i=0;i<7;i++)ball(m.white,.039*sin(i),.339,.039*cos(i),.009,.03+.016*cos(i*3),.009,candlestick)
  rod(m.ink,[0,.343,0],[.008,.386,0],.006,.004,candlestick)
  batch(candlestick)
  const flame=group(4.92,rise+1.24,-5.32)
  const glow=flat(0x6fcaff,m.glow,{transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  ball(flat(0x69bdff),0,.042,0,.029,.073,.024,flame)
  ball(flat(0xd7ffff),0,.03,.01,.018,.045,.02,flame)
  panel(glow,0,.059,0,1.52,1.67,flame)
  const blueLight=put(new T.PointLight(0x419fff,0,3.75),4.92,rise+1.35,-5.14)
  const silhouettes=[0,1].map(i=>{
    // A single soft mask keeps the two shadows readable over the wood grain.
    const mask=canvasMap(320,544,c=>{
      c.translate(160,0)
      c.fillStyle=c.strokeStyle='#050916'
      c.shadowBlur=8;c.shadowColor='#07101e'
      c.lineCap='round'
      c.beginPath()
      c.ellipse(i?-17:3,111,41,54,i?-.42:.06,0,2*PI);c.fill()
      for(const side of [1,-1]){
        c.save();c.scale(side,1)
        const limb=new Path2D(i?
          'M 0 133 L 17 134 Q 15 153 51 161 Q 66 165 78 217 L 99 127 L 116 128 Q 118 211 94 269 Q 79 304 48 222 Q 25 283 102 512 L -2 541 Z':
          'M 0 135 L 19 136 Q 18 155 55 165 Q 74 170 76 212 L 93 332 L 76 336 L 48 241 L 59 348 L 60 548 L -3 548 Z')
        c.fill(limb)
        if(i){
          for(let j=0;j<14;j++){
            const x=side*17+25+j
            c.beginPath();c.moveTo(x-7,87)
            c.bezierCurveTo(x+27,163,x-15,172,x+15*sin(j),202+48*cos(j))
            c.lineWidth=2+j%5;c.stroke()
          }
          c.beginPath();c.ellipse(108,120,13,21,.11,0,PI*2);c.fill()
          for(let j=-2;j<=2;j++){
            c.lineWidth=5.1
            c.beginPath();c.moveTo(108+j*4,117)
            c.lineTo(106+j*9,74+6*j*j);c.lineTo(98+j*8,52+8*j*j);c.stroke()
          }
        }
        c.restore()
      }
    })
    const darkness=flat(0xffffff,mask,{transparent:true,opacity:.89,depthWrite:false})
    const shape=group(4.45+1.28*i,rise+.02,-5.893)
    panel(darkness,0,1.14,0,1.34,2.28,shape)
    return shape
  })

  // Shallow silvered glass. Only the living cook casts a figure in the glass.
  const frame=group(4.5,1.52,-3.59)
  box(m.walnut,0,0,0,4.37,1.95,.113,.049,frame)
  box(bronze,0,0,.061,4.21,1.79,.04,.018,frame)
  box(lit(0x2b4146,null,{specular:0x9cb5ba,shininess:54}),0,0,.094,4.13,1.711,.042,0,frame)
  for(const side of [-1,1]){
    for(let i=0;i<11;i++)ball(m.gilt,side*(1.99-.039*i),.899,.085,.028,.027,.028,frame)
    for(const y of [-.88,.88])box(m.edge,side*2.104,y,.089,.101,.106,.06,0,frame).rotation.z=PI/4
  }
  batch(frame)
  const tarnish=flat(0x98cad7,canvasMap(512,256,(c,w,h)=>{
    c.fillStyle='#90d5ff33';c.fillRect(0,0,w,h)
    for(let i=0;i<5;i++){
      c.fillStyle=i%2?'#defff81c':'#fff5ec0c'
      c.beginPath();c.moveTo(i*91,0);c.lineTo(i*91+44,0);c.lineTo(i*91+161,h);c.lineTo(i*91+121,h);c.fill()
    }
    c.strokeStyle='#bdd8e27d';c.lineWidth=1.4
    for(let j=0;j<6;j++){
      c.beginPath();c.moveTo(404,h)
      for(let k=1;k<9;k++)c.lineTo(404+(j-2.4)*k*8+sin(6*j+k*3)*5,h-k*(6+8*sin(j)))
      c.stroke()
    }
  }),{transparent:true,depthWrite:false})
  panel(tarnish,0,0,.243,4.14,1.73,frame)
  const reflection=actor(0,false,simple),twin=actor(0,false,simple),elder=actor(7,false,simple)
  scene.add(elder.model,twin.model)
  frame.add(reflection.model)
  reflection.model.scale.multiply(new T.Vector3(.83,.83,.06))
  reflection.model.position.set(0,-.756,.169)
  reflection.model.rotation.y=PI
  const reflectedArm=reflection.arms[1]
  const spoon=group(0,-.072,-.028,reflectedArm.hand)
  const silver=flat(0xbfdbde)
  rod(silver,[0,0,0],[0,-.164,0],.009,.012,spoon)
  ball(silver,0,-.181,0,.035,.053,.009,spoon)
  const glassLight=flat(0xacd5e0,m.glow,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const glassGlint=panel(glassLight,0,0,.282,.64,.38,frame)
  const bun=group(0,.117,.119,elder.neck)
  ball(lit(0xa49985),0,0,0,.094,.083,.091,bun)
  for(let i=0;i<12;i++)ball(lit(i%2?0x726e64:0x9d9584),.09*sin(.54*i),-.018,.106*cos(.54*i)-.111,.024,.057,.025,bun)
  const feet=floor(m.contact,-3.09,.025,-2.18,1,.73)

  const loop=group(0,2*rise,0)
  for(const z of [5.84,-9.542]){
    box(m.wall,0,1.72,z,3.51,3.43,.17,0,loop)
    box(m.walnut,0,.13,z,3.52,.26,.22,0,loop)
    for(let j=-1;j<=1;j++)box(m.edge,j*.86,1.431,z,.061,2.86,.219,0,loop)
  }
  for(let i=0;i<25;i++){
    const z=-9+i*.55,x=.12*sin(i*.37)+(i%2?.114:-.114)
    ball(m.red,x,.047,z,.053,.008,.102,loop)
    ball(m.red,x,.047,z+.129,.045,.008,.039,loop)
  }
  batch(loop)
  const marks=[0,1].map(i=>{
    const g=group(i?-1.395:1.396,1.448,i?-6.953:-4.85,loop)
    g.rotation.y=i?PI/2:-PI/2
    box(m.walnut,0,0,0,.57,.711,.056,.018,g)
    box(bronze,0,0,.033,.529,.653,.02,.008,g)
    box(m.red,0,0,.045,.491,.619,.017,0,g)
    const ink=flat(0xffcf82)
    ball(ink,0,0,.064,i?.156:.108,i?.156:.108,.011,g)
    if(i)ball(m.red,.061,.051,.077,.14,.144,.011,g)
    else for(let j=0;j<12;j++){
      const a=j*PI/6
      rod(ink,[.14*cos(a),.14*sin(a),.067],[.2*cos(a),.2*sin(a),.067],.016,.004,g)
    }
    batch(g)
    return ink
  })
  const prints=[1,2].map(i=>{
    const hand=group(i===1?-.58:.62,1.46,-9.431,loop)
    ball(silk,0,0,0,.084,.123,.01,hand)
    for(let j=-2;j<=2;j++)ball(silk,j*.043,.172-.011*j*j,0,.014,.108,.01,hand).rotation.z=-.056*j
    hand.rotation.z=(i-1.5)*.6
    return batch(hand)
  })
  let twinWasVisible=false,withdrawalAt=-Infinity
  return (s:Story,t:number)=>{
    const {branch:b,p,found}=s
    key.visible=p.level===0&&!found.has('key')&&!s.since('wind')
    thread.visible=p.level===1&&s.canTakeThread
    looseEarring.visible=s.gChanged
    spool.visible=s.act==='signal'&&found.has('thread')&&!found.has('bind')
    const upstairs=s.day===4,dropped=s.ending==='bad'
    bell.visible=p.level===1&&s.day<3||upstairs
    if(dropped){
      const fall=step(s.age,badEnding.fall,badEnding.impact)
      const bounce=step(s.age,badEnding.impact,badEnding.impact+.29)
      const roll=step(s.age,badEnding.fall-.12,badEnding.impact+.83)
      const height=.14+(upstairs?.46:.79)*(1-fall*fall)+.109*sin(PI*bounce)
      bell.position.set(upstairs?3.33:-4.89+.64*roll,rise*p.level+height,upstairs?4.54+.65*roll:-6.12+.45*roll)
      bell.rotation.set(.39*roll,0,-1.53*roll-.48*sin(PI*fall))
    }else{
      if(upstairs)bell.position.set(3.38,2*rise+.03,4.82)
      else bell.position.set(-4.42,rise+.862,-6.58)
      bell.rotation.set(0,0,s.cue.includes('ngắn')?.24*sin(t*19):0)
    }
    candlestick.visible=p.level===1
    flame.visible=b.flame>0
    flame.scale.y=1+.11*sin(t*18)
    flame.rotation.y=p.yaw
    blueLight.visible=flame.visible
    if(blueLight.visible)blueLight.intensity=2.67+.21*sin(t*18)
    for(const [i,shape] of silhouettes.entries()){
      shape.visible=flame.visible
      shape.scale.y=i?1.44-b.flame*.087:1
      shape.rotation.z=i?.09*sin(t*3):0
    }
    frame.visible=p.level===0&&s.act!=='welcome'
    reflection.model.visible=glassGlint.visible=s.canConfirmCook&&b.diningReady&&p.level===0&&!b.hunt
    const twinReady=s.doubles&&reflection.model.visible
    if(twinWasVisible&&s.cookRetreated)withdrawalAt=t
    const withdrawal=t-withdrawalAt
    twin.model.visible=twinReady||s.cookRetreated&&p.level===0&&withdrawal<.78
    twinWasVisible=twinReady
    if(reflection.model.visible){
      reflection.model.position.x=(b.cookX(true)-4.5)*.71+(p.x-4.5)*.041
      const tap=Math.pow(Math.max(0,cos(t*6.81)),4)
      reflectedArm.shoulder.rotation.set(1.06,0,.16)
      reflectedArm.elbow.rotation.x=.84+tap*.53
      reflectedArm.hand.rotation.x=-.3-tap*.27
      reflection.neck.rotation.set(-.19,.13,.04*sin(t))
      reflection.face.animate(t,0)
      glassGlint.position.x=reflection.model.position.x-.21
      glassGlint.position.y=-.082+tap*.12
      glassLight.opacity=.24+.43*tap
    }
    if(twin.model.visible){
      const x=b.cookX(false)
      const grip=twinReady?0:1-step(withdrawal,.15,.43)
      const retreat=twinReady?0:step(withdrawal,.14,.78)
      const z=-.54+(p.z>-.54?1:-1)*.17*grip-1.12*retreat
      twin.model.position.set(x,.024,z)
      twin.model.rotation.y=atan2(x-p.x,z-p.z)
      twin.arms[1].shoulder.rotation.set(.31+1.08*grip,0,.12)
      twin.arms[1].elbow.rotation.set(1.27-.96*grip,0,-.51)
      twin.neck.rotation.z=.16
      twin.face.animate(0,s.voice?.speaker.includes('sau lưng')?s.mouth:0)
    }
    elder.model.visible=feet.visible=p.level===0&&b.kitchen(s)
    if(elder.model.visible){
      elder.model.position.set(-3.09,.016,-2.18)
      elder.chest.rotation.x=-.38
      const turn=1-step(Math.hypot(p.x+3.09,p.z+2.18),1,3)
      elder.neck.rotation.set(.15,turn*2.86,.31)
      elder.face.animate(0,s.voice?.speaker.includes('trong bếp')?s.mouth:0)
    }
    loop.visible=b.loop
    marks.forEach((ink,i)=>ink.color.setHex(b.pressed===(i?'moon':'sun')?0x925343:0xffcf82))
    prints.forEach((hand,i)=>hand.visible=b.mistakes>i)
  }
}
