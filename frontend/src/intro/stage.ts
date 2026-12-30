import type {FloorPlan} from '../core/collision.ts'
import type {Scene} from 'three'
import type {Point} from '../audio/spatial.ts'

export type Place = 'letter' | 'street' | 'bus' | 'villa'
export type Phase = 'wake' | 'rise' | 'desk' | 'reading' | 'intrusion' | 'exit' | 'caught'
  | 'outside' | 'street' | 'board' | 'aisle' | 'assault' | 'stop' | 'villa' | 'knock'
export interface Frame {
  sit:number; read:number; lower:number; exitTime:number
  board:number; danger:number; duck:number; intrusion:number; knock:number
}
export interface Stage {
  scene:Scene
  spawn:[number,number,number,number,number]
  plan:FloorPlan
  target:[number,number]
  update(time:number,dt:number,reduced:boolean,frame:Frame):Point|null|void
}
