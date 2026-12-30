import {falseRide} from './finale.ts'

export const gateLine=21.65
export const gateTiming={
  lamp:1.2, roadHorn:4, litHorn:2.18, approach:4.1, litApproach:1.92,
  stop:8.25, litStop:3.84, companion:4.44, boarding:1.16, companionWait:1.8, companionStep:.86, pull:.58
} as const

type Coach='lure'|'real'
export type GateCue='lamp'|'roadHorn'|'realStop'

export interface GateRecord {
  age:number
  boardAge?:number
  boarded?:Coach
  leftLureAt?:number
  pullAt?:number
}

const progress=(age:number,from:number,to:number)=>Math.min(1,Math.max(0,(age-from)/(to-from)))
const elapsed=(time=0)=>Number.isFinite(time)?Math.max(0,time):0

export class Gate {
  readonly lamp:boolean
  readonly rescued:boolean
  age:number
  boardAge:number
  private coach?:Coach
  private leftLureAt?:number
  private pullAt?:number

  constructor(lamp:boolean,rescued:boolean,saved?:GateRecord){
    this.lamp=lamp
    this.rescued=rescued
    this.age=elapsed(saved?.age)
    if(saved?.boarded==='lure'||saved?.boarded==='real')this.coach=saved.boarded
    this.boardAge=this.coach?Math.min(this.age,elapsed(saved?.boardAge)):0
    this.leftLureAt=saved?.leftLureAt===undefined?undefined:Math.min(this.age,elapsed(saved.leftLureAt))
    if(this.coach==='real'&&rescued&&saved?.pullAt!==undefined)this.pullAt=Math.min(this.boardAge,elapsed(saved.pullAt))
  }

  get boarded(){return this.coach}
  get hornAt(){return this.lamp?gateTiming.litHorn:gateTiming.roadHorn}
  get approachAt(){return this.lamp?gateTiming.litApproach:gateTiming.approach}
  get stopAt(){return this.lamp?gateTiming.litStop:gateTiming.stop}
  get lampLit(){return this.lamp&&this.age>=gateTiming.lamp}
  get companionAtGate(){return this.rescued&&this.age>=gateTiming.companion}
  get realApproach(){return progress(this.age,this.approachAt,this.stopAt)}
  get distantLure(){return this.lamp&&this.age>=this.stopAt+.85}
  get lureLeavesAt(){return Math.min(this.stopAt-1.28,this.leftLureAt??Infinity)}
  get lureExit(){return progress(this.age,this.lureLeavesAt,this.lureLeavesAt+1.9)}
  get latchProgress(){return this.coach==='lure'?progress(this.boardAge,falseRide.latch,falseRide.departure):0}
  get lureLocks(){return this.coach==='lure'&&this.boardAge>=falseRide.departure}
  get available():Coach|undefined {
    if(this.coach)return
    if(this.age>=this.stopAt)return 'real'
    if(!this.lamp&&this.age<this.lureLeavesAt)return 'lure'
  }
  get canStepOff(){return !!this.coach&&this.boardAge>=gateTiming.boarding&&!this.lureLocks}
  get canDepart(){return this.coach==='real'&&this.boardAge>=gateTiming.boarding&&!this.companionBoarding}

  get companionProgress(){
    if(this.coach!=='real'||!this.companionAtGate)return 0
    if(this.pullAt!==undefined)return progress(this.boardAge,this.pullAt,this.pullAt+gateTiming.pull)
    const afterPartner=gateTiming.boarding+gateTiming.companionWait
    const start=Math.max(gateTiming.companion+.21,this.age-this.boardAge+afterPartner)
    return progress(this.age,start,start+gateTiming.companionStep)
  }
  get companionBoarding(){
    const entering=this.companionProgress
    return entering<1&&(entering>0||this.pullAt!==undefined)
  }
  get canPullAubinh(){return this.coach==='real'&&this.boardAge>=.64&&this.companionAtGate&&this.pullAt===undefined&&!this.seated}
  get seated(){return this.companionProgress>=1}

  tick(dt:number):GateCue[]{
    const before=this.age
    this.age+=dt
    if(this.coach)this.boardAge+=dt
    const crossing=(time:number)=>before<time&&this.age>=time
    const cues:GateCue[]=[]
    if(this.lamp&&crossing(gateTiming.lamp))cues.push('lamp')
    if(crossing(this.hornAt))cues.push('roadHorn')
    if(crossing(this.stopAt))cues.push('realStop')
    return cues
  }

  board(){
    const coach=this.available
    if(!coach)return false
    this.coach=coach
    this.boardAge=0
    return true
  }

  stepOff(){
    if(!this.canStepOff)return false
    if(this.coach==='lure')this.leftLureAt=this.age
    this.coach=undefined
    this.boardAge=0
    this.pullAt=undefined
    return true
  }

  pullAubinh(){
    if(!this.canPullAubinh)return false
    this.pullAt=this.boardAge-this.companionProgress*gateTiming.pull
    return true
  }

  snapshot():GateRecord {
    return {age:this.age,boardAge:this.boardAge,boarded:this.coach,leftLureAt:this.leftLureAt,pullAt:this.pullAt}
  }
}
