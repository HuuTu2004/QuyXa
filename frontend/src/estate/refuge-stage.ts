import * as T from 'three'
import {batch,flat,kit,lit,step} from '../graphics/craft.ts'
import type {Crew} from './crew.ts'
import {sacrifice} from './finale.ts'
import {elevation,inStudy,rise,studyX} from './layout.ts'
import type {Palette} from './materials.ts'
import {lowerWindowHeight,mimicAt,shelterPlaces} from './shelter.ts'
import type {Story} from './story.ts'

export function stageRefuge(scene:T.Scene,m:Palette){
  const {group,ball,rod,pipe,floor,box,mesh,panel}=kit(scene)
  const level=2*rise
  const wetSkin=lit(0xaba998,null,{specular:0x4a5252,shininess:28})
  const handShadow=lit(0x383b3f,null,{specular:0x626969,shininess:31})
  const yarn=flat(0xb04437)
  const wet=flat(0xade0dd,m.glow,{transparent:true,depthWrite:false,opacity:.38})
  const light=flat(0xdccaa0,m.glow,{transparent:true,depthWrite:false,opacity:0})
  const cold=flat(0x91a6cb,m.glow,{transparent:true,depthWrite:false,opacity:.52})
  const warm=flat(0xffcc81,m.glow,{transparent:true,depthWrite:false,opacity:.83})

  const start=new T.Vector3(4.22,level+1.47,9.53)
  const lower=shelterPlaces.lowerWindow
  const end=new T.Vector3(lower.x,elevation(lower)+lowerWindowHeight,lower.z)
  const segment=end.clone().sub(start)
  const cord=group(start.x,start.y,start.z)
  cord.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),segment.clone().normalize())
  const length=segment.length()
  for(const [strand,mat] of [m.linen,yarn].entries())
    pipe(mat,Array.from({length:46},(_,i)=>[.014*Math.cos(i+strand*Math.PI),-length*i/45,.014*Math.sin(i+strand*Math.PI)]),.012,cord,48)
  batch(cord)
  const knot=group(start.x,start.y,start.z-.026)
  pipe(yarn,[[0,-.09,0],[.07,-.037,-.05],[.05,.045,.019],[-.042,.024,.04],[-.037,-.056,-.037],[.041,-.081,-.087]],.017,knot,15)
  batch(knot)
  const diary=group(end.x,end.y,end.z)
  box(m.red,0,0,0,.223,.31,.062,.011,diary)
  box(m.linen,.009,0,.007,.187,.27,.05,.009,diary)
  for(const x of [-.042,.074])rod(yarn,[x,.155,0],[x,-.155,.015],.009,.009,diary)
  mesh(new T.TorusGeometry(.03,.008,6,14),m.gilt,0,-.179,.017,diary)
  batch(diary)

  const lowerBay=group(end.x,end.y,end.z-.08)
  box(m.wall,0,-.42,-.24,1.41,.82,.36,.025,lowerBay)
  box(m.ink,0,-.01,-.13,1.25,.73,.09,0,lowerBay)
  for(const x of [-.63,0,.63])box(m.walnut,x,-.007,-.06,.06,.79,.19,.007,lowerBay)
  for(const y of [-.39,.34])box(m.walnut,0,y,-.06,1.36,.061,.2,.006,lowerBay)
  for(const x of [-.51,.51])rod(m.edge,[x,-.52,-3.07],[x,-.38,-.14],.064,.051,lowerBay)
  batch(lowerBay)
  const replyLight=flat(0xe0b477,m.glow,{transparent:true,depthWrite:false,side:T.DoubleSide})
  const windowLight=panel(replyLight,0,.06,-.18,1.76,1.39,lowerBay)

  const fingers=group(end.x+.17,end.y-.035,end.z+.026)
  ball(wetSkin,.016,-.03,.017,.108,.062,.058,fingers)
  for(let i=0;i<4;i++){
    const x=-.071+i*.048,y=.092+(i%3)*.024
    pipe(wetSkin,[[x,-.019,.03],[x,y,.026],[x+.017,y+.038,-.083],[x+.026,y-.019,-.149]],.014,fingers,7)
    ball(m.linen,x+.025,y+.018,-.14,.013,.015,.017,fingers)
  }
  rod(handShadow,[-.015,-.296,.145],[.004,-.051,.052],.06,.049,fingers)
  batch(fingers)

  const reaching=group(studyX+.327,level+.09,2.36)
  ball(handShadow,-.041,.01,-.18,.128,.057,.135,reaching)
  rod(handShadow,[-.042,.011,-.49],[-.034,.014,-.18],.071,.082,reaching)
  for(let i=0;i<4;i++){
    const x=-.13+i*.06
    pipe(handShadow,[[x,-.003,-.21],[x+.023,.008,.034],[x+.035,-.027,.159-i*.018]],.023,reaching,6)
    ball(wetSkin,x+.037,-.023,.134-i*.018,.021,.012,.031,reaching)
  }
  batch(reaching)
  const ward=group(studyX,level+.032,2.78)
  box(m.gilt,0,0,0,1.16,.01,.032,.003,ward)
  for(const x of [-.51,.51])box(m.iron,x,.008,0,.037,.01,.072,0,ward)
  batch(ward)
  const coldFloor=floor(cold,studyX+.31,level+.037,2.41,1.41,.89)
  const lampFloor=floor(warm,studyX+.07,level+.039,2.72,2.13,2.04)
  const leaf=group(studyX+.742,level+.18,2.5)
  box(m.ink,-.742,1.06,0,1.485,2.12,.071,.007,leaf)
  for(let i=0;i<7;i++)box(i%2?m.edge:m.walnut,-.108-.212*i,1.06,.029,.2,2.09,.025,.006,leaf)
  for(const y of [.16,1.02,1.82])box(m.walnut,-.736,y,.049,1.414,.108,.053,.005,leaf)
  box(m.iron,-1.34,.985,.069,.111,.17,.013,.007,leaf)
  ball(m.gilt,-1.34,.983,.093,.041,.041,.035,leaf)
  batch(leaf)

  function oilLamp(){
    const lamp=group(0,0,0)
    const glass=flat(0xd9a94d,null,{transparent:true,opacity:.47,depthWrite:false})
    rod(m.gilt,[0,0,0],[0,.045,0],.107,.106,lamp)
    rod(m.iron,[0,.044,0],[0,.11,0],.106,.07,lamp)
    rod(glass,[0,.094,0],[0,.251,0],.068,.055,lamp)
    rod(m.gilt,[0,.249,0],[0,.273,0],.078,.059,lamp)
    for(const x of [-.052,.052])rod(m.iron,[x,.09,0],[x*.91,.247,0],.009,.009,lamp)
    pipe(m.iron,[[-.047,.27,0],[-.055,.319,0],[0,.347,0],[.055,.319,0],[.047,.27,0]],.008,lamp,10)
    ball(flat(0xffd278),0,.164,0,.026,.057,.026,lamp)
    return batch(lamp)
  }
  const lowLamp=oilLamp()
  const stand=group(5.34,level+.029,3.06)
  box(m.walnut,0,.102,0,.284,.192,.352,.012,stand)
  box(m.edge,0,.212,0,.328,.048,.383,.007,stand)
  batch(stand)
  const lamp=oilLamp()
  const wedgeShape=new T.Shape()
  wedgeShape.moveTo(-.14,0);wedgeShape.lineTo(.14,0);wedgeShape.lineTo(.14,.09);wedgeShape.closePath()
  const wedge=group(0,0,0)
  mesh(new T.ExtrudeGeometry(wedgeShape,{depth:.107,bevelEnabled:false}),m.edge,0,0,-.054,wedge)
  for(const z of [-.054,.053])rod(m.walnut,[.073,.016,z],[.12,.048,z],.003,.003,wedge)
  batch(wedge)

  const tracks=group(studyX-.14,level+.028,2.16)
  for(let i=0;i<5;i++)floor(wet,.21*(i%2),.002*i,-.25*i,.13,.3,tracks).rotation.z=.24*(i%2)
  batch(tracks)

  const spilled=group(studyX+.23,level+.039,2.94)
  for(let i=0;i<7;i++)floor(wet,Math.sin(i*1.1)*.33,.002*i,Math.cos(i*1.8)*.27,.34+.043*i,.18+.025*i,spilled)
  rod(m.iron,[-.34,.032,.2],[-.45,.06,.45],.035,.046,spilled)
  batch(spilled)

  const forkGlint=group(studyX+.27,level+.024,2.76)
  forkGlint.rotation.y=.67
  rod(m.gilt,[.08,.036,-.25],[0,.023,.056],.018,.025,forkGlint)
  for(let i=-1;i<=1;i++)rod(m.gilt,[i*.028,.025,.054],[i*.041,.049,.238],.013,.009,forkGlint)
  floor(light,.02,.009,.04,.74,1.03,forkGlint)
  batch(forkGlint)

  const way=[group(0,.036,0),group(0,rise+.032,0),group(0,level+.032,0)]
  floor(light,.022,0,8.52,1.71,3.42,way[0])
  floor(light,-1.036,.002,6.78,2.43,1.79,way[0])
  floor(light,-.335,.003,.74,1.37,1.91,way[1])
  floor(light,-2.24,0,-.61,2.62,1.06,way[1])
  floor(light,-2.84,0,6.68,1.58,1.57,way[2])
  floor(light,studyX-.11,0,2.98,1.16,1.4,way[2])
  for(const patches of way)batch(patches)

  return (s:Story,reduced:boolean,crew:Crew)=>{
    const {p,act,age}=s
    const inside=p.level===2&&inStudy(p.x,p.z)
    const body=s.shelter
    const signal=inside&&act==='signal'
    const rope=signal&&body.threadDropped
    knot.visible=signal&&s.found.has('bind')
    cord.visible=diary.visible=rope
    if(rope){
      const lowered=body.phase==='lowering'?step(body.stageAge,0,1.4):1
      cord.scale.y=Math.max(.065,lowered)
      diary.position.copy(start).addScaledVector(segment,lowered)
      diary.rotation.z=reduced?0:(1-lowered)*.24*Math.sin(age*9)+.06*Math.sin(age*3)
    }
    lowerBay.visible=signal
    const glow=body.replyGlow(age)
    windowLight.visible=signal&&glow>0
    replyLight.opacity=reduced&&glow>0?.61:glow
    fingers.visible=rope&&body.threadTaut
    fingers.position.y=end.y-.035+(reduced?0:.034*Math.sin(age*2.4))
    const counterfeit=signal&&body.falseSignal(s)||inside&&body.falseWater(s)
    reaching.visible=coldFloor.visible=counterfeit
    const reachAge=body.falseWater(s)?age:body.phase==='approaching'?body.stageAge:age-mimicAt
    reaching.position.z=2.38+(reduced?.12:.12*step(reachAge,0,.71))
    stand.visible=lowLamp.visible=signal&&(body.phase==='verified'||body.lampsOn)
    lampFloor.visible=signal&&body.lampsOn
    lowLamp.position.set(body.lampsOn?shelterPlaces.lowLamp.x:stand.position.x,
      level+(body.lampsOn?.039:.262),body.lampsOn?shelterPlaces.lowLamp.z:stand.position.z)
    leaf.visible=inside&&s.refuge&&s.day>=3&&s.day<=4
    const closed=body.phase==='quiet'&&!s.rescued?1:body.phase==='departing'?step(body.stageAge,0,.78):0
    leaf.rotation.y=-1.49*(1-closed)
    tracks.visible=inside&&!s.since('escape')&&(body.rescue==='stairs'||
      signal&&(body.phase==='threshold'||body.phase==='crossing'))
    ward.visible=inside&&s.refuge
    spilled.visible=inside&&s.found.has('spill')&&(act==='drink'||act==='watch')
    for(const [job,prop] of [['wedge',wedge],['lamp',lamp]] as const){
      const wedged=job==='wedge'&&p.level===2&&s.wedgeSet
      prop.visible=wedged||inside&&s.since('water')&&!s.since('escape')
      if(!prop.visible)continue
      if(wedged){
        prop.position.set(studyX-.48,level+.045,2.99)
        prop.rotation.y=.08
        continue
      }
      const carrier=body.carrier(job)
      const actor=carrier&&crew.actors[carrier==='phong'?1:0]
      const taking=actor&&act==='watch'&&actor.gesture===(job==='wedge'?'work':'jade')
      if(actor&&actor.alive&&actor.level===2&&(act!=='watch'||taking)){
        const side=.23,front=.29
        const testing=job==='wedge'&&taking&&actor.beat<1.26
        if(testing)prop.position.set(studyX-.48,level+.045,2.99)
        else prop.position.set(actor.x+side*Math.cos(actor.yaw)-front*Math.sin(actor.yaw),
          elevation(actor)+.93,actor.z-side*Math.sin(actor.yaw)-front*Math.cos(actor.yaw))
        prop.rotation.y=actor.yaw
      }else{
        const where=shelterPlaces[job]
        prop.position.set(where.x,level+(job==='lamp'?.18:.044),where.z)
        prop.rotation.y=job==='lamp'?.08:.42
      }
    }
    forkGlint.visible=inside&&s.feeding
    light.opacity=s.chasing?.44:s.feeding?.61*step(age,sacrifice.low-.07,sacrifice.low+.31):0
    for(const [floor,patches] of way.entries())patches.visible=s.chasing&&(p.level===floor||p.level===floor-1&&floor<2&&p.z<6)
  }
}
