import * as T from 'three'
import {batch,flat,kit,lerp,lit,step} from '../graphics/craft.ts'
import {canvasMap} from '../graphics/textures.ts'
import {glow} from '../intro/bus/geometry.ts'
import type {BusMaterials} from '../intro/bus/materials.ts'
import type {actor} from '../graphics/cast.ts'
import {coachSound,seatKnockPattern,trueRide} from './finale.ts'
import {jadeGrip,playerHand} from './jade-grip.ts'

const {PI}=Math
type Passenger=ReturnType<typeof actor>
type Arm=Passenger['arms'][number]

export function coachEntrance(scene:T.Scene,m:BusMaterials){
  const {group,box,panel,rod}=kit(scene,true)
  const bronze=lit(0x826948),steel=lit(0x343e38),rubber=lit(0x1f2624)
  box(steel,1.366,1.13,-2.104,.09,2.1,.081)
  box(steel,1.366,1.13,-.982,.09,2.1,.081)
  box(steel,1.298,.083,-1.55,.272,.104,1.11,.01)
  box(bronze,1.269,2.146,-1.55,.118,.061,1.14,.012)
  const hinges=[-1,1].map(side=>{
    const leaf=group(1.369,0,-1.55+side*.548)
    const z=-side*.27
    box(steel,0,.416,z,.065,.69,.536,.019,leaf)
    box(bronze,0,.761,z,.051,.061,.528,0,leaf)
    box(steel,0,1.986,z,.066,.08,.54,0,leaf)
    for(const edge of [-.258,.258])box(rubber,0,1.379,z+edge,.07,1.29,.046,0,leaf)
    panel(m.side,-.011,1.373,z,.506,1.2,leaf).rotation.y=-PI/2
    rod(bronze,[-.113,.875,z],[-.113,1.018,z],.016,.016,leaf)
    return batch(leaf)
  })
  const handle=group(1.21,1.312,-.846)
  rod(bronze,[0,-.014,-.02],[0,.155,-.095],.017,.014,handle)
  const knob=kit(handle,true).ball(lit(0xd9b37c),0,.159,-.096,.039,.031,.037)
  const latch=group(1.226,1.331,-.955)
  box(steel,1.252,1.331,-1.071,.114,.125,.394,.013)
  rod(bronze,[0,0,.069],[0,0,-.118],.024,.022,latch)
  box(lit(0xb28b53),0,0,.046,.052,.056,.06,.009,latch)
  box(steel,1.252,1.33,-1.295,.114,.117,.077,.011)
  const amber=new T.Color(0xe9b65a),red=new T.Color(0xe64425)
  const latchLamp=flat(amber)
  box(rubber,1.258,1.59,-.905,.072,.061,.108,.009)
  box(latchLamp,1.22,1.59,-.905,.008,.032,.058)
  const latchGlow=glow(scene,m.glow,[1.21,1.594,-.906],amber,.24,0)
  return (open:number,release:number,locking:number)=>{
    for(const [i,leaf] of hinges.entries())leaf.rotation.y=(i===0?-1:1)*open*1.52
    knob.position.y=lerp(.159,.083,locking)
    handle.rotation.x=-.52*locking
    latch.position.z=lerp(-.955,-1.196,locking)
    latchLamp.color.copy(amber).lerp(red,locking).multiplyScalar(.18+.82*Math.max(release,locking))
    latchGlow.material.color.copy(latchLamp.color)
    latchGlow.material.opacity=Math.max(release*.42,locking*.39)
  }
}

export function rearviewTrace(scene:T.Scene,scale:number){
  const map=canvasMap(352,138,(c,w,h)=>{
    const glass=c.createLinearGradient(0,0,0,h)
    glass.addColorStop(0,'#78909078');glass.addColorStop(.54,'#2f474cda');glass.addColorStop(1,'#131d1cf2')
    c.fillStyle=glass;c.fillRect(0,0,w,h)
    c.strokeStyle='#9fb1a053';c.lineWidth=3
    for(const x of [25,57,265,304,328]){
      c.beginPath();c.moveTo(x,23);c.lineTo((x-176)*1.28+176,122);c.stroke()
    }
    c.fillStyle='#111916'
    c.beginPath();c.moveTo(58,132);c.bezierCurveTo(56,103,80,94,106,90)
    c.bezierCurveTo(97,72,98,30,127,23);c.bezierCurveTo(170,14,172,56,168,94)
    c.bezierCurveTo(191,99,209,109,215,135);c.closePath();c.fill()
    c.fillStyle='#b3b2a7ab'
    c.beginPath();c.moveTo(140,42);c.bezierCurveTo(162,43,162,69,157,87)
    c.bezierCurveTo(152,92,145,88,142,77);c.bezierCurveTo(147,64,138,58,140,42);c.closePath();c.fill()
    c.shadowColor='#e6bd57';c.shadowBlur=9
    c.strokeStyle='#ffe6a5';c.lineWidth=4.2
    c.beginPath();c.ellipse(158,88,6,9,-.41,-.5,5.3);c.stroke()
    c.fillStyle='#fff1b6';c.beginPath();c.arc(155,96,2.6,0,PI*2);c.fill()
    c.shadowBlur=0
    c.strokeStyle='#b3d1c941';c.lineWidth=1.7
    for(let i=0;i<24;i++){
      const x=(i*137)%w,y=(i*67)%h
      c.beginPath();c.moveTo(x,y);c.lineTo(x-2,y+6+(i%5));c.stroke()
    }
  })
  const glass=kit(scene,true).panel(flat(0xffffff,map,{transparent:true,depthWrite:false,opacity:0}),-.054,1.91,-1.855,.348*scale,.128*scale)
  return (visibility:number)=>{
    glass.visible=visibility>.002
    glass.material.opacity=visibility
  }
}

export function rearSeatTrace(scene:T.Scene){
  const {group,box,pipe}=kit(scene,true)
  const seat=group(coachSound.rearSeat.x,.456,coachSound.rearSeat.z-.046)
  const leather=lit(0x302a28,null,{shininess:26,specular:0x625342})
  const seam=lit(0x685246)
  box(leather,0,.028,0,.744,.071,.419,.023,seat)
  pipe(seam,[[-.344,.063,-.15],[-.183,.065,-.165],[.02,.066,-.169],[.188,.064,-.164],[.344,.062,-.15]],.005,seat,14)
  const wet=flat(0xc6bf9f,null,{transparent:true,opacity:0,depthWrite:false})
  pipe(wet,[[-.193,.065,-.08],[-.089,.064,-.091],[.045,.065,-.077],[.173,.067,-.086]],.007,seat,14)
  return (visible:boolean,press:number)=>{
    seat.visible=visible
    seat.position.y=.447-.017*press
    seat.scale.y=1-.56*press
    wet.opacity=.39*press
  }
}

export function jadeInHand(camera:T.PerspectiveCamera,original:T.Group,m:BusMaterials){
  const jewel=original.clone()
  const materials=new Map<T.Material,T.MeshPhongMaterial>()
  let stone:T.MeshPhongMaterial|undefined
  jewel.traverse(part=>{
    if(!(part instanceof T.Mesh)||!(part.material instanceof T.MeshPhongMaterial))return
    const original=part.material
    let material=materials.get(original)
    if(!material){
      material=original.clone()
      material.map=original.map?.clone()??null
      materials.set(original,material)
      if(original.emissive.getHex()===0x410402)stone=material
    }
    part.geometry=part.geometry.clone()
    part.material=material
  })
  const {hand,wrist,pose}=jadeGrip(camera,jewel)
  const halo=glow(wrist,m.glow,[jewel.position.x,jewel.position.y,jewel.position.z+.011],0xff250d,.49,0)
  const red=new T.PointLight(0xff1609,0,2.25,1.68)
  red.position.copy(jewel.position).add(new T.Vector3(.006,.011,.088))
  wrist.add(red)
  return (show:number,heat:number,t:number,pulse=0)=>{
    hand.visible=show>.01
    hand.position.y=-.418+.177*show+.004*Math.sin(t*3)+.007*pulse
    hand.rotation.set(.08,-.125,-.29+.058*heat)
    pose(.19+.38*heat+.14*pulse+.034*Math.sin(t*3.7),-.092*heat+.037*pulse+.015*Math.sin(t*2.1),.07*heat)
    halo.material.opacity=heat*.76
    red.intensity=heat*.52
    stone?.emissive.setRGB(.066+heat*.76,.001+heat*.008,.0007+heat*.005)
  }
}

const up=new T.Vector3(0,1,0)
const upperArm=new T.Vector3(0,-.295,.006).normalize(),forearm=new T.Vector3(0,-1,0)
const targetLocal=new T.Vector3(),direction=new T.Vector3(),bend=new T.Vector3()
const upper=new T.Vector3(),lower=new T.Vector3(),rotation=new T.Quaternion()
function reach(arm:Arm,target:T.Vector3){
  const {s,shoulder,elbow}=arm
  shoulder.parent!.worldToLocal(targetLocal.copy(target))
  direction.subVectors(targetLocal,shoulder.position)
  const distance=Math.min(.549,Math.max(.12,direction.length()))
  direction.normalize()
  bend.set(s*.45,-1,.1)
  bend.addScaledVector(direction,-bend.dot(direction)).normalize()
  // Find the elbow in the plane defined by the shoulder, wrist and bend.
  const along=(.295**2-.256**2+distance**2)/(2*distance)
  upper.copy(direction).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,.295**2-along**2)))
  shoulder.quaternion.setFromUnitVectors(upperArm,bend.copy(upper).normalize())
  lower.copy(direction).multiplyScalar(distance).sub(upper)
  lower.applyQuaternion(rotation.copy(shoulder.quaternion).invert()).normalize()
  elbow.quaternion.setFromUnitVectors(forearm,lower)
}

function rest({arms}:Passenger){
  for(const {s,shoulder,elbow} of arms){
    shoulder.rotation.set(.44,0,.05*s)
    elbow.rotation.set(1.079,0,-s*.506)
  }
}

export function tornTicket(scene:T.Scene,partner:Passenger){
  const {group,mesh}=kit(scene,true)
  const halves=[-1,1].map(side=>{
    const map=canvasMap(256,240,(c,w,h)=>{
      c.fillStyle='#e7cea2';c.fillRect(0,0,w,h)
      c.strokeStyle='#854628';c.lineWidth=5
      c.strokeRect(10,12,w-20,h-24)
      c.textAlign='center';c.fillStyle='#5b2c20';c.font='700 43px sans-serif'
      c.fillText(side<0?'VÉ XE':'07',w/2,102)
      c.font='27px Georgia';c.fillText(side<0?'QUỶ XÁ':'01',w/2,160)
      for(let i=0;i<3;i++)c.fillRect(24,186+6*i,w-48,i===0?2:1)
    })
    const clip=new T.Shape()
    const seam=-side*.061
    const opposite=side*.065
    clip.moveTo(opposite,-.051)
    clip.lineTo(opposite,.051)
    clip.lineTo(seam,.051)
    for(let i=1;i<=12;i++)clip.lineTo(seam+Math.sin(i*4.7)*.0036,.051-i*.0085)
    clip.closePath()
    const geo=new T.ShapeGeometry(clip)
    const pos=geo.getAttribute('position'),uv=geo.getAttribute('uv')
    for(let i=0;i<uv.count;i++)uv.setXY(i,(pos.getX(i)+.065)/.13,(pos.getY(i)+.051)/.102)
    const root=group(0,0,0)
    mesh(geo,lit(0xffffff,map,{side:T.DoubleSide,emissive:0x292012,shininess:3}),0,0,0,root)
    return root
  })
  const left=new T.Vector3(),right=new T.Vector3()
  const seat=new T.Vector3(.576,1.155,1.62)
  return (age:number,visible:boolean)=>{
    rest(partner)
    const take=step(age,3.95,4.69),tear=step(age,trueRide.ticket-.045,trueRide.ticket+.47)
    const set=step(age,6.1,7.46)
    const drop=step(age,7.46,8.04)
    halves[0].visible=halves[1].visible=visible&&take>.31
    if(!halves[0].visible)return
    left.set(.557-.045*tear,1.107+.036*tear,1.88-.066*tear).lerp(seat,set)
    right.set(.573+.062*tear,1.101+.054*tear-.41*drop,1.91+.147*tear+.037*drop)
    halves[0].position.copy(left)
    halves[1].position.copy(right)
    halves[0].rotation.set(-.49-.43*set,-.63*(1-set),-.08+.25*tear)
    halves[1].rotation.set(-.5-.36*drop,-.63,.08-.23*tear)
    halves[1].visible=drop<.96
    if(age<8.04){
      left.y-=.053;left.z-=.047
      right.y-=.048;right.z-=.038
      reach(partner.arms[0],left)
      reach(partner.arms[1],right)
    }
  }
}

function wrapWrist(root:T.Object3D,material:T.Material,radius=.045){
  const {mesh,ball,pipe}=kit(root,true)
  for(let i=0;i<3;i++){
    const hoop=mesh(new T.TorusGeometry(radius,.0027,7,22),material,0,-.009+i*.008,0)
    hoop.rotation.x=PI/2-.12*i
    hoop.scale.y=.78
  }
  ball(material,radius*.66,.005,radius*.54,.006,.005,.005)
  pipe(material,[[radius*.66,.006,radius*.54],[radius*.88,.018,radius*.63],[radius*.85,.033,radius*.47]],.0022)
}

export function tiedThread(scene:T.Scene,cook:Passenger,partner:Passenger){
  const {group,ball,mesh,floor}=kit(scene,true)
  const silk=lit(0xa2140d,null,{emissive:0x6d1107,shininess:15})
  const gold=lit(0xe0ae53,null,{emissive:0x382403,shininess:38,specular:0xf9cb7b})
  const {hand:player,wrist,pose}=playerHand(scene)
  player.position.set(.01,.94,2.64)
  player.rotation.set(-1.51,.11,-.28)
  wrapWrist(wrist,silk,.033)
  const armA=cook.arms[1],armB=partner.arms[0]
  const rings=[armA,armB].map(arm=>{
    const loops=group(0,0,0,arm.hand)
    wrapWrist(loops,silk)
    return loops
  })
  const earring=group(0,-.044,0,rings[0])
  mesh(new T.TorusGeometry(.029,.007,10,32),gold,0,0,0,earring)
  ball(gold,0,-.026,0,.014,.017,.011,earring)
  const spoon=group(0,-.036,0,rings[0])
  const wood=lit(0xb87c4c,null,{emissive:0x381a0f,shininess:17,specular:0xe0af86})
  const spun=kit(spoon,true)
  spun.rod(wood,[0,.015,0],[0,-.067,0],.009,.006)
  spun.ball(wood,0,-.073,0,.024,.033,.009)
  for(const y of [-.043,-.049])spun.mesh(new T.TorusGeometry(.009,.0029,6,14),silk,0,y,0).rotation.x=PI/2
  const thread=Array.from({length:4},()=>mesh(new T.CylinderGeometry(.0037,.0037,1,7),silk,0,0,0))
  const segments=Array.from({length:5},()=>new T.Vector3())
  const under=new T.Vector3(coachSound.underSeat.x,coachSound.underSeat.y,coachSound.underSeat.z)
  const loose=mesh(new T.CylinderGeometry(.0029,.0029,1,7),silk,0,0,0)
  const puddleMap=canvasMap(96,128,(c,w,h)=>{
    const wet=c.createRadialGradient(w*.53,h*.51,2,w*.53,h*.51,w*.44)
    wet.addColorStop(0,'#050e10d9');wet.addColorStop(.62,'#142323c9');wet.addColorStop(.82,'#4160606b');wet.addColorStop(1,'#23333300')
    c.fillStyle=wet;c.fillRect(0,0,w,h)
  })
  const puddle=floor(flat(0xffffff,puddleMap,{transparent:true,depthWrite:false,opacity:.72}),under.x-.178,.014,under.z,.41,.59)
  const ripple=mesh(new T.TorusGeometry(.076,.002,5,22),flat(0x9ab8af,null,{transparent:true,opacity:0,depthWrite:false}),under.x-.178,.017,under.z)
  ripple.rotation.x=-PI/2
  const delta=new T.Vector3()
  const left=new T.Vector3(-.285,.947,2.359),right=new T.Vector3(.285,.947,2.359)
  function stretch(line:T.Mesh,a:T.Vector3,b:T.Vector3){
    delta.subVectors(b,a)
    line.position.copy(a).lerp(b,.5)
    line.scale.y=delta.length()
    line.quaternion.setFromUnitVectors(up,delta.normalize())
  }
  return (age:number,hidden:boolean,grip:number,usedStairs:boolean)=>{
    const visible=hidden&&age>=trueRide.thread-.65
    player.visible=visible
    for(const ring of rings)ring.visible=visible
    earring.visible=!usedStairs
    spoon.visible=usedStairs
    for(const line of thread)line.visible=visible
    const heard=visible&&age>=trueRide.knock
    puddle.visible=loose.visible=heard
    ripple.visible=false
    if(!visible){
      rest(cook)
      return
    }
    let tug=0
    for(const [offset,length] of seatKnockPattern){
      const since=age-trueRide.knock-offset
      tug=Math.max(tug,step(since,0,.08)*(1-step(since,length*.6,length+.36)))
      if(since>=0&&since<length+.22){
        ripple.visible=true
        ripple.scale.setScalar(.58+since*2.8)
        ripple.material.opacity=.46*(1-step(since,.04,length+.22))
      }
    }
    const tighten=step(age,trueRide.thread,trueRide.thread+1.63)
    pose(-.19+.12*tighten,.097*tighten,-.125*tighten)
    player.position.set(.01+.031*tug,.94+.07*grip-.053*tug,2.64-.036*grip)
    player.rotation.set(-1.51+.21*grip,.11,-.28+.053*tug)
    left.x=-.21-.1*tighten;right.x=.21+.1*tighten
    reach(armA,left);reach(armB,right)
    armA.hand.getWorldPosition(segments[0])
    wrist.getWorldPosition(segments[2])
    armB.hand.getWorldPosition(segments[4])
    segments[1].lerpVectors(segments[0],segments[2],.51)
    segments[3].lerpVectors(segments[2],segments[4],.49)
    segments[1].y-=.062*(1-tighten)+.014
    segments[3].y-=.061*(1-tighten)+.014
    for(const [i,line] of thread.entries())stretch(line,segments[i],segments[i+1])
    if(heard){
      under.y=coachSound.underSeat.y+.12*(1-tug)
      stretch(loose,segments[3],under)
    }
    earring.rotation.y=.32+.44*tighten+.37*tug
    spoon.rotation.set(.28+.37*tug,0,-.32-.24*tighten)
  }
}
