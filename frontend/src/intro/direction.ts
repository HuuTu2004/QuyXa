import type {Effect} from './foley.ts'
import type {Phase} from './stage.ts'
import {windowHits,captureAt} from './windowTiming.ts'
import {step,lerp} from '../graphics/craft.ts'
import {hornAt} from './lettering.ts'

export const endRide=21.6
export const breaksAt=11.65
export const breach={x:.217,y:1.462,z:-2.084}
export const dodgeOpen=(t:number)=>t>=11.42&&t<13.47
export const curtainUp=4.15
export const windows=[
  // [time, side, window number, impact u, impact v]
  [1.72,1,2,.57,.432],[2.43,1,2,.57,.432],[3.37,1,1,.59,.479],
  [3.92,1,0,.485,.418],[4.93,-1,4,.53,.432],[5.24,-1,3,.38,.48],
  [5.66,-1,2,.58,.42],[6.14,-1,1,.51,.46],[6.86,-1,0,.55,.41],
  [7.52,1,3,.38,.47],[7.71,1,4,.49,.42],[8.03,1,5,.49,.46],
  [8.26,-1,5,.42,.39],[8.43,-1,6,.43,.44],[8.6,1,6,.54,.36]
]
export function panePosition(side:number,index:number){
  return {x:side*1.376,z:-1.55+index*1.133}
}
export const impacts=[...windows.map(w=>w[0]),8.94,9.8,breaksAt,14.74]
const cameraKeys=[
  [-.1,0,-.09],[.55,0,-.107],[1.37,-2.12,-.046],[2.41,-2.066,-.041],
  [3.39,-1.562,.011],[4.06,-1.003,.06],[4.73,-.38,.37],
  [5.68,2.098,-.018],[6.15,1.58,-.052],[6.99,.924,.003],[7.68,.384,.27],
  [8.3,0,.18],[8.92,0,.019],[9.87,.064,.057],[10.46,0,.013],
  [11.33,-.096,-.013],[11.89,-.142,.035],[12.53,-.081,.056],[13.72,-.002,.031],
  [14.82,.02,.148],[15.48,.811,-.007],[16.96,0,-.083],[20,.01,-.033],[22,0,-.111]
]
export function gaze(t:number){
  for(let i=1;i<cameraKeys.length;i++){
    const a=cameraKeys[i-1],b=cameraKeys[i]
    if(t<=b[0]){
      const f=step(t,a[0],b[0])
      return [lerp(a[1],b[1],f),lerp(a[2],b[2],f)]
    }
  }
  return [0,-.08]
}

type Cue=[number,Effect,number?,{x:number;z:number}?]
export const cues: Partial<Record<Phase,Cue[]>>={
  reading:[[.23,'writing'],[.56,'ink'],[1.92,'ink'],[3.1,'ink'],[4.4,'ink'],[5.85,'ink'],[6.02,'whisper',.81],[hornAt,'horn',-.37]],
  intrusion:[[.25,'pulse'],[windowHits[0],'ambush',-.14],[windowHits[1],'pound',.27],[windowHits[1],'pursuit'],
    [windowHits[2],'splinter'],[3.54,'gasp']],
  exit:[[.11,'pulse'],[.69,'pulse'],[1.25,'pulse'],[1.72,'scramble',-.54],[2.26,'pulse'],
    [2.76,'pulse'],[3.11,'crawl',.52],[3.5,'pulse'],[3.95,'pulse'],[4.35,'pulse'],[4.72,'pulse']],
  caught:[[captureAt,'grab']],
  street:[[.82,'horn',.38]],
  aisle:[[1.09,'rattle',.64],[4.03,'rattle',-.75]],
  villa:[[1.52,'shock',.38],[3.47,'gasp']],
  assault:[
    [.08,'tension'],[.5,'scrape',.84],[1.21,'snarl'],[3.73,'pulse'],...windows.map(([time,side,index]):Cue=>[time,'glass',side*.87,panePosition(side,index)]),
    [4.36,'roof',.32],[4.74,'scrape',-.69],[5.61,'snarl'],[6.23,'pulse'],[7.23,'roof',-.52],[7.55,'crawl'],
    [8.84,'lunge',-.12],[8.94,'glass',-.24],[9.8,'glass',.37],
    [10.04,'silence'],[10.45,'pulse'],[11.26,'pulse'],
    [breaksAt,'shatter',.12],[12.05,'reach',.16],[14.41,'pulse'],[14.65,'swerve'],[16.37,'gasp'],[18.69,'brakes']
  ]
}
const rideLines:[number,string][]=[
  [0,'Có ai… đang bò trên thành xe.'],[1.6,''],[3.63,'Nó đang trèo lên nóc!'],
  [5.53,''],[6.63,'Kính nứt hết rồi!'],[8.75,''],[10.28,'Im rồi sao…'],
  [11.42,''],[15.89,'Kìa… hết sương rồi.'],[18.52,'Phía trước là một căn biệt thự.']
]
function line(t:number,lines:[number,string][]){
  let result=''
  for(const [delay,text] of lines)if(t>=delay)result=text
  return result
}
export function caption(phase:Phase,t:number,name:string,ducked:boolean,near:boolean,reborn=false){
  switch(phase){
    case 'wake':return reborn?(t>.89?'Sao mình lại ở đây… Mình đã chết rồi mà?':''):t>1.82?'Mình ngủ quên trên sofa từ lúc nào vậy…':''
    case 'rise':return 'Ai vừa gõ cửa?'
    case 'reading':return t<1.77?'':t<4.23?'Khi cậu mở lá thư này, lời nguyền đã ứng nghiệm.':t<7.8?'Xe đang chờ dưới cửa sổ. Đừng để trống ghế thứ bảy.':''
    case 'desk':return near?'Gửi '+name+'… Sao lại là nét chữ của mình?':
      t>1.24?'Trên bàn có một phong thư. Mình đâu có để nó ở đó.':''
    case 'intrusion':return t<windowHits[0]?'':t<windowHits[2]?'Nó đang đập cửa sổ!':'Chạy mau!'
    case 'exit':return near?'Mở cửa ngay!':'Ra cửa trước khi nó bắt được mình!'
    case 'street':return near?'Không thấy tài xế. Cửa vẫn mở.':'Xe số 07. Tại sao nó lại đợi đúng trước cửa nhà mình?'
    case 'aisle':return line(t,[[0,'Bốn nam, ba nữ. Vừa đủ bảy người.'],[2.94,'Ai cũng cầm một lá thư giống hệt mình.'],[5.81,'Vô lăng tự xoay… Ai đang lái xe?'],[9.2,'Cột mốc số 7. Mình đã đi qua đây bao nhiêu lần rồi?']])
    case 'assault':return t>=13.48&&t<15.41?(ducked?'Nó vừa lướt qua gáy mình.':'Buông ra!'):line(t,rideLines)
    case 'stop':return 'Xe dừng rồi. Phải xuống ngay.'
    case 'villa':return line(t,[[0,'Người kia vừa chạy vào màn sương…'],[2.08,'Trên cột đèn giao thông… người ấy bị lột da rồi!'],[4.9,'Sương đang tràn qua cổng. Phải vào trong thôi.'],[9.4,'Căn biệt thự đen kịt là chỗ trú duy nhất.']])
    default:return ''
  }
}
