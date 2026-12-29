import * as T from 'three'
import {batch,clamp,kit,lit,step} from '../graphics/craft.ts'
import type {Palette} from './materials.ts'
import type {DeathFrame} from '../core/death.ts'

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
  const {group,ball,rod,mesh,pipe}=kit(scene)
  const flesh=lit(0xa87556,m.linen.map),crease=lit(0x774334),nail=lit(0xd0aa95),blood=lit(0x650905,null,{shininess:49})
  const cuff=lit(0x35434c,m.linen.map)
  const rig=group(0,0,0)
  const wrists=[-1,1].map(side=>{
    const arm=group(0,0,0,camera)
    const hand=group(0,0,0,arm)
    rod(cuff,[side*.106,-.33,.24],[0,-.037,.005],.08,.046,hand)
    rod(m.ink,[side*.008,-.063,.023],[0,-.024,0],.054,.052,hand)
    ball(flesh,0,.009,-.003,.038,.061,.024,hand)
    ball(flesh,0,.05,-.017,.046,.058,.028,hand)
    ball(flesh,-side*.021,.046,-.021,.03,.043,.027,hand)
    for(let j=-1;j<=1;j++){
      pipe(crease,[[side*.012*j,.019,.018],[side*.018*j,.047,.011],[side*.021*j,.079,.007]],.00066,hand,6)
    }
    for(let i=0;i<4;i++){
      const x=side*(i-1.5)*.021,tip=x*1.62
      const h=.177-.008*(i-1)**2+.006*side
      const mid=[x*1.39,.131-.004*(i-1)**2,-.038],end=[tip,h,-.063+.005*Math.sin(i)]
      ball(flesh,x,.084,-.022,.014,.02,.015,hand)
      ball(crease,x,.092,-.009,.007,.001,.0015,hand)
      rod(flesh,[x,.076,-.023],mid,.013,.011,hand)
      ball(flesh,mid[0],mid[1],mid[2],.011,.013,.01,hand)
      rod(flesh,mid,end,.011,.009,hand)
      ball(flesh,tip,h,end[2],.009,.009,.009,hand)
      ball(nail,tip,h-.005,end[2]+.01,.006,.009,.002,hand)
    }
    rod(flesh,[-side*.029,.038,-.018],[-side*.073,.063,-.046],.022,.014,hand)
    ball(flesh,-side*.073,.063,-.046,.014,.016,.014,hand)
    rod(flesh,[-side*.073,.063,-.046],[-side*.081,.094,-.063],.014,.009,hand)
    ball(flesh,-side*.081,.094,-.063,.009,.012,.011,hand)
    batch(hand)
    const claw=group(0,0,0,arm)
    ball(skin,side*.045,-.017,-.016,.041,.061,.035,claw)
    for(let i=0;i<4;i++){
      const y=.006-i*.021
      const knuckle=[side*.041,y,.035],joint=[-side*.003,y-.006,.057]
      rod(skin,[side*.064,y,-.018],knuckle,.012,.011,claw)
      rod(skin,knuckle,joint,.011,.009,claw)
      ball(skin,knuckle[0],y,.035,.012,.012,.014,claw)
      ball(skin,joint[0],y-.006,.057,.01,.009,.009,claw)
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
    const fabric=new T.CylinderGeometry(.089,.081,1,26,21)
    const v=fabric.attributes.position
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),z=v.getZ(i),y=v.getY(i)
      const a=Math.atan2(z,x)
      const fold=1+.077*Math.sin(a*9+y*3)+.065*Math.sin(y*43+2.32*Math.sin(a))
      v.setXYZ(i,x*fold,y,z*fold)
    }
    fabric.computeVertexNormals()
    const sleeve=mesh(fabric,scarlet,0,0,0,rig)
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
      arm.position.set(side*widen*(.161+.036*down-.051*bite-.057*struggle)+resist,
        -.089-.43*(1-reach)-.073*down+resist-.22*limp+.081*struggle+side*.022,.012*side-.39+.087*grip-.121*down-.047*struggle+resist)
      arm.rotation.z=side*(.26-.25*bite-.46*limp)+.1*pull
      hand.rotation.x=-.074+.26*tear-.52*weak+resist*9
      hand.rotation.y=side*(.36-.86*grip+.34*struggle)
      claw.position.set(side*(.114*(1-grip)-.018),.026+.09*(1-grip),.018-.34*(1-grip))
      wounds.visible=f.wound>0
      const shoulder=shade.localToWorld(new T.Vector3(side*.189,1.425,0))
      const wrist=claw.localToWorld(new T.Vector3(side*.05,-.018,-.015))
      const joint=elbow.position.copy(shoulder).lerp(wrist,.54)
      const spread=Math.sqrt(Math.max(.006,.446**2-shoulder.distanceToSquared(wrist)*.25))
      joint.add(new T.Vector3(side*spread*.71,-.159-down*.155-.13*side*pull,-.113).applyQuaternion(camera.quaternion))
      connect(sleeve,shoulder,joint)
      connect(bare,joint,wrist)
    }
  }
}
