import {deathFrame,deathSounds,rebirth} from '../core/death.ts'
import type {Body} from './physics.ts'
import {move,elevation,lastDoor,shutterZ,study,studyX,rooms,plan,rise,type Access,type Level,type Pose} from './layout.ts'
import type {Noise} from './sound.ts'

import {Rooms,frontDoor} from './rooms.ts'
import {Branches,outcomes,type Ending,type RecordOfCare} from './branches.ts'
import {supper} from './distress.ts'
import {echoes,type Echo} from './echoes.ts'
import {badEnding,coachExit,coachSound,coachStop,endingTime,falseRide,sacrifice,signalTiming,transfer,trueRide,waterTiming} from './finale.ts'

const acts=[
  'welcome','bed','dinner','towel','care','window','visit',
  'shutter','missing','fork','cook','taste','plain','feed','evidence','second','switch','wind','listen','ascent',
  'study','rescue','carry','grab','safe','voices','signal','loss','water','drink','watch','arrival','offer','wait','escape','onboard','transfer','aboard'
] as const
export type Act=typeof acts[number]
function spot(level:Level,x:number,z:number,h:number,range=2.03){return {level,x,z,h,range}}
function inOffice(x:number,z:number,h:number,range=1.92){
  const pt=study(x,z)
  return spot(2,pt.x,pt.z,h,range)
}
export const spots={
  double:spot(0,-3.09,-2.18,1.48,1.76),
  force:spot(1,-5.61,-6.45,1.11,1.84),bolt:spot(1,2.18,-4,1.04,1.31),
  key:spot(0,3.75,9.23,.94,1.61),landing:spot(2,-2.9,6.91,1.5),
  sun:spot(2,1.36,-4.85,1.45,1.9),moon:spot(2,-1.4,-6.96,1.45,1.9),
  nap:spot(1,5.99,-2.91,.89,1.8),cup:spot(1,5.55,-5.41,1.17,1.94),basin:spot(1,2.35,-5.04,1.01,1.36),
  candle:spot(1,4.91,-5.32,1.19,1.94),
  bell:spot(1,-4.4,-6.58,1.06,1.78),thread:spot(1,5.93,lastDoor+1.36,.83,2.16),
  mirror:spot(0,4.5,-3.57,1.48,4.34),cookReal:spot(0,3,-.54,1.41,1.99),cookFalse:spot(0,6,-.54,1.41,1.99),
  spill:inOffice(0,-12.62,.93,2.32),
  short:inOffice(.77,-19.37,1.58),long:inOffice(.77,-19.37,1.58),
  bind:inOffice(-2.26,-18.44,.97,2.35),
  hostess:spot(0,.84,11.73,1.45,2.63),pond:spot(0,-4.24,15.45,.09,2.84),
  tray:spot(0,-6.41,.71,1.26),bag:spot(0,-6.39,-.78,1.18),rack:spot(0,2.96,9.23,.63),
  pan:spot(0,-5.36,2.79,1.24),beef:spot(0,-5.97,2.89,1.02),rice:spot(0,-3.79,2.89,1.05),
  table:spot(0,-4.44,2.91,1.02),bus:spot(0,coachStop.x,coachStop.z,1.28,coachStop.range),
  iron:spot(1,-2.54,0,1.23),light:spot(1,-1.49,-.2,1.34,1.7),
  elder:spot(1,-5.64,-6.59,1,2.23),cloth:spot(1,-3.39,-2.84,.91,1.72),
  vuNgung:spot(1,supper.vuNgung.x,supper.vuNgung.z,.78,2.17),
  droppedBowl:spot(1,supper.bowl.x,supper.bowl.z,.13,1.63),
  bedWindow:spot(1,supper.window.x,supper.window.z,1.51,2.57),
  fork:spot(1,-4.039,-6.83,.92,1.94),bars:spot(1,-7.15,-6.11,1.63),
  window:spot(1,7.14,-4,1.43),door:spot(1,1.73,-4,1.14,1.81),ceiling:spot(1,4.2,-4.5,3.23,2.6),
  shutter:spot(1,0,shutterZ,1.51),body:spot(1,5.34,lastDoor+.72,1.04,2.36),
  bones:inOffice(-2.55,-15.29,.36,2.17),book:inOffice(-2.41,-18.15,.92),
  pendant:inOffice(0,-19.35,1.61),letter:inOffice(.77,-19.37,1.58),
  rest:inOffice(2.59,-14.07,.65,2.25),flask:inOffice(2.46,-16.58,.92),
  sill:inOffice(0,-12.62,1.48,2.4),friend:inOffice(-1.82,-13.64,1.06,2.38),
  floorBelow:spot(1,4.1,9.82,1.28),foyerBelow:spot(0,.5,9.52,1.17)
}
export type Spot=keyof typeof spots
export type Target={id:Spot;verb:string;optional:boolean}&typeof spots[Spot]
const safe:Act[]=['welcome','bed','dinner','towel','care','window','shutter','missing','fork','cook','taste','plain','feed','evidence','second','switch','ascent','study','rescue','carry','safe','voices','signal','water','drink','watch','arrival','offer','onboard','transfer']
interface Save {doors?:[number,boolean][];act:Act;p:Pose;found:Spot[];cycle?:number;memory?:string;care?:RecordOfCare}
const start:Pose={x:0,z:20.54,level:0,yaw:0,pitch:.09}
type Footprint={x:number;y:number;z:number;t:number;yaw:number}
type Voice={speaker:string;words:string;duration:number;source?:Spot}
type PlayNoise=(n:Noise,x?:number,z?:number,y?:number)=>void
const sources:Partial<Record<Echo,Spot>>={
  kitchen:'double',double:'cookFalse',doorA:'door',doorB:'door',decoyBell:'door',
  watched:'door',beg:'spill',reply:'floorBelow',learn:'bell',forced:'elder',recover:'rest',
  share:'rest',farewell:'rest'
}

export class Story {
  readonly p:Pose={...start}
  cycle=0
  branch=new Branches()
  rooms=new Rooms(this)
  ending?:Ending
  endings:Ending[]=[]
  get rescued(){return this.since('water')&&this.found.has('bind')}
  get canBind(){return this.found.has('thread')&&this.found.has('bell')&&this.found.has('cookReal')}
  get canTakeThread(){return this.day===2&&this.since('missing')&&!this.since('wind')&&!this.found.has('thread')}
  get doubles(){return this.since('evidence')&&!this.since('wind')&&!this.found.has('cookReal')&&!this.found.has('cookFalse')}
  get warning(){return this.branch.warning(this)}
  get won(){return this.ending==='hidden'||this.ending==='normal'}
  get onCoach(){return this.act==='onboard'||this.act==='aboard'}
  get canStepOff(){return this.act==='onboard'&&this.age>=falseRide.exit&&this.age<falseRide.departure}
  get canLeave(){return !!this.ending&&this.ending!=='false'&&this.age>=endingTime[this.ending]}
  death?:ReturnType<typeof deathFrame>
  private trail:Footprint[]=[]
  pursuer?:Footprint
  // Updated by the stage. A guest still crossing the porch keeps the door open.
  leaving=false
  admitting=false
  hanging=false
  friend?:Pick<Pose,'x'|'z'>
  private prompted=false
  private readonly key:string
  private readonly sound:PlayNoise
  private checkpoint:Save
  readonly found=new Set<Spot>()
  private queue:Voice[]=[]
  mouth=0
  private readonly voiceLength:(line:string)=>number
  act:Act='welcome'
  age=0
  time=0
  flash=0
  blackout=0
  failure=''
  deadTime=0
  stored=true
  private startle=0
  private heartbeat=0
  private nextAmbient=11
  private heardAtLanding=false
  private restoredSupper=false
  private passed=false
  private slipping=false
  private delay=0
  private safeAfter=0
  private rush=0
  private nextPursuitStep=0
  private lastCue=''
  private cueTime=0
  private readonly go:(rescued:boolean)=>void

  constructor(name:string,sound:(p:Pose)=>PlayNoise,go:(rescued:boolean)=>void,voiceLength:(line:string)=>number=()=>0){
    this.voiceLength=voiceLength
    this.key='qx-estate-v1:'+name
    this.sound=sound(this.p)
    this.go=go
    this.checkpoint={act:'welcome',p:{...this.p},found:[]}
    try{
      const history=JSON.parse(localStorage.getItem(this.key+':endings')||'[]')
      if(Array.isArray(history))this.endings=history.filter(e=>Object.hasOwn(outcomes,e))
      const data:Save=JSON.parse(localStorage.getItem(this.key)||'null')
      if(data&&safe.includes(data.act)&&[0,1,2].includes(data.p.level)&&
        [data.p.x,data.p.z,data.p.yaw,data.p.pitch].every(Number.isFinite)&&
        Math.abs(data.p.x)<9&&Math.abs(data.p.z)<31&&Array.isArray(data.found)){
        this.act=data.act
        this.rooms=new Rooms(this,data.doors)
        if(plan(data.p.level,this.access).contains(data.p))this.checkpoint=data
      }
    }catch{this.stored=false}
    this.restore()
  }
  since(act:Act){return acts.indexOf(this.act)>=acts.indexOf(act)}
  get day(){return this.since('arrival')?5:this.since('water')?4:this.since('voices')?3:this.since('shutter')?2:1}
  get dark(){return this.since('wind')&&this.day===2||this.day===5}
  get night(){return this.day===1&&this.since('window')||this.day===2&&this.since('switch')||this.day===5}
  get storm(){return this.since('window')&&(this.act!=='window'||!this.distress||this.age>=3.83)}
  get distress(){return this.act==='towel'||this.act==='care'||this.act==='window'&&this.found.has('cloth')}
  private get examinedSupper(){return this.found.has('droppedBowl')||this.found.has('vuNgung')||this.found.has('bedWindow')}
  get distressAlarm(){return this.distress&&(this.act!=='towel'||this.age>=supper.drop||this.restoredSupper)}
  get canTakeTowel(){return this.act==='towel'&&(this.age>=supper.cry||this.restoredSupper)}
  get closed(){return this.act==='visit'||this.act==='listen'}
  get refuge(){return this.since('safe')&&!this.since('escape')}
  get carrying(){return this.act==='carry'||this.act==='grab'}
  get chasing(){return this.act==='escape'}
  get seconds(){return Math.max(0,this.rush-this.age)}
  get danger(){return this.branch.danger||this.act==='wind'||this.act==='listen'||this.act==='grab'||this.act==='wait'||this.chasing}
  get voice(){return this.queue[0]}
  get voiceSource(){
    const id=this.voice?.source
    return id&&this.location(id)
  }
  get cue(){return this.rooms.reach>0?'Móng tay luồn qua khe cửa…':this.cueTime>0?this.lastCue:''}
  get access():Access{
    return {front:this.rooms.open(frontDoor),
      gate:this.branch.unlocked||this.since('wind'),shut:this.closed||this.branch.latched>0,refuge:this.refuge,lastRoom:this.act!=='shutter'}
  }
  get shutterOpen(){return !this.since('missing')||this.act==='second'&&!this.found.has('shutter')||this.since('wind')}
  get bladeZ(){
    if(this.act==='visit')return !this.passed?-4:-4-Math.min(24,Math.max(0,this.age-3.48)*5.1)
    if(this.act==='listen')return -4-4*Math.min(1,Math.max(0,(this.age-this.safeAfter+2.16)/1.64))
    return lastDoor+Math.min(27.5,this.age*4.81)
  }
  get shake(){return this.startle}
  get ready(){return this.delay<=0}
  get fatal(){return !!this.failure}
  get trapped(){return this.branch.intruder>10||!!this.ending||this.fatal||this.slipping||this.act==='grab'||this.onCoach}
  get stage(){
    if(this.day===5)return 'Nửa đêm'
    if(this.night)return 'Đêm'
    if(this.act==='second'||this.act==='care'||this.act==='towel')return 'Chạng vạng'
    return this.since('cook')&&this.day===2?'Trưa':'Ban ngày'
  }
  private restore(){
    this.act=this.checkpoint.act
    this.ending=undefined
    this.rooms=new Rooms(this,this.checkpoint.doors)
    this.branch=new Branches()
    this.branch.restore(this.checkpoint.care)
    this.cycle=Math.max(0,Math.floor(this.checkpoint.cycle||0))
    this.slipping=false;this.time=0;this.startle=0;this.heartbeat=0;this.nextAmbient=11
    this.heardAtLanding=false
    this.safeAfter=0;this.rush=0;this.nextPursuitStep=0;this.lastCue='';this.death=undefined
    this.trail=[];this.pursuer=undefined;this.friend=undefined;this.prompted=this.leaving=this.admitting=this.hanging=false
    Object.assign(this.p,this.checkpoint.p)
    this.found.clear()
    for(const id of this.checkpoint.found)this.found.add(id)
    this.restoredSupper=this.act==='towel'&&this.examinedSupper
    this.failure='';this.deadTime=0;this.flash=0;this.age=0;this.blackout=1.05
    this.queue=[];this.cueTime=0;this.delay=.38;this.passed=false
    if(this.act==='welcome'){
      if(this.cycle){
        this.blackout=1.36;this.delay=1.33
        this.say('','Sao mình lại ở đây… Mình đã chết rồi mà?')
        this.queue[0].duration=Math.max(this.queue[0].duration+1.08,5.15)
        if(this.checkpoint.memory)this.say('',this.checkpoint.memory,true)
      }
      this.say('Lưu Thừa Phong','Cá vẫn được cho ăn. Cỏ vừa mới cắt. Thế người ở đây đâu hết rồi?',true)
    }
    else if(this.act==='switch')this.say('Lá thư','Gió không thắp đèn. Mưa không đốt nến.')
    else if(this.act==='offer')this.say('Bà Vương','Chờ nó cúi xuống. Lúc ấy hãy lấy ngọc và chạy.')
    else if(this.act==='arrival')this.noise('horn')
    else if(this.onCoach||this.act==='transfer')this.blackout=.42
  }
  save(next:Save={doors:this.rooms.snapshot(),care:this.branch.snapshot(),act:this.act,p:{...this.p},found:[...this.found],cycle:this.cycle}){
    this.checkpoint=next
    try{localStorage.setItem(this.key,JSON.stringify(this.checkpoint))}catch{this.stored=false}
  }
  private enter(next:Act,fade=0){
    this.branch.transition(next)
    this.act=next;this.age=0;this.delay=.32;this.passed=false;this.prompted=false
    this.rooms.transition()
    if(fade){this.blackout=fade;this.cueTime=0;this.delay=.68;this.queue=[]}
    if(safe.includes(next))this.save()
  }
  // Offer one spoken nudge per scene, after a pause or an explicit request.
  // Never talk over a clue, the sound at the door or the player's own memory.
  prompt(){
    if(this.ending||this.prompted||this.voice||this.fatal||this.danger||this.blackout>0||this.closed)return
    if(this.act==='towel'&&!this.distressAlarm)return
    this.prompted=true
    switch(this.act){
      case 'welcome':this.say('Lưu Thừa Phong','Đủ bảy người rồi. Lại đây, bà ấy đang chờ chúng ta đấy.');break
      case 'bed':this.say('Lưu Thừa Phong','Theo tôi. Lên hết cầu thang rồi rẽ trái, ngay đối diện phòng tôi.');break
      case 'dinner':this.say('Nghiêm Ấu Bình','Để tôi vo gạo. Cậu tìm hộ tôi túi có nhãn thăn bò nhé.');break
      case 'towel':
        if(this.p.level===0)this.say('Lưu Thừa Phong','Lên mau! Khăn lau trên bàn cạnh cửa phòng bà.',false,'cloth')
        else if(!this.found.has('vuNgung'))this.say('Lưu Thừa Phong','Tôi đỡ cô ấy. Cậu lấy giúp tôi cái khăn, ngay cạnh cửa ấy.',false,'vuNgung')
        break
      case 'window':this.say('Lưu Thừa Phong','Tôi canh cửa. Cậu xem giúp tôi cái chốt cửa sổ bên kia.');break
      case 'shutter':this.say('Lưu Thừa Phong','Khoan. Cậu nghe thấy tiếng gió ở cuối hành lang không?');break
      case 'ascent':this.say('Lưu Thừa Phong','Tôi theo sau. Nhẹ chân thôi, đi qua cửa sắt.');break
      case 'study':this.say('Lưu Thừa Phong','Cậu tìm thấy gì thì đưa tôi xem với.');break
      case 'carry':this.say('','Cố thêm chút nữa… Qua cửa thư phòng là tới.');break
    }
  }
  private say(speaker:string,words:string,also=false,source?:Spot){
    const last=this.voice
    const finish=last&&last.duration<1.24&&!this.danger&&this.act!=='aboard'
    if(!also)this.queue=finish?[last]:[]
    this.queue.push({speaker,words,source,duration:Math.max(2.68,words.length*.052,this.voiceLength(words)+.5)})
  }
  echo(key:Echo,also=false){
    const [speaker,line]=echoes[key]
    this.say(speaker,line,also,sources[key])
  }
  finish(ending:Ending){
    if(this.ending||this.fatal)return
    this.rooms.reset()
    this.ending=ending
    if(!this.endings.includes(ending))this.endings.push(ending)
    try{localStorage.setItem(this.key+':endings',JSON.stringify(this.endings))}catch{this.stored=false}
    if(ending==='false'){
      this.act='aboard'
      this.saveRebirth('busMemory')
      return
    }
    this.age=0;this.queue=[];this.blackout=0;this.cueTime=0
    if(ending==='bad'){
      // Cut back to the bedside even when the player abandoned the errand downstairs.
      Object.assign(this.p,this.day===4?{level:2,x:4.62,z:5.06}:{level:1,x:-4.38,z:-4.93})
      this.saveRebirth('memoryBad')
      return
    }
    this.act='aboard'
    this.blackout=.35
    try{localStorage.removeItem(this.key)}catch{this.stored=false}
  }
  private saveRebirth(memory:Echo){
    this.save({act:'welcome',p:{...start},found:[],cycle:this.cycle+1,memory:echoes[memory][1]})
  }
  private board(){
    const {p}=this
    if(p.level!==0||Math.hypot(p.x-coachStop.x,p.z-coachStop.z)>=coachStop.range)return
    if(this.act==='transfer'){
      this.finish(this.rescued?'hidden':'normal')
      return
    }
    this.pursuer=undefined
    this.trail=[]
    Object.assign(p,coachExit)
    this.enter('onboard',.48)
  }
  private location(id:Spot){
    const point=spots[id]
    if(this.branch.intruder&&(id==='cup'||id==='basin'||id==='nap'))return {...point,z:point.z+this.branch.intruderZ+4}
    if(id==='friend'&&this.friend)return {...point,...this.friend}
    if(id==='cookReal'||id==='cookFalse')return {...point,x:this.branch.cookX(id==='cookReal')}
    return point
  }
  noise(n:Noise,id?:Spot,cue=''){
    const s=id&&this.location(id)
    this.noiseAt(n,s?.x,s?.z,cue,s?rise*s.level+s.h:undefined)
  }
  noiseAt(n:Noise,x?:number,z?:number,cue='',y?:number){
    this.sound(n,x,z,y)
    if(cue){this.lastCue=cue;this.cueTime=2.36}
    if(n==='bang'||n==='attack')this.startle=.42
  }
  die(why:string,recall?:Echo){
    if(this.fatal)return
    this.rooms.reset()
    this.failure=why;this.deadTime=0;this.death=deathFrame(0)
    this.cueTime=0;this.queue=[];this.blackout=0;this.flash=0;this.noise('attack')
    // Commit the new life immediately. Pausing or reloading during the fall
    // must never put the player back in the encounter they just lost.
    const memory=this.act==='wait'?'Viên ngọc… Lúc mình tháo nó, thứ đứng ở cửa vẫn chưa cúi xuống.':
      this.chasing?'Mình vẫn nghe thấy còi xe. Bàn tay ấy túm lấy mình từ phía sau…':
      this.act==='listen'||this.act==='ascent'?'Lúc mình mở cửa, tiếng dao vẫn còn ở ngay bên tai…':
      'Gió lùa qua hành lang… Mình phải về phòng A trong bóng tối.'
    this.save({act:'welcome',p:{...start},found:[],cycle:this.cycle+1,memory:recall?echoes[recall][1]:memory})
  }
  private get nearA(){return this.p.level===1&&this.p.x>2.15&&Math.abs(this.p.z+4)<1.9}
  get intent(){
    if(this.branch.hunt)return 'Tầng hai · Phòng A có chốt. Tìm chỗ khuất nếu không kịp quay về.'
    if(this.branch.sending)return 'Gõ ba tiếng theo nhịp đã hẹn với Ấu Bình.'
    if(this.branch.loop)return 'Dấu chân lùi về phía cầu thang. Đọc ngược hai dấu sáp.'
    if(this.branch.unlocked)return 'Lên tầng ba tìm đường thoát khỏi hành lang lặp.'
    switch(this.act){
      case 'welcome':return 'Căn nhà duy nhất có người đón khách'
      case 'bed':return 'Bà lão nằm ở phòng đối diện phòng A, tầng hai.'
      case 'dinner':return 'Trong bếp dưới nhà có hai tủ lạnh. Tìm thịt bò có nhãn.'
      case 'towel':return !this.distressAlarm?'Vũ Ngưng đang mang phần ăn lên tầng hai.':
        this.p.level===0?'Tiếng thét vọng xuống theo cầu thang.':
          this.p.x> -1.66?'Cửa phòng bà ở bên trái, đối diện phòng A.':
            this.found.has('vuNgung')?'Khăn sạch vẫn ở trên bàn gần cửa.':'Vũ Ngưng ngồi co ro bên bát đổ. Có khăn sạch trên bàn gần cửa.'
      case 'care':return 'Bà Vương vẫn nhìn ra cửa sổ. Đến cạnh giường với chiếc khăn.'
      case 'window':return 'Ở cùng Thừa Phong đêm nay. Gió lùa qua cửa sổ phòng A.'
      case 'visit':return 'Nghe sát cửa. Cái bóng dưới khe đang đi đâu?'
      case 'shutter':return 'Gió thổi từ cuối hành lang. Kiểm tra chốt cửa chớp.'
      case 'missing':return 'Cửa phòng G đang mở. Vũ Ngưng đâu rồi?'
      case 'fork':return 'Có gì sáng trên tủ đầu giường bà?'
      case 'cook':return 'Dưới bếp có cả cháo bò lẫn cháo trắng. Bà đã phản ứng thế nào với thịt hôm qua?'
      case 'taste':return 'Đến gần bà lão. Bà đang cố nói điều gì đó.'
      case 'plain':return 'Thử đổi sang cháo trắng ở đầu kia bàn bếp.'
      case 'feed':return 'Đưa bát cháo trắng đến giường bà.'
      case 'evidence':return 'Chủ nhà kể có ba người. Xem họ để lại gì ở lối vào và trong bếp.'
      case 'second':return 'Lại có gió. Kiểm tra cửa chớp và người nằm trong phòng G.'
      case 'switch':return 'Công tắc trên chiếu nghỉ cạnh cửa sắt. Tắt đèn khi đã sẵn sàng qua đêm.'
      case 'wind':return 'Gió không thắp đèn…'
      case 'listen':return 'Đợi tiếng kim loại dừng trước phòng kế bên.'
      case 'ascent':return 'Cửa sắt đã mở. Qua đó lên tầng ba khi nó còn ở phòng B.'
      case 'study':return 'Một căn phòng sạch cuối hành lang. Tìm người bị bỏ lại, nhật ký và ngọc.'
      case 'rescue':return 'Thừa Phong lo thức ăn. Đưa bà Vương lên thư phòng.'
      case 'carry':return 'Đừng quay lại. Cõng bà qua ngưỡng thư phòng.'
      case 'grab':return ''
      case 'safe':return 'Nhìn kỹ người vừa cứu mình. Anh ấy giống người trong ảnh.'
      case 'voices':return 'Tiếng người vọng lên từ dưới ngưỡng cửa.'
      case 'signal':return this.canBind&&!this.found.has('bind')?'Sợi chỉ ở bàn viết. Dây rèm bên cửa sổ đã sờn.':'Thử gửi tin qua song cửa.'
      case 'loss':return this.found.has('bind')?'Đầu dây kéo về phía cửa sổ tầng dưới.':'Lắng nghe phía dưới cửa sổ.'
      case 'water':return 'Chia phần nước cuối cùng trên bàn.'
      case 'drink':return 'Đỡ bà Vương uống nước.'
      case 'watch':return 'Qua một ngày nữa bên cửa sổ có song sắt.'
      case 'arrival':return 'Còi dưới sân. Có tiếng kim loại ở cửa thư phòng.'
      case 'offer':return 'Bà Vương muốn nói chuyện với bạn.'
      case 'wait':return this.feeding?'Tiếng dao đã hạ xuống. Huyết ngọc vẫn ở cửa sổ.':'Nhìn vào ngưỡng cửa. Đợi tiếng dao hạ xuống sát sàn.'
      case 'escape':return this.p.level===0&&this.p.z>15?'Chạy ra cổng.':'Xuống hai lượt thang rồi chạy thẳng ra cổng!'
      case 'transfer':return this.age>=transfer.stop?'Lên xe khi đã dừng hẳn.':'Đợi xe dừng hẳn.'
      case 'onboard':case 'aboard':return ''
    }
  }
  targets(){
    const list:Target[]=[]
    if(this.ending||this.fatal||this.onCoach||this.rooms.view)return list
    const add=(id:Spot,verb:string,optional=false)=>{
      if(!list.some(t=>t.id===id))list.push({...this.location(id),id,verb,optional})
    }
    if(this.act==='escape'||this.act==='transfer'){
      if(this.act==='escape'||this.age>=transfer.stop)add('bus','Lên xe')
      return list
    }
    if(this.branch.targets(this,add))return list
    const todo=(id:Spot,verb:string)=>{if(!this.found.has(id))add(id,verb)}
    const seen=(id:Spot)=>this.found.has(id)
    switch(this.act){
      case 'welcome':add('hostess','Nhận lời chăm bà năm ngày');add('pond','Nhìn xuống hồ cá',true);break
      case 'bed':add('elder','Ghé xuống bên giường');break
      case 'dinner':add('tray','Lấy phần bò có nhãn');break
      case 'towel':
        if(this.distressAlarm&&!seen('vuNgung'))add('vuNgung','Đỡ Vũ Ngưng')
        add('cloth','Lấy khăn sạch')
        break
      case 'care':add('elder','Lau mặt và kéo chăn');break
      case 'window':add('window','Cài chốt cửa sổ');break
      case 'visit':add('door','Áp tai xuống khe cửa');break
      case 'shutter':add('shutter','Chốt hai cánh cửa');break
      case 'missing':add('body','Nhận diện người nằm dưới đất');break
      case 'fork':add('fork','Xem thứ nằm cạnh bình nước');break
      case 'cook':add('beef','Bưng cháo bò');add('rice','Bưng cháo trắng',true);break
      case 'taste':add('elder','Đút cháo và lắng nghe');break
      case 'plain':add('rice','Đổi sang cháo trắng');add('pan','Kiểm tra thịt trong nồi',true);break
      case 'feed':add('elder','Đút cháo trắng cho bà');break
      case 'evidence':todo('rack','Xem các đôi giày');todo('bag','Lật lớp đá trên túi thịt');break
      case 'second':todo('shutter','Cài lại chốt từ bên trong');todo('body','Kiểm tra phòng G lần nữa');break
      case 'switch':add('light','Tắt đèn · bắt đầu đêm');break
      case 'wind':add('door','Lách vào phòng A');add('light','Bật đèn',true);break
      case 'listen':add('door','Mở cửa thật khẽ');break
      case 'ascent':case 'study':
        todo('book','Đọc nhật ký năm 2037');todo('bones','Nhìn kỹ bộ xương và gấu bông');todo('pendant','Xem miếng ngọc đỏ')
        break
      case 'rescue':add('elder','Cõng bà Vương');break
      case 'carry':add('sill','Gọi Thừa Phong');break
      case 'safe':if(!this.hanging)add('friend','Đối chiếu ảnh trong thư');break
      case 'voices':add('sill','Gọi những người còn sống');break
      case 'signal':add('letter',seen('bind')?'Thả sổ · gõ nhịp chuông':'Thả sổ bằng dây rèm đã sờn');break
      case 'water':add('flask','Chia nước và thức ăn');break
      case 'drink':add('rest',seen('spill')?'Đỡ bà uống ngụm cuối':'Đỡ bà uống nước');break
      case 'watch':add('pendant','Ngồi canh bên song sắt');break
      case 'arrival':add('sill','Nhìn qua ngưỡng cửa');break
      case 'offer':add('rest','Cúi xuống nghe bà Vương');break
      case 'wait':add('pendant',this.feeding?'Gỡ huyết ngọc':'Gỡ ngọc ngay');break
    }
    if(this.distressAlarm){
      if(this.act==='care'&&!seen('vuNgung'))add('vuNgung','Hỏi Vũ Ngưng có sao không',true)
      if(!seen('droppedBowl'))add('droppedBowl','Nhìn phần ăn đổ',true)
      if(!seen('bedWindow'))add('bedWindow','Nhìn theo hướng bà Vương',true)
    }
    if((this.act==='window'||this.day===2&&!this.since('wind'))&&!seen('bell'))add('bell','Cho bà uống nước · nghe chuông',true)
    if(this.canTakeThread)add('thread',this.since('second')?'Nhặt khuyên và chỉ đỏ cạnh giường':'Gỡ sợi chỉ đỏ và khuyên tai',true)
    if(this.doubles&&this.branch.diningReady){
      add('mirror','Nhìn vào gương phòng ăn',true)
      for(const id of ['cookReal','cookFalse'] as const)add(id,'Nắm tay Ấu Bình',true)
    }
    if(this.act==='signal'&&this.canBind&&!seen('bind'))add('bind','Bện chỉ đỏ vào dây rèm',true)
    if(!this.since('switch')){
      add('iron','Thử khóa sắt',true)
      if(!this.distressAlarm||seen('bedWindow'))add('bars','Sờ song cửa',true)
      if(this.act!=='evidence'){
        add('bag',seen('bag')?'Xem lại túi thịt':'Thử mở tủ bên trái',true)
        add('rack','Nhìn kệ giày',true)
      }
      add('ceiling','Xem vết thấm',true)
      add('table','Kiểm tra dao nĩa',true)
      add('light','Xem công tắc',true)
    }
    if(this.act==='wind')add('iron','Bước qua cửa sắt',true)
    if(this.since('study')&&!this.chasing&&!this.since('wait'))add('book','Đọc lại cuốn sổ',true)
    return list
  }

  use(target?:Target){
    if(this.fatal)return
    if(this.ending){
      if(this.canLeave){
        if(this.won)this.go(this.ending==='hidden')
        else this.restore()
      }
      return
    }
    if(this.onCoach){
      if(!target&&this.canStepOff){
        Object.assign(this.p,coachExit)
        this.enter('transfer',.36)
        this.noise('coachDoor','bus')
      }
      return
    }
    if(!target||!this.ready||this.trapped)return
    const {id,optional}=target
    if(!this.targets().some(t=>t.id===id&&t.optional===optional))return
    if(id==='cloth'&&!this.canTakeTowel)return
    const has=(id:Spot)=>this.found.has(id)
    const both=(a:Spot,b:Spot)=>has(a)&&has(b)
    if(this.branch.sending){
      this.delay=.22
      if((id==='short'||id==='long')&&this.branch.tap(this,id))this.enter('loss')
      return
    }
    this.delay=.42
    if(this.branch.use(this,id))return
    if(id==='vuNgung'||id==='droppedBowl'||id==='bedWindow'){
      this.found.add(id)
      if(id==='vuNgung')this.noise('sigh',id,'Vũ Ngưng níu lấy tay áo. Cô đang cố thở đều.')
      else if(id==='droppedBowl')this.noise('rustle',id,'Cơm còn ấm. Bên cạnh mảnh sứ là hai miếng thịt gần như nguyên vẹn.')
      else this.noise('drop',id,this.storm?'Bà vẫn nhìn lên vệt nước dài trên mặt kính.':'Bà nhìn lên vệt nước dài trên mặt kính. Ngoài trời vẫn chưa mưa.')
      this.save()
      return
    }
    if(optional){
      switch(id){
        case 'bell':
          this.branch.disturb(-12);this.found.add(id);this.noise('bell',id,'Hai ngắn, một dài.');this.echo('learn');this.save();return
        case 'thread':
          this.found.add(id);this.noise('paper');this.echo('thread');this.save();return
        case 'mirror':
          this.found.add(id);this.noise('gasp',id);this.echo('mirror');this.save();return
        case 'cookReal':case 'cookFalse':
          this.branch.disturb(id==='cookReal'?-14:48);this.found.add(id);this.noise(id==='cookReal'?'bell':'bang',id)
          this.echo(id==='cookReal'?'proper':'wrong')
          this.save();return
        case 'bind':
          this.found.add(id);this.noise('paper');this.echo('bind');this.save();return
        case 'pond':this.say('','Cá chép bơi theo người. Hình như chúng vừa được cho ăn.');return
        case 'iron':
          if(this.act==='wind'){this.die('Nó vẫn ở chân cầu thang. Phải để nó đi qua phòng A trước.');return}
          this.branch.disturb(7);this.noise('latch',id);this.say('','Khóa sắt lạnh buốt. Chủ nhà cấm lên tầng ba.');return
        case 'bars':this.say('','Song sắt ở một căn phòng dành cho người không thể tự đi lại.');return
        case 'rack':
          this.found.add(id)
          this.say('','Giày phụ nữ còn nguyên đế. Không một đôi giày đàn ông.')
          this.save();return
        case 'ceiling':this.noise('drop',id);this.say('Lưu Thừa Phong','Tầng trên có ai ở đâu. Sao trần lại rỉ nước đỏ thế này?');return
        case 'light':
          if(this.act==='wind'){this.noise('latch');this.die('Gió ùa vào đúng lúc đèn bật. Hãy để hành lang tối.');return}
          if(this.day===1)this.say('Vương Vũ Ngưng','Tắt ở đây rồi tôi phải đi cả dãy về phòng G một mình à?')
          else this.say('','Vũ Ngưng để đèn sáng suốt đêm qua.')
          return
        case 'bag':
          this.found.add(id);this.noise('door',id)
          this.say('','Một lớp đá phủ kín. Có mấy sợi đen dính trong thịt. Không có nhãn.')
          this.save();return
        case 'table':if(this.night)this.branch.disturb(14);this.noise('cut',id)
          this.say('Lưu Thừa Phong',this.day===1?'Nghe này. Dao ăn bò. Mài cái này lên nĩa là cả nhà nghe thấy.':'Thiếu đúng một con dao và một cái nĩa. Tối qua tôi tự tay rửa cả bộ.');return
        case 'pan':this.say('Nghiêm Ấu Bình','Cháo ninh đến nát rồi. Bà chê thịt nào còn sống chứ?');return
        case 'rice':
          this.enter('feed');this.noise('latch',id);this.say('','Cháo trắng. Không còn một miếng thịt.')
          return
        case 'book':this.noise('paper');this.say('Nhật ký','Bà ngoại đã mất. Mẹ treo ngọc ở cửa sổ rồi dặn cả mình và bà Vương đừng mở cho bất kỳ ai.');return
      }
    }
    switch(this.act){
      case 'welcome':
        this.enter('bed');this.noise('door')
        this.say('Chủ nhà','Tôi đưa Đoàn Đoàn đi biển mừng sinh nhật. Chồng tôi đi vắng. Nhờ các cậu chăm mẹ tôi năm ngày.')
        this.say('Chủ nhà','Mẹ tôi nằm trên tầng hai. Mời các cậu theo tôi.',true)
        break
      case 'bed':
        this.enter('dinner');this.noise('gasp',id)
        this.say('Chủ nhà','Xuống bếp với tôi nào. Mẹ tôi thích ăn thịt, nhớ nấu nhiều một chút.')
        this.say('Chủ nhà','Có một chuyện phải nhớ kỹ. Tuyệt đối đừng lên tầng ba.',true)
        this.say('Tiết Quy Trạch','Chia việc đi. Ai ở lại chăm bà đây?',true)
        this.say('Vương Vũ Ngưng','Tôi trông bà cho. Mọi người xuống bếp lấy thịt làm cơm đi.',true)
        break
      case 'dinner':
        this.found.add('tray')
        this.enter('towel',1.18);this.noise('latch',id)
        this.say('Lưu Thừa Phong','Bữa tối để tôi lo. Vũ Ngưng, nhớ đem phần của bà lên nhé.')
        break
      case 'towel':
        this.found.add('cloth')
        this.enter('care');this.noise('rustle',id)
        break
      case 'care':
        this.found.add('cloth')
        this.enter('window');this.noise('rustle',id)
        this.say('Vương Vũ Ngưng','Bà nôn hết. Lúc nãy bà mở miệng, tôi nghe như… “thịt nhạt”.',false,'vuNgung')
        this.say('Vương Vũ Ngưng','Từ công tắc đến phòng G xa quá. Cứ để đèn sáng cho tôi nhé.',true)
        this.say('Lưu Thừa Phong','Mưa rồi. Đêm nay tôi sang ngủ chung với cậu ở phòng A.',true)
        break
      case 'window':
        this.enter('visit');this.noise('latch');this.noise('door','door')
        this.say('Lưu Thừa Phong','Suỵt. Bóng dưới cửa kìa… Có nghe thấy tiếng chân nào không?')
        break
      case 'visit':
        if(!this.passed){this.passed=true;this.age=0;this.queue=[];this.noise('gasp')}
        this.rooms.peek(0)
        break
      case 'shutter':
        this.enter('missing');this.noise('latch')
        this.say('','Chốt nằm phía trong. Bên ngoài chỉ là khoảng không hai tầng.')
        break
      case 'missing':
        this.enter('fork');this.noise('bang',id)
        if(has('thread'))this.say('','Tai cô có vết rách ngay chỗ chiếc khuyên vàng hôm qua. Là Vũ Ngưng.')
        else {
          this.say('Nha Mạt','Chiếc khuyên vàng… Vũ Ngưng! Tối qua cô ấy còn nhờ tôi để đèn.')
          this.echo('glint',true)
        }
        this.say('Bắc Đảo','Bà già còn ở phòng đối diện không? Đi xem!',true)
        break
      case 'fork':
        this.enter('cook');this.noise('cut',id)
        this.say('Nha Mạt','Dao và nĩa ăn bò! Sao lại đặt ở đây?')
        this.say('Lưu Thừa Phong','Sạch quá. Tôi vừa tìm khắp dưới bếp. Mang cháo lên thử xem bà nói gì.',true)
        break
      case 'cook':
        this.enter('taste');this.noise('latch')
        this.say('Nghiêm Ấu Bình','Nóng đấy. Thịt bò đã chín nhừ rồi.')
        break
      case 'taste':
        this.enter('plain');this.noise('gasp','elder')
        this.say('Bà lão','Thịt… chưa… chín…')
        this.say('','Bà mím chặt môi. Dưới bếp còn một bát chỉ có gạo.',true)
        break
      case 'plain':this.enter('feed');this.noise('latch');this.say('','Cháo trắng. Không còn một miếng thịt.');break
      case 'feed':
        this.enter(both('rack','bag')?'second':'evidence');this.noise('sigh',id)
        this.say('','Bà nuốt từng thìa rồi nhìn về phía cửa. Hình như bà đang cố báo điều gì.')
        this.noise('short','mirror','Từ phòng ăn vọng lên một tiếng thìa chạm bát.')
        break
      case 'evidence':
        this.found.add(id)
        if(id==='bag'){
          this.noise('door')
          this.say('Lưu Thừa Phong','Đừng lấy thêm thịt trong này. Sợi đen ấy là tóc người.')
        }else this.say('','Vợ chồng và con gái mà chỉ có giày nữ mới tinh. Cũng chẳng có ảnh gia đình.')
        if(both('rack','bag'))this.enter('second')
        else this.save()
        break
      case 'second':
        this.found.add(id)
        if(id==='body'){
          this.noise('gasp')
          this.say('Lưu Thừa Phong','Không còn khuyên vàng nữa. Người ở đây bây giờ là Nha Mạt.')
        }else{
          this.noise('latch')
          this.say('','Khi cửa bật, bà vẫn nằm trên giường. Người nào đã mở chốt?')
        }
        if(both('body','shutter')){
          this.enter('switch')
          this.say('Lưu Thừa Phong','Tối nay thử tắt đèn ở đầu cầu thang. Tôi sẽ đợi trong phòng A.',true)
        }else this.save()
        break
      case 'switch':
        this.enter('wind');this.noise('latch','iron','Ổ khóa cửa sắt vừa bật.')
        this.noise('wind','shutter');this.queue=[];this.delay=.68
        break
      case 'wind':
        this.slipping=true
        break
      case 'listen':
        if(this.age<this.safeAfter){this.die('Tiếng dao vẫn sát cửa A. Chờ nó dừng hẳn ở B.',this.age>=2.61&&this.voice?.speaker.startsWith('Vương')?'voiceMemory':undefined);return}
        this.enter('ascent');this.noise('door');this.say('Lá thư','Ngày không lên lầu. Đêm không nhắm mắt.')
        break
      case 'ascent':case 'study':
        this.found.add(id)
        if(id==='bones'){
          this.noise('gasp')
          this.say('','Một thiếu nữ ôm gấu bông. Xương còn nguyên. Cô ấy chết vì bị nhốt ở đây.')
        }else if(id==='book'){
          this.noise('paper')
          this.say('Nhật ký · 2037','Bà ngoại mất rồi. Mẹ treo ngọc bên cửa sổ. Mình ở lại với bảo mẫu Vương.')
          this.say('Trang cuối','Mẹ dặn đừng mở cửa, kể cả khi nghe giọng mẹ. Nhưng mẹ vẫn gọi. Mình đã mở…',true)
        }else{
          this.noise('sigh');this.say('','Ngọc treo bên cửa sổ. Chỉ căn phòng này không có vết dao.')
        }
        if(has('pendant')&&both('book','bones')){
          this.enter('rescue')
          this.say('Lưu Thừa Phong','“Người chưa đi”… Bà cố bảo chúng ta nó vẫn còn ở đây! Tôi đi lấy thức ăn. Cậu cõng bà lên.',true)
        }else this.save()
        break
      case 'rescue':
        this.enter('carry');this.noise('gasp');this.say('Bà Vương','Đừng… để nó… thấy…')
        break
      case 'safe':
        this.enter('voices',1.35)
        this.say('','Người râu quai nón trong ảnh kèm lá thư… là người vừa cứu mình.')
        this.say('Nghiêm Ấu Bình · tầng dưới','Bắc Đảo chết rồi! Có ai nghe tôi không?',true,'foyerBelow')
        break
      case 'voices':
        this.enter('signal')
        this.say('Lưu Thừa Phong','Họ không nghe được mình. Thử buộc sổ vào dây rèm, thả xuống qua song cửa xem.')
        break
      case 'signal':
        if(this.found.has('bind')){
          this.branch.sending=true;this.noise('paper');this.echo('firstTap')
          break
        }
        this.enter('loss');this.noise('paper');this.say('','Thêm một chút nữa thôi…')
        break
      case 'water':
        this.enter('drink')
        if(this.rescued)this.echo('share')
        else this.say('Lưu Thừa Phong','Chia đều đi. Con bé trong phòng này đâu có ai mang nước tới.')
        break
      case 'drink':
        this.enter('watch');this.noise('sigh','rest')
        if(has('spill'))this.echo('recover')
        else if(this.rescued)this.echo('threeCups')
        else this.say('','Bà uống một ngụm, đẩy phần còn lại về phía hai chúng tôi.')
        break
      case 'watch':
        this.enter('arrival',.82);this.noise('horn','bus','Còi xe dưới màn mưa.')
        this.say('Lưu Thừa Phong','Năm ngày rồi! Nhưng nhìn ra cửa xem…')
        break
      case 'arrival':
        this.enter('offer');this.noise('cut','sill')
        this.say('Bà Vương','Cậu lại đây. Để tôi nói cho cậu biết cách ra ngoài.')
        break
      case 'offer':
        this.enter('wait')
        if(this.rescued)this.echo('farewell')
        else this.say('Bà Vương','Để tôi ở cửa. Nó sẽ cúi xuống ăn. Khi ấy mới được gỡ ngọc. Hai cậu phải sống.')
        break
      case 'wait':
        if(!this.feeding){this.die('Nó còn đứng ở ngưỡng cửa. Hãy đợi đến khi nghe tiếng dao nĩa hạ xuống.');return}
        this.enter('escape');this.rush=34;this.noise('horn','bus');this.say('Lưu Thừa Phong','Chạy! Xuống cầu thang, qua cửa chính!')
        break
      case 'escape':case 'transfer':this.board();break
    }
  }

  // Only the shade retraces the player's steps. Thừa Phong runs ahead to the bus.
  private follow(){
    const {p,age}=this
    this.trail.push({x:p.x,y:elevation(p),z:p.z,yaw:p.yaw,t:age})
    while(this.trail.length>1&&age-this.trail[0].t>4.9)this.trail.shift()
    if(age<6.7)return
    const lag=Math.max(.36,5-age*.138)
    this.pursuer=this.trail.find(q=>age-q.t<lag)
    const q=this.pursuer
    if(!q)return
    const distance=Math.hypot(q.x-p.x,q.z-p.z,q.y-elevation(p))
    if(distance<.57){
      this.die('Nó đuổi kịp rồi. Đừng dừng lại trước khi lên xe.')
      return
    }
    if(distance<11&&age>=this.nextPursuitStep){
      this.nextPursuitStep=age+.28+distance*.072
      this.noiseAt(distance<3?'pursuerClose':'pursuerStep',q.x,q.z,'',q.y+.35)
    }
  }
  openVigil(){
    if(this.act!=='visit')return
    if(this.passed&&this.age>=7.2)this.dawn()
    else this.die('Cửa vừa hé. Một lưỡi dao lách qua trước cả bàn tay bạn.','doorMemory')
  }
  private dawn(){
    this.enter('shutter',1.34)
    this.say('Lưu Thừa Phong','Sáng rồi. Ra xem cửa chớp cuối hành lang đi. Tôi nghe gió rít cả đêm.')
  }
  get listening(){return this.act==='visit'&&this.passed}
  get feeding(){return this.act==='wait'&&this.age>=sacrifice.low}
  get escaped(){return this.won}
  get darkRoom(){return this.act==='listen'||this.act==='visit'}
  get quiet(){return this.act==='listen'&&this.age>=this.safeAfter}
  private coachNoise(n:Noise,source:keyof typeof coachSound,cue=''){
    const {x,y,z}=coachSound[source]
    this.noiseAt(n,x,z,cue,y)
  }
  private updateCoach(at:(time:number)=>boolean){
    if(this.act==='transfer'){
      if(at(transfer.horn))this.noiseAt('horn',1.9,32,'Tiếng còi đang tiến lại gần.',1.5)
      if(at(transfer.stop))this.noise('coachBrake','bus','Xe đã dừng.')
      return
    }
    if(at(falseRide.door))this.coachNoise('coachDoor','entrance')
    if(at(falseRide.relief)){
      this.noise('exhale')
      this.echo('relief')
    }
    if(at(falseRide.farHorn))this.noise('farHorn',undefined,'Một tiếng còi vọng từ ngoài đường.')
    if(at(falseRide.nearHorn))this.noise('nearHorn',undefined,'Tiếng còi ngoài đường đang gần dần…')
    if(at(falseRide.voice)){
      this.coachNoise('seat','rearSeat','Ghế phía sau vừa kêu.')
      this.echo('wrongBus')
    }
    if(this.age>=falseRide.departure){
      this.coachNoise('coachLatch','entrance')
      this.finish('false')
    }
  }
  private updateEnding(at:(time:number)=>boolean){
    switch(this.ending){
      case 'false':
        if(at(falseRide.reveal))this.coachNoise('seat','rearSeat')
        if(at(falseRide.stop))this.noise('coachBrake')
        if(at(falseRide.driver))this.echo('driver')
        if(at(falseRide.death)){
          this.noise('fall')
          this.noise('exhale')
        }
        if(this.age>=falseRide.wake){
          this.restore()
          this.noise('inhale')
        }
        break
      case 'normal':
        if(at(.42))this.coachNoise('coachDoor','entrance')
        if(at(1.2))this.noise('exhale')
        if(at(trueRide.count))this.say('Lưu Thừa Phong','Bảy người tới. Chỉ hai người lên xe.')
        if(at(trueRide.ticket))this.coachNoise('ticket','ticket')
        if(at(trueRide.pulse))this.noise('pulse')
        break
      case 'hidden':
        if(at(.42))this.coachNoise('coachDoor','entrance')
        if(at(trueRide.thread))this.coachNoise('rustle','ticket')
        if(at(trueRide.question))this.echo('three')
        if(at(trueRide.knock))this.coachNoise('seatKnocks','underSeat','Hai tiếng ngắn, một tiếng dài. Từ dưới ghế.')
        break
      case 'bad':
        if(at(badEnding.first))this.noise('weakBell')
        if(at(badEnding.second))this.noise('faintBell')
        if(at(badEnding.impact))this.noise('bellDrop')
        for(let i=0;i<7;i++)if(at(badEnding.names+i*badEnding.interval))this.noise('strike')
        if(at(badEnding.letter))this.echo('bad')
        break
    }
  }
  update(dt:number,solids:readonly Body[]=[]){
    this.time+=dt
    if(this.fatal){
      const previous=this.deadTime
      this.deadTime+=dt
      this.death=deathFrame(this.deadTime)
      deathSounds(previous,this.deadTime,n=>this.noise(n))
      if(this.deadTime>=rebirth){this.restore();this.noise('inhale')}
      return
    }
    const p=this.p,age=this.age+=dt,at=(second:number)=>age>=second&&age-dt<second
    this.blackout=Math.max(0,this.blackout-dt)
    this.flash=Math.max(0,this.flash-dt*2.43)
    this.startle=Math.max(0,this.startle-dt)
    this.cueTime-=dt;this.delay-=dt
    if(this.queue.length&&(this.queue[0].duration-=dt)<=0)this.queue.shift()
    if(this.ending)return this.updateEnding(at)
    if(this.onCoach||this.act==='transfer')return this.updateCoach(at)
    this.rooms.update(dt)
    if(this.fatal)return
    this.branch.update(this,dt)
    if(this.ending||this.fatal||this.branch.loop)return
    if(this.danger||this.carrying){
      this.heartbeat-=dt
      if(this.heartbeat<=0){this.noise('pulse');this.heartbeat=this.chasing?.54:.84}
    }
    if(this.branch.hunt)return
    if(this.storm&&this.time>this.nextAmbient&&!this.danger&&!this.closed){
      this.nextAmbient=this.time+12+Math.random()*15
      this.flash=.79
      this.noise('wind','shutter')
      if(p.level===1&&p.z< -7)this.noise('knock','door')
    }
    switch(this.act){
      case 'towel':
        if(!this.restoredSupper){
          if(at(supper.drop))this.noise('crockery','droppedBowl','Tiếng bát vỡ vọng xuống từ tầng hai.')
          if(at(supper.cry))this.noise('cry','vuNgung','Vũ Ngưng hét trong phòng bà Vương.')
        }
        if(!this.heardAtLanding&&age>supper.cry+2.36&&p.level===1&&Math.abs(p.x)<1.31&&p.z> -4.75&&p.z< -.3){
          this.heardAtLanding=true
          this.noiseAt('rustle',supper.door.x,supper.door.z,'Có tiếng thở gấp sau cánh cửa bên trái.',rise+.7)
        }
        break
      case 'window':
        if(this.distress&&at(3.83))this.noise('wind','shutter')
        if(this.nearA&&!this.passed){this.passed=true;this.noise('drop','ceiling','Có gì nhỏ giọt từ trần nhà.')}
        break
      case 'visit':
        if(!this.passed)break
        if(at(.91)||at(3.3)||at(5.86))this.sound('cut',.8,this.bladeZ)
        if(at(1.4)){this.lastCue='Tiếng dao miết lên nĩa. Không có tiếng chân.';this.cueTime=3.6}
        if(at(7.2))this.noise('bang','body','Bóng biến mất ở cuối hành lang.')
        if(age>9.5)this.dawn()
        break
      case 'second':
        if(!this.passed&&p.level===1&&p.x> -1.6&&p.x<1.55){
          this.passed=true
          this.noise('bang','shutter','Gió dọc hành lang. Cửa chớp đang đập vào tường.')
        }
        break
      case 'wind':
        if(at(.73))this.noise('bang','shutter','Cửa chớp bật tung.')
        if(at(1.59)||at(3.72)||at(5.7))this.sound('cut',0,this.bladeZ)
        if(p.z>0&&p.x< -1.88||p.z< -6||age>14)this.die('Đừng lần theo tiếng dao. Rời công tắc và vào ngay phòng A.')
        else if(this.nearA||this.slipping){
          // Walk through the opening before swinging the door closed. An
          // oblique approach must first clear the hinge and the jamb.
          this.slipping=true
          const dx=(p.x<1.32&&Math.abs(p.z+4)>.21?1.18:3.42)-p.x,dz=-4-p.z
          const k=Math.min(1,dt*3.83/Math.max(.001,Math.hypot(dx,dz)))
          move(p,dx*k,dz*k,this.access,solids)
          if(p.x>3.33&&Math.abs(p.z+4)<.08){
            this.slipping=false;p.yaw=Math.PI/2;p.pitch=-.27
            this.enter('listen');this.safeAfter=6.3+Math.random()*2
            this.noise('door');this.say('Lưu Thừa Phong','Đừng ra vội. Khi nó dừng trước phòng bên… lúc đó hãy đi.')
          }
        }
        break
      case 'listen':
        if(at(1.25)||at(3.38))this.noise('cut','door','Dao nĩa ngay sát cửa A.')
        if(at(this.safeAfter-1.53))this.sound('cut',1,-6.2)
        if(at(this.safeAfter)){
          this.sound('cut',1,rooms[1])
          this.lastCue='Tiếng dao dừng trước phòng B.';this.cueTime=5.1
        }
        break
      case 'ascent':
        if(p.level===1&&p.z< -6.84){this.die('Bóng đen vẫn đứng trước phòng B. Lối lên nằm ở đầu cầu thang.');return}
        if(p.level===2&&p.z< -2.32){
          this.enter('study');this.flash=1;this.noise('gasp')
          this.say('Lưu Thừa Phong','Phòng nào cũng thế này sao? Khoan, phòng cuối…')
        }
        break
      case 'carry':
        if(p.level===2&&p.x>studyX-1.45&&p.z>-.52){
          this.enter('grab')
          this.noise('attack')
          this.say('Lưu Thừa Phong','Nắm tay tôi!')
        }
        break
      case 'grab':
        if(age>1.56){
          // Pull the player through the actual opening, centring on the jamb first.
          const dx=studyX-p.x,dz=(Math.abs(dx)>.29?1.46:5.42)-p.z
          const k=Math.min(1,dt*3.69/Math.max(.01,Math.hypot(dx,dz)))
          move(p,dx*k,dz*k,this.access,solids)
        }
        if(at(1.73)){this.noise('bang');this.flash=1}
        if(age>3.42){
          this.enter('safe');this.say('Lưu Thừa Phong','Suýt nữa… Tôi vừa treo ngọc lại. Nó không qua được ngưỡng này.')
        }
        break
      case 'loss':
        if(this.found.has('bind')){
          if(at(signalTiming.stretch))this.noise('rustle','letter','Dây rèm đột ngột căng ở song cửa.')
          if(at(signalTiming.answer)){this.noise('bell','floorBelow','Hai ngắn, một dài. Có người đáp lại ở tầng dưới.');this.echo('reply')}
          if(at(signalTiming.grip))this.noise('rustle','letter','Có bàn tay bám vào song cửa.')
          if(age>signalTiming.nextDay){this.enter('water',1.27);this.echo('third')}
          break
        }
        if(at(signalTiming.snap)){this.noise('snap','letter','Dây rèm đứt.');this.say('Lưu Thừa Phong','Không tới được tầng dưới.')}
        if(at(signalTiming.cry)){this.noise('cry','foyerBelow');this.say('Nghiêm Ấu Bình · dưới nhà','Quy Trạch! Anh cũng… Tôi phải ra khỏi đây!',false,'foyerBelow')}
        if(at(signalTiming.slam))this.noise('bang','foyerBelow','Cửa chính sập. Tiếng chạy mất hút trong mưa.')
        if(age>signalTiming.nextDay){
          this.enter('water',1.27)
          this.say('','Ngày thứ tư. Không còn ai gọi lên nữa. Nước trong bình chỉ còn một ít.')
        }
        break
      case 'drink':
        if(at(waterTiming.reply)&&!this.found.has('spill'))this.noise('bell','rest','Hai tiếng ngắn, một tiếng dài. Tiếng đáp phát ra sát chỗ bà nằm.')
        break
      case 'wait':
        if(at(sacrifice.approach))this.noise('gasp','rest')
        if(at(sacrifice.low))this.noiseAt('cut',studyX+.27,2.76,'Dao nĩa chạm sàn ở ngay ngưỡng cửa.',2*rise+.12)
        if(at(sacrifice.reminder))this.say('Lưu Thừa Phong','Nó cúi xuống rồi. Gỡ ngọc đi!')
        break
      case 'escape':
        this.follow()
        if(this.fatal)return
        if(at(3.73)&&this.rescued)this.echo('threeRun')
        if(at(7.2))this.noise('cry','sill','Nó đã ngẩng đầu.')
        if(at(14)||at(24)||at(30))this.noise('horn','bus','Tiếng còi ngoài cổng.')
        if(this.seconds<=0)this.die('Không kịp lên xe. Xuống hai cầu thang, xuyên sảnh và chạy thẳng qua cổng.')
        break
    }
  }
}
