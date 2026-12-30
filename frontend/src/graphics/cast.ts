import {makeFace} from './face.ts'
import {puppet} from './rig.ts'
import {dress} from './wardrobe.ts'

const {cos,sin,PI}=Math
// Seats 0–5 retain the same identities on the bus, path, stairs and landing.
// 6 opens the door. 7–9 sit around the fire with the host.
const cast=[
  {hair:'ponytail',skin:0xdeae94,h:.91,w:.86},
  {hair:'beard',skin:0xb5846b,h:1.057,w:1.135},
  {hair:'glasses',skin:0xc49b82,h:.991,w:.97},
  {hair:'waves',skin:0xe1b49b,h:1,w:.936},
  {hair:'crew',skin:0xb5896e,h:1.014,w:1.09},
  {hair:'bob',skin:0xd1a086,h:.964,w:.911},
  {hair:'page',skin:0xe1c8b7,h:.922,w:.858},
  {hair:'bun',skin:0xb98a70,h:.953,w:.928},
  {hair:'silver',skin:0xb3927c,h:1,w:1.045},
  {hair:'braid',skin:0xe0b197,h:.965,w:.879},
  {hair:'part',skin:0xc28f75,h:1.046,w:1.036}
]

export function actor(index:number,seated=false,simple=false){
  const {skin,h,w,hair}=cast[index]
  const rig=puppet(simple)
  const {box,oval,patch}=rig
  const {hip,chest,neck,legs,arms}=dress(rig,index,skin,seated)
  const brass=0xb3824a,black=0x151212
  const dark=hair==='silver'?0x817d74:index===0||index===3?0x311c16:0x171416
  const face=makeFace(neck,index,simple)
  face.head.rotation.y=PI
  for(const s of [-1,1]){
    oval(neck,skin,s*.086,.018,.003,.014,.03,.018)
    oval(neck,0x985e48,s*.093,.019,-.003,.007,.018,.012)
    if(hair==='waves'){
      oval(neck,brass,s*.102,-.022,-.013,.008,.023,.009)
      oval(neck,0xfade85,s*.102,-.043,-.013,.012,.014,.012)
    }
    if(hair==='glasses'||hair==='silver'){
      patch(neck,brass,28,6,(a,t)=>{
        const r=.0016*cos(t*PI*2)
        return [s*.037+(.027+r)*sin(a),.037+(.018+r)*cos(a),-.115+.0016*sin(t*PI*2)]
      })
      box(neck,brass,0,.037,-.116,.021,.002,.003)
      box(neck,black,s*.078,.037,-.055,.004,.004,.115,0,s*.24)
    }
  }
  if(hair==='ponytail'||hair==='bun'){
    oval(neck,dark,0,.082,.135,.074,.068,.06)
    oval(neck,0x791d21,0,.057,.161,.048,.029,.044)
    if(hair==='ponytail')oval(neck,dark,0,-.07,.198,.055,.166,.057,-.16)
  }
  if(hair==='bob'||hair==='waves'||hair==='braid'){
    for(let i=0;i<15;i++){
      const a=(i-7)*.241
      const len=hair==='bob'?.119:hair==='braid'?.148:.183+.012*sin(i*2)
      oval(neck,dark,.086*sin(a),.128-len,.004+.093*cos(a),.026,len,.029,-.06,.02,.044*sin(i))
      if(hair==='waves')oval(neck,0x321d1a,.085*sin(a),-.089,.025+.104*cos(a),.027,.124,.034,.19,.08,.127*sin(a))
    }
  }
  const model=rig.finish()
  model.scale.set(w,h,w)
  return {model,hip,chest,neck,face,legs,arms}
}

export function sit(rig:ReturnType<typeof actor>,height=.55){
  rig.hip.position.y=height/rig.model.scale.y
  rig.chest.rotation.x=-.1
  rig.neck.rotation.x=-.09
  for(const {s,thigh,shin,foot} of rig.legs){
    thigh.rotation.x=Math.acos((rig.hip.position.y-.496)/.422)
    thigh.rotation.z=s*.094
    shin.rotation.x=-thigh.rotation.x-.085
    foot.rotation.x=.085
  }
  for(const {s,shoulder,elbow} of rig.arms){
    shoulder.rotation.z=.05*s
    shoulder.rotation.x=.44
    elbow.rotation.x=1.079
    elbow.rotation.z=-s*.506
  }
}
