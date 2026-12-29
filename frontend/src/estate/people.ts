import * as T from 'three'
import {actor} from '../graphics/cast.ts'
import {animateGuest} from '../graphics/companions.ts'
import {createVisage} from '../graphics/ghost.ts'
import {createParty} from '../graphics/party.ts'
import {batch,clamp,kit,lit,step} from '../graphics/craft.ts'
import {rise,elevation,study,studyX,studyScale} from './layout.ts'
import type {Props} from './objects.ts'
import type {Palette} from './materials.ts'
import type {Story} from './story.ts'
import {struggle} from './struggle.ts'
import {person,type Body} from './physics.ts'

const {sin,cos,atan2,hypot,PI}=Math
const names=['Nghiêm Ấu Bình','Lưu Thừa Phong','Bắc Đảo','Vương Vũ Ngưng','Tiết Quy Trạch','Nha Mạt']
const patio=[[-1.52,14.62],[-1.06,17.1],[2.382,13.94],[1.28,13.79],[1.13,16.31],[-1.64,15.61]]
const kitchen=[[-4.27,-1.821],[-3.22,-.45],[5.39,4.67],[3.42,4.74],[6.28,1.15],[3.04,.99]]

export function people(scene:T.Scene,camera:T.PerspectiveCamera,m:Palette,props:Props){
  const {put,group,mesh,box,rod,ball,floor}=kit(scene)
  const party=createParty(scene,.02)
  const groupShadows=[...patio,[.84,11.73],[1.39,11.53]].map(([x,z])=>{
    const o=floor(m.contact,x-.221,.027,z-.315,.91,1.47)
    o.rotation.z=-.69
    return o
  })
  const host=actor(9),girl=actor(6),old=actor(7)
  scene.add(host.model,girl.model,old.model)
  girl.model.scale.multiplyScalar(.71)
  host.model.position.set(.84,.013,11.73);girl.model.position.set(1.39,.023,11.53)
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
  floor(m.contact,0,.026,0,1.2,1.46,shade)
  const scarlet=lit(0x7b0e0c,null,{emissive:0x190201,side:T.DoubleSide})
  const skin=lit(0xa19483)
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
  const glass=rod(m.white,[0,-.287,-.495],[0,-.112,-.495],.081,.104,camera)
  const lucky=put(props.jewel.clone(),.182,-.172,-.471,camera)
  lucky.scale.setScalar(.565)
  const grip=group(0,0,0,camera)
  for(const side of [-1,1]){
    const arm=group(side*.263,-.199,-.436,grip)
    rod(m.green,[side*.176,.103,.471],[0,.003,.032],.096,.059,arm)
    ball(ash,0,.016,.038,.062,.046,.081,arm)
    for(let j=-2;j<3;j++)rod(ash,[.021*j,0,.03],[.023*j,-.025,-.092+.006*j*j],.014,.012,arm)
  }
  batch(grip)
  return (s:Story,t:number,dt:number,stride:number,solids:Body[])=>{
    const {p,act,age}=s
    const talk=s.voice?.speaker
    const mouth=s.mouth
    const departing=act==='bed'&&age<3.54
    groupShadows.forEach(shadow=>{shadow.visible=act==='welcome'})
    for(const a of [host,girl]){
      a.model.visible=p.level===0&&(act==='welcome'||departing)
      if(!a.model.visible)continue
      const away=departing?step(age,0,3.56):0
      a.model.position.z=(a===host?11.73:11.53)+away*7
      if(!departing)solids.push(person(0,a.model.position.x,a.model.position.z))
      a.model.rotation.y=departing?PI:atan2(a.model.position.x-p.x,a.model.position.z-p.z)
      animateGuest(a,t,t*7,away>0?1:0)
      a.face.animate(t,a===host&&talk==='Chủ nhà'?mouth:0)
    }
    const upstairs=s.since('safe')
    old.model.visible=blanket.visible=!s.carrying&&(!upstairs||!s.since('escape')&&!(act==='wait'&&age>5))&&p.level===(upstairs?2:1)
    if(old.model.visible){
      old.model.position.set(upstairs?bedside.x:-5.64,upstairs?rise*2+.327:rise+.764,upstairs?bedside.z:-5.191)
      old.model.rotation.set(PI/2.14,upstairs?-PI/2:PI,0,'YXZ')
      old.chest.rotation.x=-.142
      old.neck.rotation.set(-.496+.036*sin(t*2.17),-.18+.05*sin(t),0)
      old.face.animate(t,talk==='Bà lão'||talk==='Bà Vương'?mouth:0)
      blanket.position.copy(old.model.position)
      blanket.position.y+=.061+.011*sin(t*2.13)
      blanket.position.x-=upstairs?.56:0
      blanket.position.z-=upstairs?0:.56
      blanket.rotation.y=upstairs?PI/2:0
      blanket.scale.z=upstairs?studyScale:1
    }
    for(const [i,{body,rig}] of party.entries()){
      let [x,z]=act==='welcome'||act==='bed'?patio[i]:kitchen[i]
      let y=0,stride=0,face=atan2(x-p.x,z-p.z)
      body.visible=!s.since('switch')&&!((i===3&&s.day>=2)||(i===5&&s.since('second')))
      if(i===3&&s.day===1&&s.since('dinner')){x=-4.216;y=rise;z=-5.17;face=1.16}
      if(i===5&&act==='fork'){x=-3.48;y=rise;z=-5.71;face=.77}
      if(i===5&&act==='cook'&&age<2.5){
        x=-3.48+age*1.74;z=-5.71+step(age,0,1.18)*1.69;y=rise;stride=1;face=-2.02
      }
      if(i===1){
        body.visible=true
        if(s.night||act==='shutter'||act==='ascent'||act==='study'){x=3.67;y=rise;z=-2.84}
        if(s.since('study')){x=6.071;y=rise*2;z=3.64}
        if(act==='rescue'){x=-3.16;y=0;z=1.13}
        if(act==='grab'){z=3.48-step(age,.15,1.34)*2.85;x=studyX+.42;stride=age<1.34?.91:0}
        if(s.chasing&&s.companion){
          const pos=s.companion
          x=pos.x+.23;y=pos.y;z=pos.z;stride=.91;face=pos.yaw
        }else face=atan2(x-p.x,z-p.z)
        if(s.escaped||s.fatal)body.visible=false
      }
      if(act==='welcome'||act==='bed'&&p.z>=10){
        const looks=[2.96,-2.62,1.74,-2.12,.536,-.37]
        face=looks[i]
        if(i===1)face=atan2(x-p.x,z-p.z)
      }else if(y===0&&act!=='escape'){
        face=[3.01,2.176,-1.29,2.54,-2.4,-.75][i]
      }
      const d=hypot(x-p.x,z-p.z)
      body.visible=body.visible&&Math.abs(y-elevation(p))<2.25&&d>.37&&d<14.5
      if(!body.visible)continue
      if(!stride)solids.push(person(y===0?0:y===rise?1:2,x,z))
      body.position.set(x,y+.017,z);body.rotation.y=face
      animateGuest(rig,t+.9*i,t*7,stride)
      if(stride===0){
        const turn=atan2(x-p.x,z-p.z)-face
        const attention=talk===names[i]||d<1.7?.68:.17
        rig.neck.rotation.y+=clamp(atan2(sin(turn),cos(turn))*attention,-.69,.69)
        rig.chest.rotation.z=.045*sin(i*2.33)+.018*sin(t*.79)
        rig.arms[i%2].elbow.rotation.x+=.38+.54*(i%3)
        rig.arms[i%2].elbow.rotation.z=(i%2?1:-1)*.35
        if(i===0||i===3)rig.arms[0].shoulder.rotation.x+=.48
      }
      rig.face.animate(t,talk===names[i]?mouth:0)
      rig.neck.rotation.x=-.05+.042*cos(t+i)
      if(i===1&&act==='grab'){
        rig.arms[0].shoulder.rotation.x=1.67;rig.arms[1].shoulder.rotation.x=1.38
      }
    }
    const cut=s.closed||act==='wind'
    shade.visible=s.fatal||cut||act==='grab'||act==='arrival'||act==='offer'||act==='wait'||s.chasing
    const f=s.death
    for(const arm of arms)arm.visible=!f
    if(f){
      const {reach,jerk,down,side,bite,tear,weak}=f
      // Solve the root transform from the head, so the dress stays down as
      // she first grabs the wrists, then leans her full weight over the player.
      const distance=1.37-.84*reach+.108*down-.092*jerk-.273*bite+.08*tear+.146*weak
      const target=camera.localToWorld(new T.Vector3(-.119*side+.031*Math.sin(s.deadTime*4),
        .077*reach-.052*down-.087*bite+.029*tear,-distance))
      const bend=Math.acos(clamp((target.y-elevation(p))/1.701,.09,.999))
      shade.rotation.set(bend,camera.rotation.y,0,'YXZ')
      shade.position.copy(target).sub(new T.Vector3(0,1.701,0).applyQuaternion(shade.quaternion))
      head.rotation.set(camera.rotation.x+.058-bend+.119*bite,.147*side,-.159+.41*side+.11*sin(t*4))
      scream(f.jaw,.12+.81*tear+.067*sin(t*5))
    }else if(shade.visible){
      const scare=act==='grab'
      const low=s.feeding||s.chasing&&age<6.7
      shade.rotation.set(0,0,0)
      if(scare){
        const distance=.42+1.06*(1-step(age,0,.55))+3*step(age,1.76,3.3)
        const dir=camera.getWorldDirection(new T.Vector3())
        shade.position.copy(camera.position).addScaledVector(dir,distance)
        shade.position.y-=1.74
      }else if(cut)shade.position.set(.84,rise,s.bladeZ)
      else if(s.chasing&&s.pursuer){
        const following=s.pursuer
        shade.position.set(following.x,following.y,following.z)
      }else shade.position.set(studyX,2*rise,2.04)
      shade.rotation.y=atan2(p.x-shade.position.x,p.z-shade.position.z)
      shade.position.y+=low?-.73:.044*sin(t*2)
      head.rotation.set(low?.96:scare?-.13:.275,.1*sin(t),scare?-.17:.26+.092*sin(t*.87))
      for(const [i,a] of arms.entries())a.rotation.x=-(scare?1.56:low?.66:.12)+.126*sin(t*2+i)
      scream(scare?.91:low?.47+.36*sin(t*6):.11,.36+.31*sin(t*2))
    }
    grapple(f,s.deadTime)
    carried.visible=act==='taste'||act==='feed'
    beef.visible=act==='taste';rice.visible=!beef.visible
    towel.visible=act==='care';glass.visible=act==='drink'
    lucky.visible=!f&&(s.chasing||s.escaped)
    grip.visible=s.carrying
    hand.visible=carried.visible||towel.visible||glass.visible||lucky.visible
    const h=.008*stride*sin(t*9)
    hand.position.y=h-.083
    carried.position.y=-.346+h
    towel.position.y=-.316+h
    glass.position.y=-.276+h
    lucky.position.y=-.218+h
    grip.position.y=-.079+h
    lucky.rotation.z+=(-.16+sin(t*3)*.126-lucky.rotation.z)*Math.min(1,dt*6)
  }
}
