import type {AttackSound} from '../audio/attack.ts'

export const impact=1.49
export const bites=[2.39,3.56,4.88]
export const rebirth=8.36
const cues:[number,AttackSound][]=[
  [.29,'snare'],[.52,'gasp'],[.85,'pulse'],[impact,'fall'],[1.86,'pulse'],
  [2.97,'pulse'],[3.92,'gasp'],[4.25,'pulse'],[5.59,'exhale'],[6.13,'pulse'],
  ...bites.flatMap<[number,AttackSound]>(t=>[[t,'bite'],[t+.22,'tear']])
]
cues.sort((a,b)=>a[0]-b[0])

// Crossings instead of frame numbers keep every sound in sync, even at low FPS.
export function deathSounds(from:number,to:number,play:(noise:AttackSound)=>void){
  for(const [t,noise] of cues)if(from<t&&to>=t)play(noise)
}
function ease(x:number,a:number,b:number){
  const v=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return v*v*(3-2*v)
}
export function deathFrame(t:number){
  const reach=ease(t,.03,.48),grip=ease(t,.26,.51),jerk=ease(t,.43,.76)
  const down=ease(t,.83,impact+.1)
  // From a 1.38 m drop to the ground with a short, damped rebound.
  const airborne=Math.max(0,t-impact+.53)
  const after=Math.max(0,t-impact)
  const drop=Math.min(1,(airborne/.53)**2)
  const rebound=Math.abs(Math.sin(after*16))*Math.exp(-after*7)
  const floor=drop-.124*rebound
  let bite=0,tear=0,jaw=.28+.37*reach-.52*jerk,side=0,wound=0
  for(const [i,time] of bites.entries()){
    const u=t-time
    const close=ease(u,-.31,0)-ease(u,.22,.54)
    const pull=ease(u,.02,.24)-ease(u,.24,.59)
    jaw+=.87*(ease(u,-.52,-.19)-ease(u,-.04,.081))
    bite+=close;tear+=pull;side+=(i===1?-1:1)*(.33*close+pull)
    wound+=ease(u,.025,.14)/bites.length
  }
  const weak=ease(t,4.76,7.39)
  const blink=(a:number,w:number)=>ease(t,a,a+w*.47)-ease(t,a+w*.47,a+w)
  const lids=Math.min(1,.47*blink(1.43,.32)+.31*blink(2.38,.33)+.48*blink(3.56,.46)
    +.48*blink(4.9,.69)+.24*blink(5.84,.69)+.15*blink(6.72,.44)+weak)
  const fade=ease(t,5.1,7.64)
  return {reach,grip,jerk,down,floor,rebound,bite,tear,side,jaw,wound,lids,fade,weak}
}
export type DeathFrame=ReturnType<typeof deathFrame>
