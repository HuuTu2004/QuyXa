import type {Effect} from './foley.ts'
import type {Phase} from './stage.ts'
import {windowHits,captureAt} from './windowTiming.ts'
import {hornAt} from './lettering.ts'

export const letterLine='Xe đang chờ dưới cửa sổ. Đừng để trống ghế thứ bảy.'
export const letterLineAt=1.25
export const curtainUp=1.9
export const standSeconds=1.28

export const shadowAt=2.15
export const hushAt=5.35
export const breaksAt=7.1
export const swipeAt=9.95
export const swerveAt=10.74
export const endRide=16.1
export const brakeAt=endRide-3
export const breach={x:.217,y:1.462,z:-2.084}
export const dodgeOpen=(t:number)=>t>=breaksAt+.21&&t<swipeAt
export const answerAt=1.13
export const doorOpensAt=1.78
export const enterHallAt=2.42

interface BusLine {at:number; passenger:number; speaker:string; text:string}
export const busDialogue:Partial<Record<Phase,readonly BusLine[]>>={
  aisle:[
    {at:.28,passenger:-1,speaker:'Thu Thủy',text:'Mọi người cũng theo lá thư à?'},
    {at:2.01,passenger:1,speaker:'Lưu Thừa Phong',text:'Cửa nhà tôi bị đập. Tôi phải chạy.'},
    {at:4.05,passenger:0,speaker:'Nghiêm Ấu Bình',text:'Em nghe mẹ gọi từ trong xe.'}
  ],
  assault:[
    {at:breaksAt+.28,passenger:1,speaker:'Lưu Thừa Phong',text:'Đệt! Cúi xuống!'},
    {at:breaksAt+1.64,passenger:0,speaker:'Nghiêm Ấu Bình',text:'Trời ơi, ngoài kia cũng có!'}
  ],
  swerve:[{at:.08,passenger:-1,speaker:'Thu Thủy',text:'Bám chắc!'}]
}

export const windows=[
  // [time, side, window number, impact u, impact v]
  [shadowAt+.33,1,1,.54,.419]
]
export function panePosition(side:number,index:number){
  return {x:side*1.376,z:-1.55+index*1.133}
}
export const impacts=[...windows.map(w=>w[0]),breaksAt,swerveAt]

type Cue=[number,Effect,number?,{x:number;z:number}?]
export const cues: Partial<Record<Phase,Cue[]>>={
  reading:[[.21,'paper'],[.55,'ink'],[2.16,'ink'],[hornAt,'horn',-.37]],
  intrusion:[[windowHits[0],'knock',-.12],[windowHits[2],'splinter'],[windowHits[2]+.19,'pursuit']],
  exit:[[1.48,'scramble',-.54],[3.42,'crawl',.52],[5.96,'gasp',-.43]],
  caught:[[captureAt,'grab']],
  street:[[.82,'horn',.38]],
  aisle:[[1.12,'rattle',.59]],
  knock:[[answerAt,'knock',.51,{x:1.14,z:4.05}],[doorOpensAt,'door',0,{x:0,z:1.1}]],
  assault:[
    [.71,'scrape',.76,{x:1.15,z:1.72}],
    ...windows.map(([time,side,index]):Cue=>[time,'glass',side*.87,panePosition(side,index)]),
    [hushAt,'silence'],[breaksAt,'shatter',.12],[breaksAt+.24,'reach',.16],
    [breaksAt+.71,'verge',-.68,{x:-5.4,z:-5.1}],[breaksAt+2.31,'verge',.74,{x:5.8,z:-4.8}]
  ],
  swerve:[[brakeAt-swerveAt,'brakes']]
}
