import {elevation,studyX,type Place} from './layout.ts'
import type {Spot,Story} from './story.ts'

const upper=(x:number,z:number):Place=>({level:2,x,z})
export const shelterPlaces={
  window:upper(4.24,9.13),
  lowerWindow:{level:1,x:4.67,z:13.28} as const,
  threshold:upper(studyX,2.63),
  outside:upper(studyX,1.75),
  inside:upper(studyX,3.22),
  stairs:upper(-2.88,6.82),
  lowLamp:upper(5.1,3.01),
  wedge:upper(3.74,3.64),
  lamp:upper(5.27,8.65),
  seat:upper(4.07,5.18),
  flask:upper(3.04,7.02),
  fill:upper(3.85,7.15)
}
export const waterReply=1.02
export const lowerWindowHeight=2.99
export const mimicAt=4.68
export const fillMinZ=6.85
function knockPulse(t:number){
  return Math.max(0,1-Math.abs(t-.11)*8,1-Math.abs(t-.43)*8,1-Math.abs(t-1.18)*2.7)
}
export type RescueRoute='thread'|'stairs'
type Job='wedge'|'lamp'
type Companion='phong'|'binh'
type Phase='listening'|'tapping'|'waiting'|'verified'|'lowering'|'taut'|'holding'|
  'approaching'|'threshold'|'crossing'|'departing'|'quiet'
export interface RecordOfShelter {
  signal:'listening'|'verified'|'quiet'
  mistakes:number
  heardReply?:boolean
  rescue?:RescueRoute
  jobs?:Partial<Record<Companion,Job>>
}

type Add=(id:Spot,verb:string,optional?:boolean)=>void

export class Shelter {
  phase:Phase='listening'
  stageAge=0
  rescue?:RescueRoute
  route?:RescueRoute
  private replyAt=-Infinity
  private mistakes=0
  private taps=''
  private reachedEarly=false
  private jobs:Partial<Record<Companion,Job>>={}
  get sending(){return this.phase==='tapping'}
  get heardReply(){return this.replyAt!==-Infinity}
  get threadDropped(){return this.route==='thread'||this.rescue==='thread'}
  get threadTaut(){return this.phase==='taut'||this.phase==='holding'}
  get lampsOn(){return this.route==='stairs'||this.rescue==='stairs'}
  get approaching(){return this.phase==='approaching'||this.phase==='threshold'||this.phase==='crossing'}
  get wedge(){return !!this.carrier('wedge')}
  get lamp(){return !!this.carrier('lamp')}
  carrier(job:Job){
    if(this.jobs.phong===job)return 'phong'
    if(this.jobs.binh===job)return 'binh'
  }
  private change(phase:Phase){
    this.phase=phase
    this.stageAge=0
  }
  falseSignal(s:Story){
    return this.phase==='approaching'||this.phase==='threshold'||this.phase==='crossing'||
      (this.phase==='listening'||this.phase==='tapping'||this.phase==='waiting'||this.phase==='verified')&&s.age>=mimicAt
  }
  replyGlow(age:number){
    if(age-this.replyAt<4)return .5+.44*knockPulse(age-this.replyAt)
    return this.heardReply&&this.phase!=='quiet'?.47:0
  }
  falseWater(s:Story){return s.act==='drink'&&!s.found.has('spill')}
  waterKnock(s:Story){
    if(s.act!=='drink')return 0
    const t=s.age-waterReply
    if(t<0)return 0
    return knockPulse(t)
  }
  snapshot():RecordOfShelter{
    const signal=this.phase==='quiet'||this.phase==='departing'?'quiet':
      this.phase==='listening'||this.sending||this.phase==='waiting'?'listening':'verified'
    return {signal,mistakes:this.mistakes,heardReply:this.heardReply,rescue:this.rescue,jobs:{...this.jobs}}
  }
  restore(record?:RecordOfShelter,legacy?:'voices'|'loss'|'loss-tied'){
    const signal=record?.signal
    this.change(signal==='quiet'||legacy==='loss'?'quiet':signal==='verified'||legacy==='loss-tied'?'verified':'listening')
    this.mistakes=Number.isInteger(record?.mistakes)?Math.max(0,Math.min(record!.mistakes,2)):0
    this.rescue=record?.rescue==='thread'||record?.rescue==='stairs'?record.rescue:undefined
    this.route=undefined
    this.replyAt=record?.heardReply||this.phase==='verified'||this.rescue?0:-Infinity
    this.taps=''
    this.reachedEarly=false
    this.jobs={}
    const {phong,binh}=record?.jobs??{}
    if(phong==='wedge'||phong==='lamp')this.jobs.phong=phong
    if(this.rescue&&(binh==='wedge'||binh==='lamp')&&binh!==phong)this.jobs.binh=binh
  }
  warning(s:Story){
    if(s.act!=='signal'||!this.sending)return ''
    const heading=this.mistakes?'Lần thử cuối':'Gõ ba tiếng'
    const known=s.found.has('bell')?' · Nhịp của bà　• • ━':''
    return heading+'　'+[...this.taps.padEnd(3,'○')].join('　')+known
  }
  intent(s:Story){
    switch(this.phase){
      case 'listening':return s.age<mimicAt?'Tiếng người vọng từ cửa sổ tầng dưới.':'Ở song và ở ngưỡng có hai tiếng gọi. Thử đáp từ song cửa.'
      case 'tapping':return 'Bấm 1 cho tiếng ngắn, 2 cho tiếng dài. E để rời song.'
      case 'waiting':return 'Chờ tiếng đáp từ tầng dưới. Có thể đi nghe phía ngưỡng.'
      case 'verified':return 'Người dưới song đã đáp. Dùng dây hoặc đặt đèn thấp cạnh ngưỡng.'
      case 'lowering':return 'Quả dọi đang hạ xuống cửa sổ tầng dưới.'
      case 'taut':return 'Có bàn tay giữ sổ. Giữ đầu dây để cô tìm lối lên.'
      case 'holding':return 'Giữ đầu dây đến khi nghe dấu hiệu trên cầu thang.'
      case 'approaching':return 'Có tiếng chân trên chiếu nghỉ. Nhìn tay người ở ngoài vạch.'
      case 'threshold':return this.route==='thread'?'Ấu Bình đã đến. Qua ngưỡng xem Thừa Phong đỡ cô vào.':'Bàn tay cầm thìa đã tới vạch sáng.'
      case 'crossing':return 'Dành một khoảng trống để Ấu Bình bước qua.'
      case 'departing':return 'Lắng nghe tiếng chạy dưới nhà.'
      case 'quiet':return this.rescue?'Ấu Bình đã qua ngưỡng. Về chỗ bà ngồi canh.':'Cầu thang đã im. Về chỗ bà ngồi canh.'
    }
  }
  targets(s:Story,add:Add){
    if(this.sending){
      add('short','Gõ ngắn');add('long','Gõ dài');add('cancelSignal','Rời song',true)
      return
    }
    const open=this.phase==='listening'||this.phase==='waiting'||this.phase==='verified'
    if(open&&s.canBind&&!s.found.has('bind'))add('bind','Bện chỉ đỏ vào dây rèm',true)
    if(this.phase==='listening')add('letter','Gõ nhịp ở song cửa')
    if(this.phase==='verified'){
      if(s.found.has('bind'))add('lowerDiary','Thả cuốn sổ xuống')
      add('lowLamp','Đặt đèn thấp ở ngưỡng')
    }
    const rescueInProgress=this.phase==='lowering'||this.phase==='taut'||this.phase==='holding'||
      this.phase==='approaching'||this.phase==='threshold'
    if((open||rescueInProgress)&&(s.age>=1.7||this.phase==='verified'))add('closeRefuge','Giữ cửa đóng',true)
    if(this.phase==='taut')add('holdThread','Giữ đầu dây')
    if(this.route==='thread'&&(this.phase==='approaching'||this.phase==='threshold'))add('signalDoor','Nhìn người lên cầu thang')
    if(this.route==='stairs'){
      if(this.phase==='threshold')add('takeBinh','Đón tay Ấu Bình')
      else if(this.phase==='approaching'&&!this.reachedEarly&&this.stageAge>1.6)
        add('takeBinh','Đưa tay theo tiếng gọi',true)
    }
    if(this.phase==='quiet')add('shelterSeat','Ngồi canh')
  }
  private tap(s:Story,id:'short'|'long'){
    s.noise(id,'letter')
    this.taps+=id==='short'?'•':'━'
    if(this.taps.length<3)return
    if(this.taps==='••━'){
      this.change('waiting')
      return
    }
    this.taps=''
    this.mistakes++
    s.branch.disturb(9)
    if(this.mistakes===1){
      s.noise('cut','signalBeyond','Một tiếng cào ngay dưới cửa. Còn một lần gõ lại.')
      s.save()
    }else{
      s.noise('falseBell','signalBeyond','Tiếng đáp sai dội sát ngưỡng. Người dưới song đã lùi xa.')
      this.change('departing')
      s.save()
    }
  }
  use(s:Story,id:Spot){
    switch(id){
      case 'letter':
        this.taps=''
        this.change('tapping')
        s.noise('rustle',id)
        break
      case 'short':case 'long':this.tap(s,id);break
      case 'cancelSignal':this.change('listening');break
      case 'bind':
        s.found.add(id);s.noise('paper',id);s.echo('bind');s.save()
        break
      case 'lowerDiary':
        this.route='thread'
        this.change('lowering')
        s.noise('paper','letter','Cuốn sổ lướt qua thanh sắt.')
        break
      case 'holdThread':
        this.change('holding')
        s.noise('rustle','letter','Sợi dây giật hai lần. Giữ chắc tay.')
        break
      case 'lowLamp':
        this.route='stairs'
        this.reachedEarly=false
        this.change('approaching')
        s.noise('latch','lowLamp','Ánh đèn hắt ngang bậc cuối. Có một giọng gọi ngay dưới sàn.')
        break
      case 'signalDoor':
        if(this.phase==='threshold')this.change('crossing')
        else s.noise('rustle','signalDoor','Thừa Phong đứng lệch sang bên, chừa lối qua vạch.')
        break
      case 'takeBinh':
        if(this.phase==='threshold'){
          this.change('crossing')
          s.noise('latch','signalDoor','Cán thìa đi vào vùng sáng. Bàn tay cô ấy run lên.')
        }else{
          this.reachedEarly=true
          s.branch.disturb(7)
          s.noise('cut','signalBeyond','Móng tay trượt tới vạch. Bạn kịp rụt lại.')
        }
        break
      case 'closeRefuge':
        this.route=undefined
        this.change('departing')
        s.noise('door','signalBeyond','Thừa Phong giữ cửa và gọi xuống dưới: “Ra cửa chính!”')
        s.save()
        break
    }
  }
  update(s:Story,dt:number){
    this.stageAge+=dt
    const at=(t:number)=>this.stageAge>=t&&this.stageAge-dt<t
    const since=(t:number)=>s.age>=t&&s.age-dt<t
    if(this.phase==='listening'||this.sending||this.phase==='waiting'||this.phase==='verified'){
      if(since(1.37))s.echo('signalCall',false,'floorBelow')
      if(since(mimicAt)){
        s.noise('falseBell','signalBeyond','Giọng vừa rồi lặp lại ngay bên ngưỡng. Một dài, hai ngắn.')
        s.echo('signalCall',true,'signalBeyond')
      }
    }
    switch(this.phase){
      case 'waiting':
        if(this.stageAge<(s.found.has('cookReal')?1.18:3.18))break
        this.replyAt=s.age
        this.change('verified')
        s.noise('bell','floorBelow','Hai ngắn, một dài. Ô cửa sổ tầng dưới vừa sáng lên.')
        s.save()
        break
      case 'lowering':
        if(this.stageAge<1.45)break
        this.change('taut')
        s.noise('rustle','floorBelow','Một bàn tay ở bậu dưới nắm lấy cuốn sổ.')
        s.echo('reply')
        break
      case 'holding':{
        const window=shelterPlaces.window
        if(s.p.level!==window.level||Math.hypot(s.p.x-window.x,s.p.z-window.z)>1.68){
          this.change('taut')
          s.noise('rustle','letter','Đầu dây đã trượt khỏi tay. Có thể giữ lại ở song.')
          break
        }
        if(this.stageAge<1.75)break
        this.change('approaching')
        const stairs=shelterPlaces.stairs
        s.noiseAt('footfalls',stairs.x,stairs.z,'Dây vừa chùng xuống. Có tiếng chân ở đầu thang.',elevation(stairs)+.13)
        break
      }
      case 'threshold':
        if(this.route==='thread'&&s.p.level===2&&s.p.z<4.18&&Math.abs(s.p.x-shelterPlaces.threshold.x)<1.38)
          this.change('crossing')
        break
      case 'departing':
        if(at(1.18)){
          s.noise('footfalls','foyerBelow','Tiếng chân chạy rời xa đầu thang.')
          s.echo('signalFlee',false,'foyerBelow')
        }
        if(this.stageAge>=3.12){
          s.noise('bang','foyerBelow','Cửa chính sập. Tiếng chạy mất hút trong mưa.')
          this.change('quiet')
          s.save()
        }
        break
    }
  }
  runner(s:Story,position:Place,dt:number){
    if(position.level!==2)return
    if(this.phase==='approaching'&&this.route==='stairs'&&this.stageAge>=4.65&&this.stageAge-dt<4.65)
      s.noiseAt('knock',position.x,position.z,'Có tiếng thìa gõ vào tay vịn.',elevation(position)+.72)
    if(this.phase==='approaching'&&Math.hypot(position.x-shelterPlaces.outside.x,position.z-shelterPlaces.outside.z)<.23){
      if(this.route==='stairs'&&this.stageAge<4.2)return
      this.change('threshold')
      s.noise('short','signalBeyond','Tiếng thìa chạm gỗ. Một bàn tay thật đón lấy ánh đèn.')
    }
    if(this.phase==='crossing'&&position.z>=3.15&&Math.abs(position.x-shelterPlaces.threshold.x)<.65){
      this.rescue=this.route
      this.change('quiet')
      s.noise('latch','signalDoor','Ấu Bình đã qua vạch. Thừa Phong đỡ cô tựa vào cửa.')
      if(this.rescue==='thread')s.echo('third')
      s.save()
    }
  }
  liftWater(s:Story){
    s.noise('falseBell','signalBeyond','Một dài, hai ngắn. Có bàn tay luồn sát sàn ngoài ngưỡng.')
    s.echo('beg')
  }
  updateWater(s:Story,dt:number){
    if(s.age>=waterReply&&s.age-dt<waterReply)
      s.noise('bell','rest','Tay bà gõ cạnh giường. Hai ngắn, một dài.')
  }
  prepare(s:Story,job:Job){
    const previous=this.carrier(job)
    if(previous){
      delete this.jobs[previous]
      s.noise('latch',job,job==='wedge'?'Nêm đã trả về cạnh cửa.':'Đèn đã trả về bên song.')
    }else{
      const companion=this.jobs.phong&&this.rescue?'binh':'phong'
      this.jobs[companion]=job
      const name=companion==='binh'?'Ấu Bình':'Thừa Phong'
      const task=job==='wedge'?' nhận nêm để thử ở khuôn cửa.':' nhận đèn để mang ra trụ cổng.'
      s.noise(job==='wedge'?'knock':'latch',job,name+task)
    }
    s.save()
  }
}
