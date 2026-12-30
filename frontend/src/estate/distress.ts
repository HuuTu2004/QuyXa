import type {Place} from './layout.ts'
import type {Story} from './story.ts'

const upstairs=(x:number,z:number):Place=>({level:1,x,z})

export const supper={
  door:upstairs(-1.66,-4),
  serving:upstairs(-4.49,-4.97),
  vuNgung:upstairs(-4.36,-3.91),
  composed:upstairs(-4.79,-3.35),
  bowl:upstairs(-3.93,-4.38),
  window:upstairs(-7.19,-6.11),
  lamp:upstairs(-.87,-.92),
  slip:4.23,
  drop:4.64,
  cry:4.98,
  approachLamp:3.38
}

export function droppingMeal(s:Story){
  return s.act==='towel'&&!s.distressAlarm&&s.age>=supper.slip
}
