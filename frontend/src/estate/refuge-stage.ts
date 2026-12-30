import type * as T from 'three'
import {batch,flat,kit,lit,step} from '../graphics/craft.ts'
import {sacrifice,signalTiming,waterTiming} from './finale.ts'
import {inStudy,rise,studyX} from './layout.ts'
import type {Palette} from './materials.ts'
import type {Story} from './story.ts'

export function stageRefuge(scene:T.Scene,m:Palette){
  const {group,ball,rod,pipe,floor}=kit(scene)
  const level=2*rise
  const wetSkin=lit(0xaba998,null,{specular:0x4a5252,shininess:28})
  const handShadow=lit(0x444b49,null,{specular:0x343234})
  const yarn=flat(0x9c3028)
  const wet=flat(0xade0dd,m.glow,{transparent:true,depthWrite:false,opacity:.38})
  const light=flat(0xdccaa0,m.glow,{transparent:true,depthWrite:false,opacity:0})

  const endKnot=group(4.073,level+.695,9.53)
  pipe(yarn,[[0,0,0],[.02,.025,.02],[-.03,.076,.053],[-.078,.041,.086],[-.03,0,.178]],.014,endKnot,12)
  for(let i=0;i<5;i++)rod(m.linen,[.02*i-.045,.008,.028],[.045*i-.088,.012,-.094-i*.024],.008,.002,endKnot)
  batch(endKnot)

  const fingers=group(4.14,level+.665,9.66)
  ball(wetSkin,.016,-.03,.017,.108,.062,.058,fingers)
  for(let i=0;i<4;i++){
    const x=-.071+i*.048,y=.092+(i%3)*.024
    pipe(wetSkin,[[x,-.019,.03],[x,y,.026],[x+.017,y+.038,-.083],[x+.026,y-.019,-.149]],.014,fingers,7)
    ball(m.linen,x+.025,y+.018,-.14,.013,.015,.017,fingers)
  }
  rod(handShadow,[-.015,-.296,.145],[.004,-.051,.052],.06,.049,fingers)
  batch(fingers)

  const reaching=group(studyX+.44,level+.09,2.56)
  for(let i=0;i<4;i++){
    const x=-.13+i*.06
    pipe(handShadow,[[x,-.003,-.21],[x+.023,.008,.034],[x+.035,-.027,.159-i*.018]],.023,reaching,6)
    ball(wetSkin,x+.037,-.023,.134-i*.018,.021,.012,.031,reaching)
  }
  batch(reaching)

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

  return (s:Story,reduced:boolean)=>{
    const {p,act,age}=s
    const inside=p.level===2&&inStudy(p.x,p.z)
    const tied=s.found.has('bind')
    endKnot.visible=inside&&(act==='loss'&&age>(tied?signalTiming.answer:signalTiming.snap)||s.day===4)
    fingers.visible=inside&&act==='loss'&&tied&&age>=signalTiming.grip
    fingers.position.y=level+.665+(reduced?0:.075*step(age,signalTiming.grip,signalTiming.grip+.5))
    const here=inside&&act==='drink'&&age>=waterTiming.call&&!s.found.has('spill')
    reaching.visible=here
    reaching.position.z=2.51+(reduced?.17:.24*step(age,waterTiming.call,waterTiming.call+.72))
    spilled.visible=inside&&s.found.has('spill')&&(act==='drink'||act==='watch')
    forkGlint.visible=inside&&s.feeding
    light.opacity=s.chasing?.44:s.feeding?.61*step(age,sacrifice.low-.07,sacrifice.low+.31):0
    for(const [floor,patches] of way.entries())patches.visible=s.chasing&&(p.level===floor||p.level===floor-1&&floor<2&&p.z<6)
  }
}
