import * as T from 'three'
import {batch,clamp,kit,lit,step} from '../graphics/craft.ts'
import type {Palette} from './materials.ts'
import type {DeathFrame} from './death.ts'

const up=new T.Vector3(0,1,0)
function connect(bone:T.Mesh,base:T.Vector3,tip:T.Vector3){
  const delta=tip.clone().sub(base)
  bone.position.copy(base).lerp(tip,.5)
  bone.scale.y=delta.length()
  bone.quaternion.setFromUnitVectors(up,delta.normalize())
}

// Wrist targets live in the player's view. The assailant's shoulders are in
// the world, so both elbows and sleeves must follow the fall in world space.
export function struggle(scene:T.Scene,camera:T.PerspectiveCamera,shade:T.Group,m:Palette,scarlet:T.Material,skin:T.Material){
  const {group,ball,rod,mesh}=kit(scene)
  const flesh=lit(0xa87556),nail=lit(0xd0aa95),blood=lit(0x650905,null,{shininess:49})
  const cuff=lit(0x35434c,m.linen.map)
  const rig=group(0,0,0)
  const wrists=[-1,1].map(side=>{
    const arm=group(0,0,0,camera)
    const hand=group(0,0,0,arm)
    rod(cuff,[side*.106,-.33,.24],[0,-.037,.005],.08,.046,hand)
    rod(m.ink,[side*.008,-.063,.023],[0,-.024,0],.054,.052,hand)
    rod(flesh,[0,-.027,.008],[0,.04,-.012],.038,.041,hand)
    ball(flesh,0,.056,-.018,.049,.067,.028,hand)
    for(let i=0;i<4;i++){
      const x=side*(i-1.5)*.021,tip=x*1.62
      const h=.165-.008*(i-1)**2
      const mid=[x*1.39,.123,-.044],end=[tip,h,-.062]
      rod(flesh,[x,.076,-.023],mid,.013,.011,hand)
      ball(flesh,mid[0],mid[1],mid[2],.011,.013,.01,hand)
      rod(flesh,mid,end,.011,.009,hand)
      ball(flesh,tip,h,-.062,.009,.009,.009,hand)
      ball(nail,tip,h-.005,-.053,.006,.009,.002,hand)
    }
    rod(flesh,[-side*.029,.038,-.018],[-side*.073,.063,-.046],.022,.014,hand)
    rod(flesh,[-side*.073,.063,-.046],[-side*.073,.094,-.063],.014,.009,hand)
    batch(hand)
    const claw=group(0,0,0,arm)
    ball(skin,side*.045,-.017,-.016,.041,.061,.035,claw)
    for(let i=0;i<4;i++){
      const y=.006-i*.021
      const knuckle=[side*.041,y,.035],joint=[-side*.003,y-.006,.057]
      rod(skin,[side*.064,y,-.018],knuckle,.012,.011,claw)
      rod(skin,knuckle,joint,.011,.009,claw)
      ball(skin,...knuckle as [number,number,number],.012,.012,.014,claw)
      rod(m.ink,joint,[-side*.042,y-.019,.042],.01,.001,claw)
    }
    rod(skin,[side*.032,.015,-.034],[-side*.031,.028,-.052],.021,.012,claw)
    batch(claw)
    const wounds=group(0,0,0,arm)
    for(let i=0;i<4;i++){
      rod(blood,[-side*.032,.014-.019*i,.029],[-side*.048,-.017-.02*i,.029],.005,.001,wounds)
      ball(blood,-side*.033,.007-i*.018,.027,.005,.009,.004,wounds)
    }
    batch(wounds)
    const sleeve=mesh(new T.CylinderGeometry(.098,.083,1,16),scarlet,0,0,0,rig)
    const bare=mesh(new T.CylinderGeometry(.033,.057,1,16),skin,0,0,0,rig)
    const elbow=ball(scarlet,0,0,0,.097,.107,.092,rig)
    return {side,arm,hand,claw,wounds,sleeve,bare,elbow}
  })
  return (f:DeathFrame|undefined,t:number)=>{
    rig.visible=!!f
    for(const {arm,side,hand,claw,wounds,sleeve,bare,elbow} of wrists){
      arm.visible=!!f
      if(!f)continue
      const {grip,reach,tear,down,bite,side:pull,weak}=f
      const widen=clamp(camera.aspect,.69,1.39)
      const limp=step(t,4.93,6.48)
      const resist=step(t,.15,.39)*(1-limp)*(.007*Math.sin(t*23+side)+.005*Math.cos(t*15))
      const struggle=side*pull>0?tear:.15*tear
      arm.position.set(side*widen*(.174+.046*down-.06*bite-.055*struggle)+resist,
        -.12-.43*(1-reach)-.091*down+resist-.23*limp+.039*struggle,.012*side-.39+.087*grip-.121*down-.047*struggle+resist)
      arm.rotation.z=side*(.26-.25*bite-.46*limp)+.1*pull
      hand.rotation.x=-.074+.26*tear-.52*weak+resist*9
      hand.rotation.y=side*(.16-.56*grip)
      claw.position.set(side*.13*(1-grip),.09*(1-grip),-.34*(1-grip))
      wounds.visible=f.wound>0
      const shoulder=shade.localToWorld(new T.Vector3(side*.189,1.425,0))
      const wrist=claw.localToWorld(new T.Vector3(side*.05,-.018,-.015))
      const joint=elbow.position.copy(shoulder).lerp(wrist,.54)
      const spread=Math.sqrt(Math.max(.006,.446**2-shoulder.distanceToSquared(wrist)*.25))
      joint.add(new T.Vector3(side*spread,.05+down*.09,-.063).applyQuaternion(camera.quaternion))
      connect(sleeve,shoulder,joint)
      connect(bare,joint,wrist)
    }
  }
}

