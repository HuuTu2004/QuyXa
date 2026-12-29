import {Quaternion,Vector3} from 'three'
import type {actor} from '../graphics/cast.ts'
import {animateGuest} from '../graphics/companions.ts'
import {step,lerp} from '../graphics/craft.ts'
import type {Walker} from './walking.ts'

const {sin,cos,abs,exp,acos,min,max}=Math
type Rig=ReturnType<typeof actor>

// Layer scene-specific acting on the existing two-bone foot solver. The
// walking phase is measured in metres, even when a guest is off camera.
export function performanceFor(rig:Rig){
  const {hip,chest,neck,arms,legs}=rig
  const joints=[neck,chest,...arms.flatMap(a=>[a.shoulder,a.elbow,a.hand])]
  const previous=joints.map(()=>new Quaternion())
  let kneel=0,first=true
  return (a:Walker,time:number,dt:number,speech:number,talking:boolean)=>{
    const {gesture:g,stride,phase,slope,index:i,beat,turn,gaze,effort}=a
    const t=time+i*1.813,still=1-stride,breath=sin(t*(1.91+.092*i))
    const fidget=sin(.74*t+sin(.68*t)),startle=a.alarm**2
    const k=first?1:1-exp(-dt*(g==='reach'||startle>.24?19:10.5))
    const settle=g==='down'?still:g==='listen'?.74*still:g==='push'?.46*still:g==='tend'?.25*still:0
    kneel+=(settle-kneel)*(first?1:1-exp(-dt*4.83))
    animateGuest(rig,t,phase,stride,slope)
    hip.position.x=(.017*fidget+.013*(i%2?1:-1))*still
    hip.position.z=.11*kneel
    hip.rotation.z=.026*sin(phase)*stride-.017*still*fidget
    hip.rotation.x=-.038*effort
    chest.rotation.x+=-.187*effort-.045*abs(turn)-startle*.212-.34*kneel
    chest.rotation.z=.039*fidget*still+.066*turn*stride
    chest.rotation.y+=.29*gaze
    chest.scale.y=1+.006*breath+.017*startle
    neck.rotation.set(-.039+.029*breath+.049*effort+.09*kneel,
      .69*gaze+.049*fidget,.029*sin(1.21*t)-.084*turn)
    if(talking){
      neck.rotation.x+=speech*.071-.032*sin(t*5.4)
      neck.rotation.z+=.044*sin(t*3.71)
    }
    // Lowering the pelvis bends both knees instead of sinking the shoes
    // through the floor. Keep the ankles level on the listening pose.
    if(kneel>.005){
      hip.position.y-=.496*kneel
      for(const {s,thigh,shin,foot} of legs){
        const bend=acos(max(.05,min(1,(hip.position.y-.088)/.834)))
        thigh.rotation.x+=bend+.17*kneel*s
        shin.rotation.x-=2*bend
        foot.rotation.x=-thigh.rotation.x-shin.rotation.x
      }
    }
    for(const {s,shoulder,elbow,hand} of arms){
      const right=s===1
      const swing=sin(phase)*s
      shoulder.rotation.y=elbow.rotation.y=0
      hand.rotation.set(.04*sin(t+s),0,.028*s)
      shoulder.rotation.x+=-.27*swing*effort+.044*fidget*still
      elbow.rotation.x+=.85*effort+still*(.068+.055*cos(i*4+s))
      // Angles are relative to the torso. Local -Z is the actor's forward.
      function arm(lift:number,bend:number,spread:number,inward=0,wrist=0,weight=1){
        shoulder.rotation.x=lerp(shoulder.rotation.x,lift,weight)
        shoulder.rotation.z=lerp(shoulder.rotation.z,spread*s,weight)
        elbow.rotation.x=lerp(elbow.rotation.x,bend,weight)
        elbow.rotation.z=lerp(elbow.rotation.z,-s*inward,weight)
        hand.rotation.x=lerp(hand.rotation.x,wrist,weight)
      }
      const rest=still*(.75+.25*cos(.91*t))
      const active=step(beat,0,.29)*still
      switch(g){
        case 'wave':{
          const wave=beat%5.6
          const up=step(wave,0,.39)*(1-step(wave,1.57,2.19))
          if(right)arm(1.43+.14*up,1.07+.17*sin(t*7),.4,.24+.35*sin(beat*7.5),.33*sin(beat*9),up)
          break
        }
        case 'point':{
          const signal=step(beat%5.9,0,.39)*(1-step(beat%5.9,2.32,3.1))
          if(right)arm(1.15+.047*sin(t*2),.29,.086,.17,-.13,signal*still)
          else arm(-.04,.88,.17,.46,0,rest)
          break
        }
        case 'worry':
          arm(right?.54:.18,right?1.94:1.25,.074,right?.59:.85,-.31,.97-.47*stride)
          if(right){neck.rotation.x-=.19;neck.rotation.z+=.079*rest}
          break
        case 'hush':case 'call':
          if(right||g==='call')arm(.84,1.91,.075,.57,-.16)
          else arm(.61,1.35,.14,.45)
          if(right){neck.rotation.x-=.15;chest.rotation.x-=.094}
          break
        case 'guard':
          arm(.43+.067*breath,1.36,.27,.56,.19,.94-.51*stride)
          if(right)chest.rotation.x-=.094
          break
        case 'listen':
          arm(right?.36:.79,right?1.94:.58,.26,right?.51:.1,-.16)
          if(right){neck.rotation.z=-.35;neck.rotation.x-=.29}
          break
        case 'look':case 'tend':
          arm(right?.81:.48,.57+.19*sin(t*2.9+s),.17,.33,-.21,active)
          if(right){chest.rotation.x-=.27*active;neck.rotation.x-=.24*active}
          break
        case 'work':
          arm(right?1.21+.13*sin(t*4.32):.83,right?.49+.08*cos(t*4.32):.58,
              right?.089+.145*cos(t*4.32):.08,.16,-.41,active)
          if(right){neck.rotation.x-=.31*active;chest.rotation.x-=.19*active}
          break
        case 'down':
          arm(.53+.02*fidget,1.26,.17,.84,-.21,active)
          if(right){neck.rotation.x-=.42*active;neck.rotation.z+=.07*active*sin(t*6)}
          break
        case 'bags':arm(.07+.08*swing,.24,.42,.08,-.26);break
        case 'bowl':arm(.37,1.13,.03,.28,-.51);break
        case 'jade':if(right)arm(.94,1.24,.18,.54,-.5);break
        case 'reach':
          arm(right?1.73:1.4,.24,.13,.14,-.31)
          if(right){chest.rotation.x-=.19;neck.rotation.x+=.1}
          break
        case 'pull':
          arm(1.76+.21*sin(beat*3.3+s),.51-.25*sin(beat*3.3+s),.06,.42,-.11,active)
          if(right)neck.rotation.x+=.21*active
          break
        case 'push':
          arm(1.23+.11*sin(t*2),.34,.14,.08,.33)
          if(right){chest.rotation.x-=.29;neck.rotation.x-=.29}
          break
        case 'idle':
          if(talking&&right)arm(.38+.21*sin(t*4),1.17+.3*speech,.27,.34,.02,still)
          else if(right===(i%2===0))arm(.05,.81+.19*sin(t*.95),.14,.53,0,rest)
          break
      }
      if(startle>.02&&g!=='reach'&&g!=='bowl'&&g!=='bags')arm(.62,1.43,.43,.24,.17,startle)
    }
    for(let j=0;j<joints.length;j++){
      previous[j].slerp(joints[j].quaternion,k)
      joints[j].quaternion.copy(previous[j])
    }
    first=false
    rig.face.animate(time,max(speech,.65*startle,g==='worry'?.14:0))
  }
}
// Pin a palm to a moving contact without stretching the sleeve. Both angles
// come from the arm lengths in wardrobe.ts, in the chest's local space.
export function reachFor(rig:Rig,index:number,point:Vector3,weight:number){
  const {chest}=rig,{shoulder,elbow,hand,s}=rig.arms[index]
  const delta=chest.worldToLocal(point).sub(shoulder.position)
  const distance=max(.09,min(.548,delta.length()-.093))
  const forearm=hand.position.length(),arm=elbow.position.length()
  const along=(arm*arm+distance*distance-forearm*forearm)/(2*distance)
  const direction=delta.normalize()
  const pole=new Vector3(.73*s,-1,.23)
  pole.addScaledVector(direction,-pole.dot(direction)).normalize()
  const bend=Math.sqrt(max(0,arm*arm-along*along))
  const first=direction.clone().multiplyScalar(along).addScaledVector(pole,bend)
  const second=direction.clone().multiplyScalar(distance).sub(first)
  const upper=new Quaternion().setFromUnitVectors(elbow.position.clone().normalize(),first.normalize())
  const lower=new Quaternion().setFromUnitVectors(hand.position.clone().normalize(),second.normalize())
  shoulder.quaternion.slerp(upper,weight)
  elbow.quaternion.slerp(upper.invert().multiply(lower),weight)
  hand.quaternion.slerp(lower.invert().multiply(new Quaternion().setFromUnitVectors(new Vector3(0,-1,0),direction)),weight)
}

