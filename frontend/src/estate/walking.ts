import type {Position} from '../core/collision.ts'
import {elevation,move,nextCorner,plan,type Access,type Level,type Place,type Pose} from './layout.ts'
import {person,type Body} from './physics.ts'

const {abs,sin,cos,min,max,atan2,hypot,exp,PI}=Math
export const angle=(r:number)=>atan2(sin(r),cos(r))
export const distance=(a:Position,b:Position)=>hypot(a.x-b.x,a.z-b.z)
export const near=(a:Place,b:Place,r:number)=>a.level===b.level&&distance(a,b)<r
export const facing=(a:Position,b:Position)=>atan2(a.x-b.x,a.z-b.z)

export type Gesture='idle'|'wave'|'point'|'worry'|'hush'|'listen'|'look'|'work'|'tend'|'bags'|'reach'|'jade'|'down'|'pull'|'call'|'guard'|'push'|'bowl'
export interface Direction {
  to:Place
  watch?:Position
  gesture:Gesture
  pace:number
  wait?:boolean
  radius?:number
  lead?:boolean
  backwards?:boolean
  rescue?:boolean
}
const limit=(x:number,n:number)=>min(n,max(-n,x))

// Continuous state lives here, independent of visibility, frame rate and rig.
// A new direction changes the destination. It never sets the actor's location.
export class Walker implements Place {
  index:number
  level:Level=0
  x=0
  z=0
  yaw=0
  gaze=0
  turn=0
  alive=false
  speed=0
  stride=0
  phase=0
  slope=0
  effort=0
  alarm=0
  waiting=false
  gesture:Gesture='idle'
  beat=0
  step=false
  private corner?:Position
  private destination?:Place
  private routeTime=0
  private blockedFor=0
  private yielding=0
  private side=1
  constructor(index:number){
    this.index=index
    this.phase=index*2.33
  }
  start(place:Place,look:Position){
    this.level=place.level;this.x=place.x;this.z=place.z
    this.yaw=facing(this,look)
    this.alive=true
  }
  walk(dt:number,d:Direction,p:Pose,access:Access,doors:readonly Body[],others:Walker[]){
    const {to,pace,radius=.115}=d
    const ox=this.x,oz=this.z,oy=elevation(this),level=this.level
    const range=distance(this,p),separation=abs(oy-elevation(p))
    const settled=near(this,to,radius)
    // Give the leader room to turn around. Do not wait if the player passed
    // on a stair or is already closer to the destination.
    const behind=this.level===p.level?distance(p,to)>distance(this,to)+1.1&&distance(p,to)>4.4:
      abs(p.level-to.level)>abs(this.level-to.level)
    if(!d.lead||!behind||range<3.05)this.waiting=false
    else if(range>5.1||separation>2.24)this.waiting=true
    const hold=this.waiting||d.wait||settled
    const playerNear=separation<.69&&range<1.37
    const along=-(this.x-p.x)*sin(p.yaw)-(this.z-p.z)*cos(p.yaw)
    const lateral=(this.x-p.x)*cos(p.yaw)-(this.z-p.z)*sin(p.yaw)
    const makingRoom=!d.rescue&&playerNear&&along>.03&&abs(lateral)<.58&&range<.91&&this.index!==7
    this.yielding=max(0,this.yielding-dt)
    if(makingRoom){
      if(!this.yielding)this.side=lateral<0?-1:1
      this.yielding=.36
    }
    this.routeTime-=dt
    const arrived=this.corner&&distance(this,this.corner)<.029
    if(!hold&&(d.rescue||!this.corner||arrived||this.routeTime<=0||this.destination?.level!==to.level||
       distance(this.destination,to)>.38)){
      this.corner=nextCorner(this,to,access)
      this.destination={level:to.level,x:to.x,z:to.z}
      this.routeTime=.57
    }
    const q=this.corner??to
    let dx=q.x-this.x,dz=q.z-this.z
    const length=hypot(dx,dz)
    dx/=length||1;dz/=length||1
    const obstacles=doors.slice()
    if(playerNear)obstacles.push(person(p.level,p.x,p.z))
    // Steer early around shoulders. Keep a right-hand lane when passing
    // head-on. The swept contacts still decide which motion is legal.
    let weave=0
    for(const other of others){
      if(!other.alive||other===this||other.level!==this.level)continue
      const x=other.x-this.x,z=other.z-this.z
      if(abs(x)>1.42||abs(z)>1.42)continue
      const body=person(other.level,other.x,other.z)
      body.clearance=.456
      obstacles.push(body)
      const forward=x*dx+z*dz,across=x*dz-z*dx
      if(forward>0&&forward<1.16&&abs(across)<.507)
        weave+=(across<-.11?1:-1)*(1.16-forward)*(.55-abs(across))*3
    }
    if(playerNear&&!d.rescue&&dx*(p.x-ox)+dz*(p.z-oz)>0){
      const across=(p.x-ox)*dz-(p.z-oz)*dx
      if(abs(across)<.59)weave+=(across<-.05?1:-1)*(1.37-range)*(.6-abs(across))*4.4
    }
    if(this.blockedFor>.32)weave=this.blockedFor%1.61<.94?2.6:-2.6
    if(hold){dx=0;dz=0}
    else if(weave){
      const k=limit(weave,2.6)
      ;[dx,dz]=[dx+k*dz,dz-k*dx]
    }
    if(this.yielding>0&&playerNear){
      const side=this.side
      dx=side*cos(p.yaw)-.71*sin(p.yaw)
      dz=-side*sin(p.yaw)-.71*cos(p.yaw)
    }
    const m=hypot(dx,dz)
    const catching=(d.lead||this.index===1&&d.to===p)&&!behind&&(!near(this,p,3.24)||separation>1.18)
    const paceGoal=this.yielding?1.88:catching?max(pace,4.95):pace
    const heading=m>.01?atan2(-dx,-dz)+(d.backwards?PI:0):this.yaw
    const targetSpeed=m>.01?paceGoal*max(.32,cos(angle(heading-this.yaw)*.5)):0
    // His backwards steps are coupled to the player's forced pull.
    this.speed=d.backwards?paceGoal:this.speed+limit(targetSpeed-this.speed,dt*10.3)
    if(m>.01){
      const k=min(this.yielding||weave?Infinity:length,this.speed*dt)/m
      move(this,k*dx,k*dz,access,obstacles)
      if(this.level===level&&hypot(ox-this.x,oz-this.z)<k*m*.34&&(weave||this.yielding)){
        // The preferred passing side ends in a wall. Probe the other side
        // with exactly the same swept collision, not a lateral teleport.
        const alternate={level,x:ox,z:oz}
        const ux=(q.x-ox)/(length||1),uz=(q.z-oz)/(length||1)
        const side=weave>0?-1:1
        move(alternate,k*m*side*uz,-k*m*side*ux,access,obstacles)
        if(distance(alternate,{x:ox,z:oz})>hypot(ox-this.x,oz-this.z)){
          Object.assign(this,alternate)
          this.side*=-1
        }
      }
    }
    const dist=hypot(this.x-ox,this.z-oz)
    this.blockedFor=!hold&&dist<dt*.26?this.blockedFor+dt:0
    if(this.blockedFor>.26||this.level!==level)this.corner=undefined
    const speed=dist/max(.0001,dt),walking=speed>.12
    const gaze=this.waiting?p:d.watch
    const aim=gaze?facing(this,gaze):this.yaw
    const wanted=walking&&!this.yielding&&!d.rescue?atan2(ox-this.x,oz-this.z):aim
    const turn=angle(wanted-this.yaw)
    const k=1-exp(-dt*10)
    this.yaw+=limit(turn*k,dt*(pace>3?7.9:5.74))
    this.gaze+=(limit(angle(aim-this.yaw),1.08)-this.gaze)*k
    this.turn+=(limit(turn,.83)-this.turn)*k
    this.stride+=(min(1,speed/1.28)-this.stride)*k
    this.slope+=(walking?limit((elevation(this)-oy)/dist,.59)-this.slope:-this.slope)*k
    this.effort+=(max(0,min(1,(speed-2.2)/2.1))-this.effort)*k
    const old=this.phase
    this.phase+=(d.backwards?-1:1)*dist*PI/((.68+.28*this.effort)*(1-.4*abs(this.slope)))
    this.step=Math.floor((old+PI/2)/PI)!==Math.floor((this.phase+PI/2)/PI)
    this.alarm=max(0,this.alarm-dt*1.32)
    const next:Gesture=this.waiting?'wave':d.gesture
    if(next!==this.gesture){this.gesture=next;this.beat=0}
    this.beat+=dt
    // If an edge gets closed while a follower is still in it, wait outside
    // the new route until it opens again. Never jump to another room.
    if(!plan(this.level,access).contains(this))this.corner=undefined
  }
}
