import * as T from 'three'
import {corpse} from '../graphics/crawler.ts'
import {actor} from '../graphics/cast.ts'
import {performanceFor,reachFor} from './acting.ts'
import {names,type Crew} from './crew.ts'
import {createVisage} from '../graphics/ghost.ts'
import {createParty} from '../graphics/party.ts'
import {batch,clamp,kit,lit,step} from '../graphics/craft.ts'
import {rise,elevation,study,studyX,studyScale} from './layout.ts'
import type {Props} from './objects.ts'
import type {Palette} from './materials.ts'
import type {Story} from './story.ts'
import {struggle} from './struggle.ts'
import {jadeGrip} from './jade-grip.ts'
import {supperScene} from './distress-scene.ts'
import {droppingMeal} from './distress.ts'
import {sacrifice} from './finale.ts'
import {gateLine} from './gate.ts'

const {sin,cos,atan2,hypot,PI}=Math
export function people(scene:T.Scene,camera:T.PerspectiveCamera,m:Palette,props:Props,crew:Crew,simple:boolean){
  const {put,group,mesh,box,rod,ball,floor,pipe}=kit(scene)
  const supper=supperScene(scene,m,simple,props.beef)
  const guests=createParty(scene,.02,simple)
  const party:{rig:ReturnType<typeof actor>;body:T.Object3D;shadow?:typeof guests[number]['shadow']}[]=[...guests]
  const host=actor(9,false,simple),girl=actor(6,false,simple),old=actor(7,false,simple)
  scene.add(host.model,girl.model,old.model)
  party.push({rig:host,body:host.model},{rig:girl,body:girl.model})
  const perform=party.map(({rig})=>performanceFor(rig))
  const groupShadows=new T.InstancedMesh(new T.PlaneGeometry(.92,1.375),m.contact,party.length)
  const shadowTransform=new T.Matrix4().makeRotationFromEuler(new T.Euler(-PI/2,0,-.69))
  groupShadows.count=0
  groupShadows.frustumCulled=false
  groupShadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(groupShadows)
  let guestShadows:T.InstancedMesh|undefined
  const guestShadowBounds=new T.Sphere()
  const shadowFrustum=new T.Frustum(),shadowProjection=new T.Matrix4()
  const guestShadowTransform=new T.Matrix4(),guestShadowRotation=new T.Euler(-PI/2,0,0,'YXZ')
  if(simple){
    const {geometry,material}=guests[0].shadow
    geometry.computeBoundingSphere()
    guestShadowBounds.radius=geometry.boundingSphere!.radius
    guestShadows=new T.InstancedMesh(geometry,material,guests.length)
    guestShadows.count=0
    guestShadows.frustumCulled=false
    guestShadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(guestShadows)
  }
  const right=party[1].rig.arms[1].hand
  const amulet=put(props.jewel.clone(),0,-.14,-.032,right)
  amulet.scale.setScalar(.49)
  const ladle=group(0,0,0)
  rod(m.edge,[0,-.094,0],[0,.483,0],.016,.019,ladle)
  ball(m.iron,0,.49,0,.061,.031,.069,ladle)
  batch(ladle)
  const bags=party[1].rig.arms.map(({hand,s})=>{
    const pack=group(0,0,0,hand)
    for(let j=0;j<(s===1?2:1);j++){
      const bag=group((.047+.047*j)*s,-.41,j*.216-.093,pack)
      box(j?m.green:m.linen,0,0,0,.241,.295,.179,.065,bag)
      box(j?m.linen:m.red,0,.007,0,.247,.039,.184,.012,bag)
      pipe(m.edge,[[-.086,.13,0],[-.029,.33,.041-.079*j],[.089,.137,0]],.016,bag)
    }
    return batch(pack)
  })
  const serving=put(props.beef.clone(),-.113,-.15,-.053,party[3].rig.arms[1].hand)
  serving.rotation.x=-.96
  const cookSpoon=group(0,-.076,-.025,party[0].rig.arms[1].hand)
  rod(m.edge,[0,0,0],[0,-.179,0],.009,.011,cookSpoon)
  ball(m.edge,0,-.195,0,.034,.054,.009,cookSpoon)
  pipe(m.red,[[.001,-.058,-.013],[.021,-.072,.007],[-.005,-.086,.012],[-.011,-.087,-.015],[-.036,-.037,-.018]],.005,cookSpoon)
  batch(cookSpoon)
  girl.model.scale.multiplyScalar(.71)
  const braids=group(0,0,0,girl.neck)
  const hair=lit(0x231918)
  for(const side of [-1,1]){
    ball(hair,side*.087,.057,.069,.048,.055,.058,braids)
    for(let j=0;j<6;j++)ball(hair,side*(.096+.015*sin(j*2)),.029-.023*j,.086,.025,.029,.027,braids)
    ball(m.red,.122*side,.042,.062,.025,.022,.044,braids)
    ball(m.red,.112*side,.079,.062,.024,.029,.038,braids)
  }
  batch(braids)
  const luggage=group(1.842,.036,11.339)
  const leather=lit(0x633121,m.boards.map)
  box(leather,0,.323,0,.434,.578,.267,.048,luggage)
  for(const s of [-1,1]){
    box(m.ink,.141*s,.324,0,.041,.59,.28,.012,luggage)
    box(m.gilt,.141*s,.433,.143,.054,.07,.016,.005,luggage)
    box(leather,0,.225,s*.141,.213,.164,.018,.008,luggage)
    rod(m.iron,[s*.092,.62,-.089],[s*.092,.813,-.089],.011,.011,luggage)
    for(const j of [-1,1])ball(m.ink,s*.165,.024,.09*j,.037,.041,.038,luggage)
  }
  pipe(m.ink,[[-.091,.78,-.09],[-.074,.837,-.09],[.074,.837,-.09],[.091,.78,-.09]],.018,luggage)
  batch(luggage)
  const hat=group(0,.155,0,host.neck)
  ball(m.linen,0,.015,0,.253,.024,.23,hat)
  ball(m.linen,0,.049,0,.134,.107,.145,hat)
  rod(m.red,[0,.029,0],[0,.063,0],.14,.135,hat)
  for(let j=0;j<9;j++)ball(m.red,.113+sin(j)*.043,.059+cos(j)*.04,-.1,.037,.031,.029,hat)
  ball(m.gilt,.117,.062,-.129,.025,.021,.023,hat)
  batch(hat)
  const grey=lit(0xa49985),ash=lit(0x726e64)
  const bun=group(0,0,0,old.neck)
  for(let j=-9;j<=9;j++){
    const a=j*.286
    ball(j%2?grey:ash,sin(a)*.091,.086+.033*cos(a),.106*cos(a),.021,.061,.029,bun)
  }
  ball(ash,0,.097,.142,.086,.073,.09,bun)
  ball(grey,0,.149,.039,.098,.052,.11,bun)
  batch(bun)
  const blanket=group(0,0,0)
  const quilt=lit(0x67847c,m.linen.map)
  box(quilt,0,0,0,.856,.366,1.369,.162,blanket)
  for(let i=-9;i<=9;i++){
    const f=i*.042
    const h=.133+Math.cos(f*4.34)*.033
    ball(quilt,f,h,.026,.052,.04,.594,blanket)
  }
  box(m.linen,0,.142,-.539,.828,.118,.234,.057,blanket)
  batch(blanket)
  const bedside=study(1.61,-14.05)
  const shade=group(0,0,0)
  const contact=floor(m.contact,0,.026,0,1.2,1.46,shade)
  const gaze=new T.Object3D()
  const scarlet=lit(0x7b0e0c,m.linen.map,{emissive:0x190201,side:T.DoubleSide})
  const skin=corpse()
  const grasp=group(0,0,0)
  grasp.rotation.y=PI/2
  rod(skin,[0,.017,-.32],[0,0,0],.045,.033,grasp)
  ball(skin,0,.003,.035,.049,.021,.064,grasp)
  rod(skin,[-.032,.005,.012],[-.073,0,.075],.019,.012,grasp)
  rod(skin,[-.073,0,.074],[-.076,-.007,.123],.012,.008,grasp)
  const fingertips=[0,1,2,3].map(i=>{
    const joint=group((i-1.5)*.022,.002,.078,grasp)
    const length=.096-.006*(i-1)**2
    joint.rotation.y=(i-1.5)*.108
    rod(skin,[0,-.002,-.016],[0,.012,.052],.014,.012,joint)
    ball(skin,0,.012,.052,.012,.012,.014,joint)
    rod(skin,[0,.012,.052],[0,.001,length],.012,.009,joint)
    ball(skin,0,.001,length,.009,.009,.011,joint)
    rod(m.ink,[0,.005,length-.004],[0,-.011,length+.054],.008,.0007,joint)
    return batch(joint)
  })
  const gown=group(0,0,0,shade)
  const dress=new T.CylinderGeometry(.168,.443,1.18,48,13,true)
  const v=dress.getAttribute('position')
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i),y=v.getY(i),a=atan2(x,z)
    const f=1+(.071-.06*y)*sin(a*12+y*.57)-.29*Math.exp(-((y-.29)**2)/.036)
    v.setXYZ(i,x*f,y+.036*sin(a*9)*(.59-y),z*f*.81)
  }
  dress.computeVertexNormals()
  mesh(dress,scarlet,0,.68,0,gown)
  ball(scarlet,0,1.32,0,.224,.273,.165,gown)
  rod(skin,[0,1.42,0],[0,1.666,0],.067,.071,gown)
  for(const side of [-1,1]){
    const x=side*.125,z=side*.059
    rod(skin,[x,.052,z],[x,.29,z],.039,.056,gown)
    ball(skin,x,.049,z+.058,.053,.042,.116,gown)
    for(let i=0;i<5;i++){
      ball(skin,x+side*(i-2)*.02,.036,z+.164-i*.008,.014,.017,.038-i*.003,gown)
    }
  }
  batch(gown)
  const arms=[-1,1].map(s=>{
    const g=group(s*.187,1.436,0,shade)
    rod(scarlet,[0,0,0],[s*.104,-.49,.086],.091,.117,g)
    rod(skin,[s*.104,-.471,.086],[s*.147,-.858,.211],.06,.036,g)
    ball(skin,s*.144,-.91,.23,.05,.088,.037,g)
    for(let j=-2;j<=2;j++){
      const x=s*.144+j*.022
      rod(skin,[x,-.952,.227],[x+j*.006,-1.092+.009*j*j,.269],.012,.007,g)
      rod(m.ink,[x+j*.006,-1.092+.009*j*j,.269],[x+j*.006,-1.119+.009*j*j,.31],.009,.001,g)
    }
    return batch(g)
  })
  const head=group(0,1.701,0,shade)
  head.scale.setScalar(.89)
  const scream=createVisage(head)
  const grapple=struggle(scene,camera,shade,m,scarlet,skin)
  const palm=lit(0xbc9076),hand=group(0,0,0,camera)
  for(const s of [-1,1]){
    const side=group(s*.235,-.244,-.46,hand)
    rod(m.ink,[s*.179,-.135,.51],[s*.027,-.022,.051],.084,.056,side)
    rod(palm,[s*.033,-.023,.079],[0,0,-.044],.049,.044,side)
    ball(palm,0,0,-.031,.052,.041,.088,side)
    for(let j=0;j<4;j++)ball(palm,-s*.023,.018,-.114+.024*j,.034,.027,.015,side)
    ball(palm,-s*.029,.053,-.049,.027,.043,.021,side)
  }
  batch(hand)
  const carried=group(0,-.242,-.514,camera)
  const beef=put(props.beef.clone(),0,0,0,carried)
  const rice=put(props.plain.clone(),0,0,0,carried)
  carried.scale.setScalar(1.204)
  const towel=box(m.white,0,-.239,-.512,.453,.11,.191,.039,camera)
  const glass=group(0,0,-.495,camera)
  const porcelain=lit(0xdedbd2,null,{side:T.DoubleSide})
  mesh(new T.CylinderGeometry(.104,.081,.175,18,1,true),porcelain,0,-.2,0,glass)
  mesh(new T.TorusGeometry(.102,.0045,5,20),m.white,0,-.112,0,glass).rotation.x=PI/2
  rod(m.white,[0,-.286,0],[0,-.273,0],.081,.084,glass)
  const water=rod(lit(0x7a9b9c,null,{specular:0xc0eceb,shininess:65}),[0,-.004,0],[0,0,0],.094,.094,glass)
  let lucky:ReturnType<typeof jadeGrip>|undefined
  const grip=group(0,0,0,camera)
  for(const side of [-1,1]){
    const arm=group(side*.263,-.199,-.436,grip)
    rod(m.green,[side*.176,.103,.471],[0,.003,.032],.096,.059,arm)
    ball(ash,0,.016,.038,.062,.046,.081,arm)
    for(let j=-2;j<3;j++)rod(ash,[.021*j,0,.03],[.023*j,-.025,-.092+.006*j*j],.014,.012,arm)
  }
  batch(grip)
  // The grab at the study is from behind. Keep the view of the rescuing
  // hand and the red stone clear, unlike the head-on fatal attack.
  const claw=group(0,0,0,camera)
  rod(scarlet,[-.66,-.34,.28],[-.432,-.18,-.072],.142,.105,claw)
  rod(skin,[-.452,-.188,-.048],[-.214,-.134,-.306],.064,.047,claw)
  ball(skin,-.19,-.14,-.34,.077,.049,.086,claw)
  for(let i=0;i<4;i++){
    const z=-.393+.032*i,x=-.053-.005*i*i
    rod(skin,[-.17,-.14,z],[x,-.15,z-.023],.018,.013,claw)
    rod(skin,[x,-.15,z-.023],[x+.023,-.207,z-.009],.014,.009,claw)
    rod(m.ink,[x+.023,-.207,z-.009],[x+.023,-.232,z],.009,.001,claw)
  }
  batch(claw)
  const help=group(0,0,0,camera)
  rod(m.green,[.151,-.266,.408],[.031,-.065,.128],.088,.057,help)
  rod(m.ink,[.031,-.066,.127],[.024,-.049,.084],.059,.053,help)
  rod(palm,[.024,-.051,.104],[0,0,-.043],.043,.046,help)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.021
    rod(palm,[x,-.026,-.041],[x-.011,.002,-.102],.014,.012,help)
    rod(palm,[x-.011,.002,-.102],[x-.023,.037,-.088],.013,.009,help)
  }
  rod(palm,[-.023,.015,.014],[-.051,.024,-.046],.021,.014,help)
  batch(help)
  const haze=group(0,0,0,camera)
  const vapour=m.haze.clone()
  vapour.color.set(0xfff8de)
  for(let i=0;i<9;i++){
    const w=.089+.071*cos(i)
    kit(haze).panel(vapour,.071*cos(i*7),.049*i,.044*sin(i*2),w,w*2.67)
  }
  batch(haze)
  function animate(s:Story,t:number,dt:number,stride:number){
    const {p,act,age}=s
    supper(s,t)
    const talk=s.voice?.speaker
    const mouth=s.mouth
    const hostess=crew.actors[6]
    luggage.visible=p.level===0&&crew.luggage
    if(luggage.visible){
      const wheeling=crew.walkingOut&&hostess.z>11.58
      luggage.position.set(wheeling?hostess.x+.43:1.842,.036,wheeling?hostess.z-.34:11.339)
      luggage.rotation.x=wheeling?.26:0
    }
    amulet.visible=crew.jade
    ladle.visible=crew.stirring&&p.level===0
    for(const bag of bags)bag.visible=crew.returning
    serving.visible=crew.actors[3].gesture==='bowl'&&!droppingMeal(s)
    cookSpoon.visible=crew.actors[0].alive&&(s.gChanged&&!s.since('wind')||act==='signal'&&s.shelter.approaching||s.day===4&&s.rescued)
    const upstairs=s.since('safe')
    const atDoor=act==='wait'||s.chasing&&age<3
    old.model.visible=blanket.visible=!s.carrying&&(!upstairs||!s.since('escape')||atDoor)&&p.level===(upstairs?2:1)
    if(old.model.visible){
      old.model.position.set(upstairs?bedside.x:-5.64,upstairs?rise*2+.327:rise+.764,upstairs?bedside.z:-5.191)
      const assist=atDoor?s.chasing?1:step(age,2.26,sacrifice.bend):0
      old.model.position.x+=assist*(studyX-.35-bedside.x)
      old.model.position.z+=assist*(2.87-bedside.z)
      old.model.position.y-=assist*.2
      old.model.rotation.set(PI/2.14,upstairs?-PI/2:PI,0,'YXZ')
      old.chest.rotation.x=-.142
      const still=s.ending==='bad'
      const accepting=s.gChanged&&s.found.has('rice')&&(act==='evidence'||act==='switch')&&age<2.44||act==='watch'&&age<1.98
      const refusal=act==='plain'&&(age<2.91||s.found.has('force'))
      if(still)old.neck.rotation.set(-.496+.13*step(age,0,1.6),.32*step(age,0,1.7),0)
      else old.neck.rotation.set(-.496+.036*sin(t*2.17)+(accepting?.13*sin(age*5):0),
        -.18+.05*sin(t)+(refusal?.31*sin(age*6):0),0)
      if(!upstairs&&s.distressAlarm){
        // Her gaze stays at the bars as Vũ Ngưng and the bowl fall away.
        old.neck.rotation.y=-1.04
        old.neck.rotation.z=-.11
      }
      const tapping=still?0:s.shelter.waterKnock(s)
      if(act==='drink')old.neck.rotation.z=-.082-.034*sin(t*4.19)
      old.arms[1].shoulder.rotation.set(.16+.23*tapping,0,-.1-.28*tapping)
      old.arms[1].elbow.rotation.set(.42+.57*tapping,0,-.22)
      old.arms[1].hand.rotation.x=.1-.55*tapping
      old.face.animate(still?0:t,talk==='Bà lão'||talk==='Bà Vương'?mouth:0)
      blanket.position.copy(old.model.position)
      blanket.position.y+=.061+(s.ending==='bad'?0:.011*sin(t*2.13))
      if(atDoor)blanket.position.set(bedside.x,2*rise+.384,bedside.z)
      blanket.position.x-=upstairs?.56:0
      blanket.position.z-=upstairs?0:.56
      if(s.distressAlarm){
        const uncovered=act==='window'?1-step(age,.1,1.18):1
        blanket.position.z-=.24*uncovered
        blanket.position.x+=.116*uncovered
      }
      blanket.rotation.y=upstairs?PI/2:0
      blanket.scale.z=upstairs?studyScale:1
    }
    const playerHeight=elevation(p)
    let shadowCount=0,guestShadowCount=0
    if(guestShadows){
      camera.updateWorldMatrix(true,false)
      shadowProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      shadowFrustum.setFromProjectionMatrix(shadowProjection,camera.coordinateSystem,camera.reversedDepth)
    }
    for(const [i,{body,shadow}] of party.entries()){
      const a=crew.actors[i],y=elevation(a),d=hypot(a.x-p.x,a.z-p.z)
      const visible=a.alive&&Math.abs(y-playerHeight)<2.37&&d>.29&&d<16.6
      const stillHere=s.ending!=='bad'||age<3.25+i*.22
      body.visible=visible&&(!s.fatal||i!==1)&&stillHere
      if(!body.visible)continue
      body.position.set(a.x,y+.017,a.z)
      body.rotation.y=a.yaw
      const outside=a.level===0&&a.z>10
      if(outside)groupShadows.setMatrixAt(shadowCount++,shadowTransform.setPosition(a.x-.19,y+.027,a.z-.31))
      if(guestShadows&&shadow){
        // The party's original foot shadows share texture and geometry.
        // Keep the offset garden shadows above as a separate effect.
        shadow.visible=!outside
        if(outside){
          guestShadowBounds.center.set(a.x,body.position.y+shadow.position.y,a.z)
          if(shadowFrustum.intersectsSphere(guestShadowBounds)){
            guestShadowRotation.y=a.yaw
            guestShadowTransform.makeRotationFromEuler(guestShadowRotation).setPosition(guestShadowBounds.center)
            guestShadows.setMatrixAt(guestShadowCount++,guestShadowTransform)
          }
        }
      }
      perform[i](a,t,dt,talk===names[i]?mouth:0,talk===names[i])
    }
    groupShadows.visible=shadowCount>0
    groupShadows.count=shadowCount
    if(shadowCount)groupShadows.instanceMatrix.needsUpdate=true
    if(guestShadows){
      guestShadows.visible=guestShadowCount>0
      guestShadows.count=guestShadowCount
      if(guestShadowCount)guestShadows.instanceMatrix.needsUpdate=true
    }
    if(ladle.visible){
      const handle=right.localToWorld(new T.Vector3(0,-.092,0))
      const scoop=new T.Vector3(-5.3+.104*sin(t*4.32),1.229,2.79+.092*cos(t*4.32))
      ladle.position.copy(handle)
      ladle.scale.y=handle.distanceTo(scoop)/.49
      ladle.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),scoop.sub(handle).normalize())
    }
    if(s.act==='dinner'&&crew.actors[0].stride<.11){
      const cook=party[0].rig
      reachFor(cook,1,new T.Vector3(-4.02+.069*sin(t*4),1.058,3.24+.038*cos(t*4)),.95)
      reachFor(cook,0,new T.Vector3(-4.25,1.056,3.24),.9)
    }
    const {watcher,intruder,hunt,silhouette}=s.branch
    const looming=silhouette&&p.level===1&&!s.closed&&p.z> -14
    const visitor=s.rooms.visitorZ
    const extension=s.rooms.reach
    grasp.visible=extension>0&&visitor!==undefined
    if(grasp.visible){
      grasp.position.set(1.225+extension*.349,rise+.047,visitor!+.018*sin(t*4))
      for(const [i,joint] of fingertips.entries())joint.rotation.x=.065*sin(i*1.8+t*8)
    }
    const cut=s.closed||act==='wind'
    const behindWard=act==='transfer'&&s.gate!==undefined&&s.gate.age<3.18
    shade.visible=s.fatal||visitor!==undefined||!!hunt?.position||!!intruder||watcher!==undefined||looming||cut||act==='grab'||act==='arrival'||act==='offer'||act==='wait'||s.chasing||behindWard
    claw.visible=act==='grab'&&age<2.15
    const rescuing=act==='grab'
    const reach=rescuing?step(age,.57,1.08)*(1-step(age,2.28,2.78)):0
    help.visible=reach>.01
    haze.visible=rescuing&&age>1.33&&age<2.32
    if(haze.visible){
      const clear=step(age,1.33,2.32)
      haze.position.set(-.186+.041*sin(age*8),-.19+clear*.37,-.41)
      vapour.opacity=.78*sin(PI*clear)
    }
    if(help.visible){
      help.position.set(.163+.16*(1-reach),-.113-.3*(1-reach),-.374)
      reachFor(party[1].rig,0,help.localToWorld(new T.Vector3(0,.022,-.068)),reach)
    }
    if(claw.visible){
      const grip=step(age,0,.44)*(1-step(age,1.58,2.15))
      claw.position.set(-.61*(1-grip),-.19*(1-grip)+.01*sin(t*29),.021*sin(t*6))
    }
    if(rescuing){
      const press=step(age,.61,1.35)*(1-step(age,1.61,2.14))
      reachFor(party[1].rig,1,camera.localToWorld(new T.Vector3(-.175,.092-.169*press,-.376)),reach)
    }
    if(amulet.visible){
      amulet.position.set(0,-.111,-.027)
      amulet.quaternion.copy(right.getWorldQuaternion(new T.Quaternion()).invert())
      amulet.rotateY(rescuing?camera.rotation.y:crew.friend.yaw)
      amulet.rotateZ(.12*sin(t*5))
    }
    const f=s.death
    contact.visible=!intruder
    for(const arm of arms)arm.visible=!f
    if(f){
      const {reach,jerk,down,side,bite,tear,weak}=f
      // Solve the root transform from the head, so the dress stays down as
      // she first grabs the wrists, then leans her full weight over the player.
      const distance=1.37-.84*reach+.108*down-.092*jerk-.224*bite+.08*tear+.146*weak
      const target=camera.localToWorld(new T.Vector3(-.124*side+.031*Math.sin(s.deadTime*4),
        .075*reach-.024*down+.086*bite-.027*tear,-distance))
      const bend=Math.acos(clamp((target.y-elevation(p))/1.701,.09,.999))
      shade.rotation.set(bend,camera.rotation.y,0,'YXZ')
      shade.position.copy(target).sub(new T.Vector3(0,1.701,0).applyQuaternion(shade.quaternion))
      head.rotation.set(camera.rotation.x+.058-bend+.119*bite,.147*side,-.159+.41*side+.11*sin(t*4))
      scream(f.jaw,.12+.81*tear+.067*sin(t*5))
    }else if(shade.visible){
      const scare=act==='grab'
      const stoop=act==='wait'?step(age,sacrifice.bend,sacrifice.low):s.chasing?1-step(age,5.71,6.7):0
      shade.rotation.set(0,0,0)
      if(intruder){
        shade.position.set(6.46,rise+.88,s.branch.intruderZ+1.01)
      }else if(hunt?.position){
        const q=hunt.position
        shade.position.set(q.x,q.y,q.z)
      }else if(visitor!==undefined){
        shade.position.set(1.02,rise,visitor)
      }else if(watcher!==undefined||looming&&!cut){
        shade.position.set(0,rise,watcher??p.z-5.8)
      }else if(scare){
        shade.position.set(studyX-.22,2*rise,p.z-.77-step(age,1.65,3.12)*2.12)
      }else if(cut)shade.position.set(.84,rise,s.bladeZ)
      else if(behindWard)shade.position.set(.96,0,gateLine-.63-.9*step(s.gate!.age,1.6,3.18))
      else if(s.chasing&&s.pursuer){
        const following=s.pursuer
        shade.position.set(following.x,following.y,following.z)
      }else shade.position.set(studyX,2*rise,2.04)
      shade.rotation.y=atan2(p.x-shade.position.x,p.z-shade.position.z)
      if(act==='wait'&&age>=sacrifice.bend)shade.rotation.y-=.94*stoop
      shade.rotation.x=.56*stoop
      shade.position.y+=-.53*stoop+.012*(1+sin(t*2))
      head.rotation.set(scare?-.13:.275+.46*stoop,.1*sin(t),scare?-.17:.26+.092*sin(t*.87))
      for(const [i,a] of arms.entries())a.rotation.x=-(scare?1.56:.12+.54*stoop)+.126*sin(t*2+i)
      if(behindWard)arms[0].rotation.x=-1.17+.72*step(s.gate!.age,.45,2.68)
      if(s.jadeRecoil>0){head.rotation.y+=.51*s.jadeRecoil;head.rotation.z-=.28*s.jadeRecoil}
      if(intruder){
        const riseUp=step(10-intruder,0,5)
        shade.rotation.set(1.46-.148*riseUp,-PI/2,0,'YXZ')
        head.getWorldPosition(gaze.position)
        gaze.lookAt(camera.position)
        head.quaternion.copy(shade.quaternion).invert().multiply(gaze.quaternion)
        head.rotateZ(-.31+.19*riseUp)
        arms[0].rotation.x=.51
        arms[1].rotation.x=.49+.34*riseUp
      }
      scream(intruder?.18+.68*step(10-intruder,1,8):scare?.91:.11+stoop*(.36+.36*sin(t*6)),.36+.31*sin(t*2))
    }
    grapple(f,s.deadTime)
    carried.visible=!s.ending&&(act==='taste'||act==='feed')
    beef.visible=act==='taste';rice.visible=!beef.visible
    const wiping=s.distress&&act==='window'&&age<.84
    towel.visible=(act==='care'||wiping)&&!s.ending;glass.visible=act==='drink'&&!s.ending
    grip.visible=s.carrying&&(!rescuing||age<.52)
    hand.visible=!s.rooms.view&&(carried.visible||towel.visible||glass.visible)
    const h=.008*stride*sin(t*9)
    hand.position.y=h-.083
    carried.position.y=-.346+h
    towel.position.y=-.316+h+(wiping?.13*sin(PI*age/.84):0)
    const drained=s.found.has('spill')
    const hit=s.branch.spilledAt===undefined?0:s.age-s.branch.spilledAt
    const tilt=t!==0&&act==='drink'&&drained&&hit>0&&hit<.62?sin(PI*step(hit,0,.62)):0
    glass.rotation.z=-.68*tilt
    glass.position.y=-.234+h-.13*tilt
    water.position.y=drained?-.25:-.133
    water.scale.set(drained?.88:1,1,drained?.88:1)
    grip.position.y=-.079+h
    if(s.day===5)lucky??=jadeGrip(camera,props.jewel.clone())
    if(lucky){
      const recoil=s.jadeRecoil
      lucky.jewel.visible=!(recoil>0)
      lucky.hand.visible=!f&&(s.chasing||s.act==='transfer'||recoil>0)
      if(lucky.hand.visible){
        lucky.hand.position.set(.235+.01*stride*sin(t*4),-.253+h+.13*recoil,-.49-.24*recoil)
        lucky.hand.rotation.set(.08,-.125,-.29+sin(t*3)*.09*stride)
        lucky.pose(.35+stride*.08*sin(t*5)-.28*recoil,stride*.085*sin(t*4),stride*.053*cos(t*4))
      }
    }
  }
  return {animate,shade}
}
