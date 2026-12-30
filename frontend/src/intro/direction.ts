import type {Effect} from './foley.ts'
import type {Phase} from './stage.ts'
import {windowHits,captureAt} from './windowTiming.ts'
import {streetAlley} from './layout.ts'
import {step} from '../graphics/craft.ts'
import introVoice from '../audio/intro-vi.json'

const recordings:Record<string,number[]>=introVoice
export const introLineLength=(text:string)=>Math.max(.85,recordings[text]?.[1]??text.length/16)

export const letterLine='Xe đang chờ dưới cửa sổ. Ghế thứ bảy mà trống, đêm nay sẽ có thứ mang mặt mày về gõ cửa.'
export const letterLineAt=1.25
export const hornAt=letterLineAt+introLineLength(letterLine)+.42
export const curtainUp=1.9
export const standSeconds=1.28

export const shadowAt=1.72
export const hushAt=3.21
export const breaksAt=4.76
export const latchAt=breaksAt-.17
export const swipeAt=7.68
export const swerveAt=8.61
export const endRide=13.85
export const brakeAt=endRide-3
export const breach={x:.217,y:1.462,z:-2.084}
export const dodgeOpen=(t:number)=>t>=breaksAt+.57&&t<swipeAt
export const windshieldImpact=(t:number)=>step(t,breaksAt,breaksAt+.05)*(1-step(t,breaksAt+.08,breaksAt+.4))
export const answerAt=1.13
export const doorOpensAt=1.78
export const enterHallAt=2.42

interface BusLine {at:number; passenger:number; speaker:string; text:string}
function replies(turns:(Omit<BusLine,'at'>&{pause:number})[],start=0):BusLine[]{
  let end=start
  return turns.map(({pause,...line})=>{
    const at=end+pause
    end=at+introLineLength(line.text)
    return {...line,at}
  })
}

export const busDialogue:Partial<Record<Phase,readonly BusLine[]>>={
  aisle:replies([
    {pause:.28,passenger:-1,speaker:'Thu Thủy',text:'Mọi người cũng nhận được thư à?'},
    {pause:.13,passenger:1,speaker:'Lưu Thừa Phong',text:'Nó đập cửa nhà tôi như đòi nợ. Mẹ, tôi có vay ai đâu!'},
    {pause:.22,passenger:0,speaker:'Nghiêm Ấu Bình',text:'Em nghe mẹ gọi từ trong xe. Đúng giọng mẹ em luôn.'},
    {pause:.3,passenger:-1,speaker:'Thu Thủy',text:'Ơ… thế ai đang lái?'},
    {pause:.16,passenger:1,speaker:'Lưu Thừa Phong',text:'Đừng gọi. Nhỡ nó thưa.'}
  ]),
  assault:replies([
    {pause:.32,passenger:1,speaker:'Lưu Thừa Phong',text:'Đệt! Cúi! Cúi xuống!'},
    {pause:.12,passenger:0,speaker:'Nghiêm Ấu Bình',text:'Bên kia nữa! Ối giời ơi, cả lũ kìa!'}
  ],breaksAt),
  swerve:[{at:.08,passenger:-1,speaker:'Thu Thủy',text:'Bám vào! Bám chắc!'}]
}

export const windows=[
  // [time, side, window number, impact u, impact v]
  [shadowAt+.33,1,1,.54,.419]
]
export function panePosition(side:number,index:number){
  return {x:side*1.376,z:-1.55+index*1.133}
}
export const impacts=[...windows.map(w=>w[0]),swerveAt]

type Cue=[number,Effect,number?,{x:number;z:number}?]
export const cues: Partial<Record<Phase,Cue[]>>={
  reading:[[.21,'paper'],[.55,'ink'],[2.28,'ink'],[4.1,'ink'],[hornAt,'horn',-.37]],
  intrusion:[[windowHits[0],'knock',-.12],[windowHits[2],'splinter'],[windowHits[2]+.19,'pursuit']],
  exit:[[1.48,'scramble',-.54],[3.42,'crawl',.52],[5.96,'gasp',-.43]],
  caught:[[captureAt,'grab']],
  street:[[.82,'horn',.38],[1.46,'rattle',0,streetAlley]],
  aisle:[[1.12,'rattle',.59]],
  knock:[[answerAt,'knock',.51,{x:1.14,z:4.05}],[doorOpensAt,'door',0,{x:0,z:1.1}]],
  assault:[
    [shadowAt-.22,'scrape',.76,{x:1.48,z:1.5}],
    ...windows.map(([time,side,index]):Cue=>[time,'glass',side*.87,panePosition(side,index)]),
    [hushAt,'silence'],[latchAt,'windshieldHit',0,breach],[breaksAt,'shatter',.12],
    [breaksAt+.96,'reach',.16],[breaksAt+1.17,'verge',-.68,{x:-5.4,z:-5.1}],
    [breaksAt+2.52,'verge',.74,{x:5.8,z:-4.8}]
  ],
  swerve:[[brakeAt-swerveAt,'brakes']]
}
