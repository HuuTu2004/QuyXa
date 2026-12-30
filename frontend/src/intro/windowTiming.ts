// Local clock starts when the player lowers the letter, independent of time asleep.
export const windowHits=[.49,.81,2.73]
export const turnAway=3.12
export const runAt=3.74
export const escapeSeconds=8
export const captureAt=.43
export const retryAt=2.54
export function roomTime(phase:string,age:number,escapedAt=0){
  switch(phase){
    case 'intrusion':return age
    case 'exit':return runAt+age
    case 'outside':return runAt+Math.min(escapeSeconds,escapedAt+age)
    case 'caught':return runAt+escapeSeconds+age
    default:return -1
  }
}
