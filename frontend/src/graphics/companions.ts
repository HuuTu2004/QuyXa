import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {puppet,type Joint} from './rig.ts'
import {makeFace} from './face.ts'
import {dress} from './wardrobe.ts'

const {sin,cos,abs,max,min,acos,hypot,atan2,asin,PI}=Math
const earth = [0x92503e,0x477675,0xa48246,0x63658d]
const charcoal = 0x202222, boot = 0x2e2824, trim = 0x44372a, metal = 0xb4a783

function headgear(rig:ReturnType<typeof puppet>,joint:Joint,slot:number,skin:number,jacket:number) {
  const {loft,oval,box}=rig
  makeFace(joint,[4,5,2,3][slot]).head.rotation.y=PI
  for(const s of [-1,1]){
    oval(joint,skin,s*.086,.019,.006,.012,.027,.017)
    box(joint,charcoal,s*.083,.007,-.031,.006,.009,.098,.1,-s*.29)
  }
  // A cloth mask and watch cap distinguish live guests from the passengers.
  loft(joint,charcoal,[[-.092,.039,.036,-.063],[-.075,.068,.07,-.048],
    [-.048,.083,.089,-.04],[-.016,.093,.11,-.037],[.01,.097,.113,-.024],[.018,.091,.109,-.024]],20)
  for(const y of [-.021,-.045])oval(joint,0x353431,0,y,-.135,.037,.003,.003)
  oval(joint,jacket,0,.113,-.005,.108,.099,.137,0,0,0,16)
  loft(joint,jacket,[[.079,.102,.137],[.084,.109,.145],[.117,.108,.141],[.127,.104,.131]],20)
  box(joint,trim,.013,.101,-.144,.046,.025,.006)
  if(slot===0||slot===2)oval(joint,charcoal,0,.077,-.135,.106,.009,.067,-.094,0,0,14)
  else {
    oval(joint,0x241b19,.012,.055,.135,.059,.052,.054)
    oval(joint,0x241b19,.021,-.031,.168,.039,.121,.037,-.29,.09,.14)
  }
}

function pack(rig:ReturnType<typeof puppet>,chest:Joint,slot:number){
  const {patch,loft,box}=rig
  const cx=[214,627,213,1037][slot]
  const silhouette=[
    [.074,.082,.048],[.081,.124,.078],[.101,.155,.093],[.171,.157,.094],
    [.245,.155,.091],[.27,.151,.085],[.29,.156,.094],[.353,.139,.089],
    [.388,.142,.084],[.415,.139,.088],[.472,.123,.085],[.499,.106,.066],[.514,.064,.042],[.515,0,0]
  ]
  patch(chest,0xffffff,24,silhouette.length-1,(a,t,j)=>{
    const [y,w,d]=silhouette[j]
    const x=sin(a),z=cos(a)
    const u=(cx+Math.sign(x)*abs(x)**.72*(y>.394?112:131))/1254
    const v=1-(1227-(y-.074)*970)/1254
    return [w*Math.sign(x)*abs(x)**.73,y,.183+d*Math.sign(z)*abs(z)**.74,.89+.09*sin(a*3+4*t),u,v]
  },0,0,0,0,0,0,undefined,true)
  for(const s of [-1,1]){
    loft(chest,trim,[[.12,.038,.052,.167],[.13,.049,.072,.168],[.267,.046,.068,.173],
      [.28,.05,.07,.174],[.298,.047,.062,.174],[.311,.038,.054,.172],[.313,0,0,.17]],10,s*.145)
    box(chest,metal,s*.17,.221,.229,.015,.035,.011,.06,s*.42)
    const strap=[[.192,-.087],[.3,-.112],[.389,-.116],[.463,-.099],[.523,-.074],[.548,-.019],[.545,.036],[.461,.138]]
    patch(chest,charcoal,8,strap.length-1,(a,t,j)=>{
      const [y,z]=strap[j]
      return [s*(.124-.021*t)+.022*sin(a),y+cos(a)*.013*sin(t*PI),z+.013*cos(a)]
    })
    box(chest,metal,s*.116,.357,-.129,.043,.025,.008)
    box(chest,boot,s*.116,.36,-.134,.032,.014,.008)
  }
}

function outfit(slot:number,simple:boolean) {
  const rig=puppet(simple),{loft}=rig
  const jacket=earth[slot],skin=[0xb58064,0xc78d6c,0x9c694e,0xd5a07c][slot]
  const tint=[0xffa186,0x87e2d9,0xffcf7c,0xadadee][slot]
  const {hip,chest,neck,legs,arms}=dress(rig,11,skin,false,tint)
  pack(rig,chest,slot)
  headgear(rig,neck,slot,skin,jacket)
  // The light's axis is the forearm axis (local -Y).
  const grip=arms[1].hand
  loft(grip,charcoal,[[-.235,.061],[-.211,.061],[-.198,.055],[-.15,.033],[.067,.032],[.077,.036],[.084,0]],12,-.038)
  for(const h of [-.218,-.147,.047])loft(grip,metal,[[h-.004,h<-.2?.063:.035],[h+.004,h<-.2?.063:.035]],12,-.038)
  const model=rig.finish()
  model.scale.setScalar([1,.948,1.035,.971][slot])
  return {model,hip,chest,neck,legs,arms}
}

// Clone only the skeleton. Mesh buffers, materials and clothing stay shared
// between guests of the same appearance. Keep one rig per occupied slot.
export function companionFactory(simple:boolean){
  const templates=new Map<number,ReturnType<typeof outfit>>()
  return (slot:number)=>{
    const style=slot%earth.length
    if(!templates.has(style))templates.set(style,outfit(style,simple))
    const source=templates.get(style)!
    const model=clone(source.model) as typeof source.model
    const joint=(b:Joint)=>model.skeleton.bones[b.number]
    return {
      model,hip:joint(source.hip),chest:joint(source.chest),neck:joint(source.neck),
      legs:source.legs.map(({thigh,shin,foot,s})=>({thigh:joint(thigh),shin:joint(shin),foot:joint(foot),s})),
      arms:source.arms.map(({shoulder,elbow,hand,s})=>({shoulder:joint(shoulder),elbow:joint(elbow),hand:joint(hand),s}))
    }
  }
}

export function animateGuest({hip,chest,neck,legs,arms}:ReturnType<ReturnType<typeof companionFactory>>,time:number,phase:number,stride:number,slope=0){
  const travel=2*asin(.995*sin(phase))/PI
  hip.position.y=.922-stride*(.015+.061*travel**2+.165*abs(slope))
  hip.rotation.y=sin(phase)*.11*stride
  chest.rotation.y=-hip.rotation.y*1.8
  chest.rotation.x=-.06*stride+sin(time*2)*.012
  neck.rotation.y=sin(time*.91)*.08
  for(const {thigh,shin,foot,s} of legs){
    // Solve the hip and knee from an ankle trajectory. The planted leg
    // supports the body while the other clears the next stair tread.
    const swing=max(0,s*cos(phase))
    const forward=s*travel*stride*.342*(1-.47*abs(slope))
    const down=hip.position.y-.088-forward*slope-.113*stride*swing**2
    const reach=min(.834,hypot(forward,down))
    const angle=(a:number)=>acos(max(-1,min(1,a)))
    thigh.rotation.x=atan2(forward,down)+angle((.422**2+reach**2-.412**2)/(.844*reach))
    shin.rotation.x=-angle((reach**2-.422**2-.412**2)/(.844*.412))
    foot.rotation.x=-thigh.rotation.x-shin.rotation.x-.18*swing*stride
  }
  for(const {shoulder,elbow,s} of arms){
    shoulder.rotation.z=s*.105
    shoulder.rotation.x=-s*sin(phase)*.41*stride-.148
    elbow.rotation.x=.327+.104*stride+.022*sin(time*1.7+s)
    elbow.rotation.z=-s*.064
  }
}
