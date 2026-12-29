// Local clock starts when the player lowers the letter, independent of time asleep.
export const windowHits=[1.03,1.82,2.87]
export const turnAway=3.53
export const runAt=4.16
export const escapeSeconds=5
export const captureAt=.43
export function roomTime(phase:string,age:number,escapedAt=0){
  switch(phase){
    case 'intrusion':return age
    case 'exit':return runAt+age
    case 'outside':return runAt+Math.min(escapeSeconds,escapedAt+age)
    case 'caught':return runAt+escapeSeconds+age
    case 'retry':return runAt+escapeSeconds+1.54
    default:return -1
  }
}
