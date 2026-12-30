import {rooms} from './layout.ts'
import {Pursuit} from './pursuit.ts'
import type {Story,Act,Spot} from './story.ts'
import {waterTiming} from './finale.ts'

export const outcomes={
  normal:{title:'Hai người trở về',kind:'Kết thường',line:'Trong lòng bàn tay, miếng huyết ngọc vẫn còn ấm. Thừa Phong xé đôi tấm vé. Anh đặt nửa còn lại lên ghế trống cạnh cửa.'},
  hidden:{title:'Sợi chỉ thứ ba',kind:'Kết ẩn',line:'Ấu Bình siết sợi chỉ quanh ba cổ tay. Dưới gầm ghế, có tiếng đáp lại. Hai tiếng ngắn. Một tiếng dài.'},
  bad:{title:'Chiếc chuông câm',kind:'Kết xấu',line:'Bàn tay bà buông rơi chiếc chuông. Từng cái tên trên cánh cửa máu bị gạch đi. Khi dòng cuối cùng biến mất, cả căn nhà tắt thở.'},
  false:{title:'Ghế số bảy',kind:'Kết giả',line:'Vũ Ngưng vẫn đeo chiếc khuyên tai ở phòng G. Cả sáu người cùng nhìn bạn. Ngoài cửa kính, cổng biệt thự lại hiện ra.'}
}
export type Ending=keyof typeof outcomes

function careLimit(act:Act){
  switch(act){
    case 'towel':case 'care':return 150
    case 'cook':case 'taste':case 'plain':case 'feed':return 180
    case 'water':case 'drink':return 120
    default:return 0
  }
}
export interface RecordOfCare {elapsed:number;seed:number;attention:number;diningNoticed?:boolean}

type Add=(id:Spot,verb:string,optional?:boolean)=>void

export class Branches {
  private called=false
  kitchen(s:Story){return s.act==='plain'&&!s.found.has('double')&&!this.hunt}
  watcher?:number
  private observed=false
  private seen=false
  private watched=false
  private corridor(s:Story,dt:number){
    const {p}=s
    if(p.level!==1||p.x< -1.6||p.z>-.1){this.watcher=undefined;return}
    if(p.x>2.45){
      if(this.watcher!==undefined&&this.observed){
        this.watched=true;s.noise('bang','door')
        if(Math.abs(p.z+4)<1.87)this.latched=1.46
        if(!s.voice)s.echo('close')
      }
      this.watcher=undefined;return
    }
    if(this.watched||p.x>1.32)return
    if(this.watcher===undefined){
      if(p.z< -15.3)return
      this.watcher=-28.66+(this.seed%5)
      this.seen=false
    }
    const dx=-p.x,dz=this.watcher-p.z,distance=Math.hypot(dx,dz)
    const looking=(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)*Math.cos(p.pitch)>distance*.65
    if(looking&&!this.seen){
      this.observed=this.seen=true
      s.noise('sigh','shutter','Một người đứng giữa hành lang. Váy đỏ kéo lê trên thảm.')
    }else if(!looking&&this.seen){
      this.seen=false
      this.watcher+=Math.min(distance,5.5+this.attention*.028)
      this.disturb(6);s.noise('cut','door','Tiếng kéo lê đã gần hơn.')
    }
    if(!looking&&this.attention>80)this.watcher+=dt*1.19
    if(Math.abs(this.watcher-p.z)<1.02)s.die('Người đàn bà chỉ bước khi bạn rời mắt.','watcherMemory')
  }
  attention=0
  private alarm=0
  private nextOmen=12
  private diningDip=0
  diningNoticed=false
  diningReady=true
  get sign(){
    const a=this.attention
    return a>=100?'Nó đang săn mình.':a>80?'Nó đang tìm từng phòng.':a>60?'Có tiếng bước chân theo sau.':
      a>40?'Có ai vừa gọi tên mình.':a>20?'Ánh đèn chập chờn.':'Chỉ nghe tiếng gió.'
  }
  get dim(){return this.alarm>0&&this.attention>20}
  get diningDim(){return this.diningDip>0}
  get silhouette(){return this.alarm>0&&this.attention>40}
  private atDining(s:Story){const {p}=s;return p.level===0&&p.x>1.49&&p.z<5.65}
  private omens(s:Story,dt:number){
    this.alarm=Math.max(0,this.alarm-dt)
    this.diningDip=Math.max(0,this.diningDip-dt)
    if(s.doubles&&this.diningReady&&!this.diningNoticed&&!this.hunt&&s.blackout<.35&&this.atDining(s)){
      this.diningNoticed=true;this.diningDip=.9
      s.noise('short','mirror','Đèn phòng ăn lịm đi. Hai cô gái cùng quay lại.')
      s.echo('double');s.save()
      return
    }
    if(s.time<this.nextOmen||s.voice||s.danger||s.closed||s.since('ascent')||!s.storm)return
    this.nextOmen=s.time+8+(this.seed%9)+Math.random()*5
    this.alarm=1.85
    if(this.attention>80){
      s.noise('door','door',this.sign)
      this.disturb(7)
    }else if(this.attention>60)s.noise('knock','iron',this.sign)
    else if(this.attention>40){
      s.noise('sigh','door',this.sign)
      if(s.day===2)s.echo('watched')
    }else if(this.attention>20)s.noise('latch','light',this.sign)
    else s.noise('drop','ceiling','Một giọt nước rơi. Rồi thêm một giọt.')
  }
  hunt?:Pursuit
  latched=0
  disturb(amount:number){this.attention=Math.min(100,Math.max(0,this.attention+amount))}
  sprint(s:Story,metres:number){
    if((s.act==='window'||s.act==='switch')&&!this.danger)this.disturb(metres*1.25)
  }
  pursuit(s:Story){
    if(this.hunt)return
    if(s.rooms.view?.kind!=='under')s.rooms.reset()
    this.attention=100;this.hunt=new Pursuit();this.watcher=undefined
    if(s.rooms.view?.kind==='under')return
    s.noise('attack','door','Có tiếng chân thứ hai, trùng khít từng bước.')
    s.echo('running')
  }
  loseTrail(s:Story){
    this.hunt=undefined
    this.attention=28
    if(s.act==='switch')s.found.add('bolt')
    s.save()
  }
  unlocked=false
  loop=false
  private firstSeal=false
  mistakes=0
  get pressed(){return this.firstSeal?(this.moonFirst?'moon':'sun'):undefined}
  private get moonFirst(){return !!(this.seed&4)}
  private canUnlock(s:Story){
    return !s.found.has('landing')&&(s.act==='bed'||s.act==='dinner'||s.day===2&&!s.since('second'))
  }
  private resetLoop(s:Story){
    this.firstSeal=false
    s.blackout=.91
    Object.assign(s.p,{level:2,x:0,z:4.16,yaw:0,pitch:0})
    if(!this.loop){
      this.loop=true;s.echo('lost');s.noise('bang','landing')
    }else if(++this.mistakes>=3)s.die('Cầu thang biến mất sau ba vòng lặp.','mazeMemory')
    else{s.echo('repeat');s.noise('cut','landing','Thêm một dấu tay trên tường.')}
  }
  flame=0
  awake=0
  intruder=0
  get lids(){return this.intruder>10?1:Math.min(.71,Math.max(0,(this.awake-29)/31))}
  get danger(){return !!this.hunt||this.unlocked||this.flame>0||this.intruder>0}
  intruderZ=-4
  sleep(s:Story,z=-4){
    s.rooms.reset()
    this.intruderZ=z
    this.disturb(24);this.intruder=11.5;this.awake=0;s.blackout=1.57;s.noiseAt('door',1.66,z)
    Object.assign(s.p,{level:1,x:4.53,z:z-.01,yaw:-2.79,pitch:-.34})
  }
  sending=false
  spilledAt?:number
  private taps=''
  private retry=false
  tap(s:Story,id:'short'|'long'){
    s.noise(id,'letter')
    this.taps+=id==='short'?'•':'━'
    if(this.taps.length<3)return false
    if(this.taps!=='••━'){
      if(!this.retry){
        this.retry=true;this.taps='';s.echo('miss')
        return false
      }
      s.found.delete('bind')
    }
    this.sending=false
    return true
  }
  targets(s:Story,add:Add){
    if(this.sending){
      add('short','Gõ ngắn');add('long','Gõ dài')
      return true
    }
    if(this.hunt){
      add('bolt',s.p.x>2.06?'Cài chốt phòng A':'Lách hẳn vào phòng A')
      return true
    }
    if(this.loop){
      add('sun','Ấn dấu mặt trời');add('moon','Ấn dấu trăng khuyết')
      return true
    }
    if(this.unlocked){add('landing','Bước vào hành lang');return true}
    if(s.act==='drink'&&s.age>=waterTiming.call&&!s.found.has('spill'))add('spill','Đưa nước qua ngưỡng cửa',true)
    if(this.kitchen(s))add('double','Gọi bà bên bếp',true)
    if(s.act==='plain'&&!s.found.has('force'))add('force','Ép bà ăn thêm thịt',true)
    if(this.canUnlock(s)){
      if(!s.found.has('key'))add('key','Nhặt chìa khóa trong gót giày',true)
      else add('iron','Mở khóa · lên lầu ban ngày',true)
    }
    if(this.flame){add('candle','Thổi tắt nến');return true}
    if(this.intruder){
      add('cup','Uống nước lạnh');add('basin','Vốc nước rửa mặt')
      return true
    }
    if(s.act==='window'||s.act==='visit'&&!s.listening||s.act==='listen'&&s.quiet){
      add('candle','Châm nến trong mưa',true)
      add('cup','Uống nước cho tỉnh',true)
      add('basin','Rửa mặt',true)
      add('nap','Nằm xuống nhắm mắt',true)
    }
    return false
  }
  use(s:Story,id:Spot){
    switch(id){
      case 'spill':
        this.elapsed=Math.max(this.elapsed,102)
        this.spilledAt=s.age
        s.found.add(id);s.noise('bang','sill','Một bàn tay hất nghiêng cốc. Nước văng xuống sàn.')
        s.echo('waterTrap');s.save();return true
      case 'double':
        s.found.add(id);this.pursuit(s);return true
      case 'force':
        s.found.add(id);this.disturb(68)
        s.noise('cry','elder','Bà khóc. Một mùi tanh bám chặt lấy tay.')
        s.echo('forced');s.echo('tears',true);s.save();return true
      case 'bolt':
        if(s.p.level!==1||s.p.x<=2.06||Math.abs(s.p.z+4)>1.88){
          s.noise('latch',id,'Phải bước hẳn vào phòng mới gài được chốt.');return true
        }
        this.latched=2.75;this.loseTrail(s)
        s.noise('bang','bolt');s.echo('survive');return true
      case 'key':s.found.add(id);s.noise('latch',id);s.echo('key');s.save();return true
      case 'iron':
        if(!this.canUnlock(s)||!s.found.has('key'))return false
        this.disturb(28);this.unlocked=true;s.noise('latch',id);s.echo('unlock');return true
      case 'landing':this.resetLoop(s);return true
      case 'sun':case 'moon':{
        const expected=this.moonFirst!==this.firstSeal?'moon':'sun'
        if(id!==expected)this.resetLoop(s)
        else if(!this.firstSeal){this.firstSeal=true;s.noise('latch',id,'Ổ khóa xoay nửa vòng.')}
        else{
          this.unlocked=this.loop=false
          Object.assign(s.p,{level:1,x:-2.84,z:-.82,yaw:0,pitch:.07})
          s.blackout=1.12;s.noise('door','iron');s.echo('out')
          s.found.add('landing');s.save()
        }
        return true
      }
      case 'nap':this.sleep(s);return true
      case 'cup':case 'basin':
        if(this.intruder)s.echo('clear')
        this.intruder=this.awake=0
        s.noise('drop',id,'Nước lạnh làm mình tỉnh hẳn.')
        return true
      case 'candle':
        if(this.flame){
          this.flame=0;s.noise('wind','candle','Hai cái bóng vừa nhập lại.');s.echo('blow')
        }else{
          this.flame=5;this.disturb(32);s.noise('snap','candle','Lửa chuyển xanh.');s.echo('wick')
        }
        return true
      default:return false
    }
  }
  seed=Math.floor(Math.random()*65536)
  cookX(real:boolean){return !!(this.seed&2)===real?3:6}
  elapsed=0
  snapshot():RecordOfCare{return {elapsed:this.elapsed,seed:this.seed,attention:this.attention,diningNoticed:this.diningNoticed}}
  restore(data?:RecordOfCare){
    if(data&&Number.isInteger(data.seed))this.seed=data.seed
    if(data&&Number.isFinite(data.attention))this.disturb(data.attention)
    this.elapsed=Number.isFinite(data?.elapsed)?Math.max(0,data!.elapsed):0
    this.diningNoticed=data?.diningNoticed===true
  }
  transition(act:Act){
    this.observed=this.watched=false;this.watcher=undefined
    if(act!=='visit')this.awake=0
    if(!careLimit(act))this.elapsed=0
  }
  warning(s:Story){
    if(this.sending)return (this.retry?'Cơ hội lần cuối':'Gõ ba tiếng')+'　'+[...this.taps.padEnd(3,'○')].join('　')
    if(s.act==='listen'&&!s.quiet&&s.age>=2.61)
      return 'Một dài, hai ngắn… '+(s.found.has('bell')?'Bà chưa bao giờ gõ như vậy.':'Tiếng chuông ở ngay ngoài cửa A.')
    if(this.hunt)return s.rooms.view?.kind==='under'?'':'Có tiếng bước chân đuổi theo!'
    if(this.latched)return 'Có thứ đang cào bên kia cánh cửa…'
    if(this.loop){
      const order=this.firstSeal?'Ổ khóa đã xoay nửa vòng':
        'Dấu sáp trên chìa khóa　'+(this.moonFirst?'Mặt trời → Trăng':'Trăng → Mặt trời')
      return order+' · Vòng '+(this.mistakes+1)+' / 3'
    }
    if(this.unlocked)return 'Khóa sắt đã mở. Đi hết bậc thang phía sau cổng.'
    if(this.intruder)return 'Có người trên giường! Uống nước hoặc rửa mặt · '+Math.ceil(Math.min(10,this.intruder))+' s'
    if(!this.flame&&this.awake>=34&&!s.listening)return 'Mí mắt trĩu xuống. Uống nước hoặc vào buồng tắm rửa mặt.'
    if(this.flame)return 'Thổi tắt nến · '+Math.ceil(this.flame)+' s'
    if(this.seen&&this.watcher!==undefined)return 'Đừng rời mắt. Lùi vào phòng A để cửa sập lại.'
    if(s.act==='window'&&s.p.level===1&&s.p.x< -2&&s.p.z< -2&&!s.found.has('bell'))
      return 'Ngón tay bà khẽ chạm chiếc chuông bên bình nước.'
    if(s.doubles&&this.diningReady&&this.atDining(s)&&s.found.has('mirror'))
      return 'Trong gương, chỉ bàn tay bên '+(this.cookX(true)===3?'trái':'phải')+' đang gõ cán thìa.'
    const limit=careLimit(s.act)
    if(!limit||this.elapsed<limit*.55)return ''
    const time=Math.max(0,Math.ceil(limit-this.elapsed))
    const task=limit===150?'Lau mặt cho bà':limit===180?'Cho bà ăn cháo trắng':'Cho bà uống nước'
    return (time<=25?'Bà đang lịm đi! ':'Chuông yếu dần · ')+task+' · '+time+' s'
  }
  update(s:Story,dt:number){
    this.omens(s,dt)
    this.latched=Math.max(0,this.latched-dt)
    if(this.hunt){
      if(s.rooms.searchBed(this.hunt,dt))return
      if(this.hunt.caught(s.p,dt))s.die('Nó đã lần theo dấu chân và bắt kịp bạn.','huntMemory')
      return
    }
    if(this.unlocked){
      const {p}=s
      if(this.loop){
        if(p.level!==2||p.z>5.53||p.z< -9.36||p.x>2.14)this.resetLoop(s)
      }else if(p.level===2)this.resetLoop(s)
      return
    }
    if(this.flame){
      this.flame=Math.max(0,this.flame-dt)
      if(this.flame<.00001)s.die('Nến cháy quá lâu trong mưa.','candleMemory')
      return
    }
    if(this.intruder){
      this.intruder=Math.max(0,this.intruder-dt)
      if(this.intruder<=10&&this.intruder+dt>10){s.noise('gasp','nap');s.echo('wake')}
      if(!this.intruder)s.die('Bạn đã ngủ quên cạnh thứ nằm trên giường.','sleepMemory')
      return
    }
    if(this.kitchen(s)&&s.p.level===0&&s.p.x< -1.46){
      const distance=Math.hypot(s.p.x+3.09,s.p.z+2.18)
      if(distance<5.7&&!this.called){this.called=true;s.echo('kitchen');s.noise('drop','double','Có người quay lưng lại bên bếp.')}
      if(distance<1.04){this.use(s,'double');return}
    }
    if((s.act==='switch'&&s.found.has('force')&&!s.found.has('bolt'))||
       this.attention>=100&&!s.closed&&!s.since('wind')){
      this.pursuit(s);return
    }
    if(s.act==='listen'&&s.age>=2.61&&s.age-dt<2.61){
      s.noise('falseBell','door')
      s.echo(this.seed&16?'doorA':s.found.has('thread')?'doorB':'decoyBell')
    }
    if(s.act==='window'||s.act==='switch'&&(this.seed&8||this.attention>=41))this.corridor(s,dt)
    const view=s.rooms.view
    const inA=!view&&s.p.level===1&&s.p.x>2&&Math.abs(s.p.z+4)<2
    const onWatch=s.act==='window'||s.act==='visit'&&!s.listening||s.act==='listen'&&s.quiet
    if(inA&&onWatch||view?.kind==='bed'&&(onWatch||s.act==='switch')){
      this.awake+=dt
      if(this.awake>=34&&this.awake-dt<34)s.echo('tired')
      if(this.awake>=52)this.sleep(s,rooms[view?.index??0])
    }
    const limit=careLimit(s.act)
    if(s.act==='drink'&&!s.found.has('spill')&&s.age>=waterTiming.call&&s.age-dt<waterTiming.call){
      s.noise('falseBell','sill','Một dài, hai ngắn. Lần này tiếng gọi phát ra từ ngưỡng cửa.')
      s.echo('beg')
    }
    if(limit&&s.blackout<=0){
      this.elapsed+=dt
      const at=(t:number)=>this.elapsed>=t&&this.elapsed-dt<t
      if(at(1)||at(limit*.55)||at(limit-25)){
        s.noise('bell',limit===120?'rest':'elder','Hai tiếng ngắn, một tiếng dài. Bà đang gọi.')
        if(this.elapsed>2)s.echo(this.elapsed>=limit-25?'last':'weak')
      }
      if(this.elapsed>=limit)s.finish('bad')
    }
  }
}
