import * as T from 'three'
import {batch,flat,kit,lerp,lit,rand,step} from '../graphics/craft.ts'
import {radial} from '../graphics/textures.ts'
import {droppingMeal,supper} from './distress.ts'
import {elevation,rise} from './layout.ts'
import type {Palette} from './materials.ts'
import {elderDoor} from './rooms.ts'
import type {Story} from './story.ts'

const {PI,cos,sin,exp}=Math

export function supperScene(scene:T.Scene,m:Palette,simple:boolean,meal:T.Group){
  const {group,mesh,ball,floor,pipe}=kit(scene,simple)
  const r=rand(8037)
  const looseBowl=meal.clone()
  scene.add(looseBowl)
  const fragments=group(supper.bowl.x,rise+.03,supper.bowl.z)
  const ceramic=lit(0xe3d2b0,null,{shininess:46})
  const rim=lit(0x325064)
  const rice=lit(0xf2e5c7)
  const beef=lit(0x835248,m.plaster.map)
  const broth=lit(0x8f643d,null,{shininess:72,specular:0xc5a66f})

  const stain=new T.Shape()
  for(let i=0;i<=25;i++){
    const angle=i*2*PI/25,edge=.76+.13*r()
    const x=cos(angle)*edge*.44,z=sin(angle)*edge*.23
    if(i===0)stain.moveTo(x,z)
    else stain.lineTo(x,z)
  }
  stain.closePath()
  mesh(new T.ShapeGeometry(stain),broth,.035,.003,.075,fragments).rotation.set(-PI/2,0,-.14)
  for(let i=0;i<(simple?25:41);i++){
    const a=r()*2*PI,d=Math.sqrt(r())
    ball(rice,cos(a)*d*.48+.04,.009,sin(a)*d*.26+.073,.012,.006,.005,fragments).rotation.y=a
  }
  for(const [x,z,angle] of [[.034,.11,.44],[.29,.044,-.58]]){
    ball(beef,x,.018,z,.062,.021,.036,fragments).rotation.y=angle
  }
  const broken=new T.LatheGeometry([
    new T.Vector2(.005,.003),new T.Vector2(.073,.011),new T.Vector2(.113,.036),new T.Vector2(.177,.109)
  ],simple?12:20,.18,PI*1.36)
  const bowl=group(-.13,.073,-.07,fragments)
  mesh(broken,ceramic,0,0,0,bowl)
  mesh(new T.TorusGeometry(.175,.006,5,22,PI*1.35),rim,0,.106,0,bowl).rotation.set(PI/2,0,-.17)
  bowl.rotation.set(.94,.14,1.4)
  for(let i=0;i<8;i++){
    const chip=new T.Shape().moveTo(-.05,-.028).lineTo(.033,-.043).lineTo(.065,.019).lineTo(-.029,.032).closePath()
    const o=mesh(new T.ShapeGeometry(chip),i%3?ceramic:rim,.115+r()*.23,.015,-.05-r()*.37,fragments)
    o.rotation.set(-PI/2,0,r()*PI)
    o.scale.setScalar(.37+r()*.57)
  }
  batch(fragments)

  const spoon=group(supper.bowl.x+.37,rise+.047,supper.bowl.z-.18)
  const handle=lit(0xcdd5d5,null,{shininess:71,specular:0xf9ebd1})
  ball(handle,0,.007,-.027,.041,.01,.064,spoon)
  pipe(handle,[[0,.002,.028],[.014,.014,.085],[.02,.015,.207]],.009,spoon)
  batch(spoon)

  const doorwayGlow=flat(0xffbf70,radial([[0,'#ffffffad'],[.38,'#ffffff89'],[1,'#ffffff00']]),{
    transparent:true,depthWrite:false,blending:T.AdditiveBlending
  })
  const light=floor(doorwayGlow,-1.33,rise+.033,-4,2.65,1.31)
  const glazedMark=group(supper.window.x,rise+1.55,supper.window.z)
  const condensation=flat(0xb5c0c6,null,{transparent:true,opacity:.63,depthWrite:false})
  const wet=flat(0xd7d3bb,null,{transparent:true,opacity:.43,depthWrite:false})
  pipe(wet,[[0,-.58,.05],[0,-.33,.066],[0,.16,.031],[0,.4,0]],.011,glazedMark,14)
  for(let i=0;i<4;i++){
    ball(condensation,.006,.4-i*.062,.034,.009,.056,.019,glazedMark).rotation.x=.44
  }
  batch(glazedMark)

  return (s:Story,t:number)=>{
    const nearFloor=s.p.level===1||s.p.level===0&&elevation(s.p)>rise-1.5
    looseBowl.visible=nearFloor&&droppingMeal(s)
    if(looseBowl.visible){
      const fall=(s.age-supper.slip)/(supper.drop-supper.slip)
      looseBowl.position.set(
        lerp(supper.serving.x-.12,supper.bowl.x-.13,fall),
        rise+.08+1.03*(1-fall*fall),
        lerp(supper.serving.z-.1,supper.bowl.z-.07,fall)
      )
      looseBowl.rotation.set(.12+1.19*fall,.6*fall,-.16-.98*fall)
    }
    const active=s.distressAlarm&&nearFloor
    fragments.visible=spoon.visible=glazedMark.visible=light.visible=active
    if(!active)return

    const open=s.rooms.ajar.has(elderDoor)
    light.scale.x=open?1:.19
    light.position.x=open?-1.33:-1.49
    const investigated=s.found.has('droppedBowl')||s.found.has('vuNgung')||s.found.has('bedWindow')
    const impact=s.act==='towel'&&!investigated?s.age-supper.drop:10
    const dim=t&&impact<1.18?(1-step(impact,.04,1.18))*(.5+.5*sin(impact*22)):0
    doorwayGlow.opacity=(open?.75:.86)-.32*dim

    const bounce=t?exp(-5.7*Math.max(0,impact)):0
    spoon.rotation.set(.08*sin(31*impact)*bounce,-.91-.31*bounce,.12*sin(28*impact)*bounce)
    spoon.position.y=rise+.046+.041*bounce*Math.abs(sin(24*impact))
  }
}
