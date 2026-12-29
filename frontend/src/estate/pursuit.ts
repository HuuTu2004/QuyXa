import {elevation,type Pose} from './layout.ts'

type Step={x:number;y:number;z:number;t:number}

// The shade follows the actual path (including stairs), never a straight
// line through a wall. A sprint buys time, doubling back risks contact.
export class Pursuit {
  private steps:Step[]=[]
  age=0
  position?:Step
  caught(p:Pose,dt:number){
    this.age+=dt
    const sole={x:p.x,y:elevation(p),z:p.z,t:this.age}
    this.steps.push(sole)
    const behind=Math.max(.46,4.85-this.age*.17)
    while(this.steps.length>1&&this.steps[1].t<=this.age-behind)this.steps.shift()
    if(this.age<4.65)return false
    const q=this.position=this.steps[0]
    return this.age>27||Math.hypot(q.x-sole.x,q.y-sole.y,q.z-sole.z)<.55
  }
}
