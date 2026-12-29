import type {Story,Act,Spot} from './story.ts'

export const outcomes={
  normal:{title:'Hai người trở về',kind:'Kết thường',line:'Trong lòng bàn tay, miếng huyết ngọc vẫn còn ấm. Thừa Phong xé đôi tấm vé. Anh đặt nửa còn lại lên ghế trống cạnh cửa.'},
  hidden:{title:'Sợi chỉ thứ ba',kind:'Kết ẩn',line:'Ấu Bình quấn sợi chỉ đỏ quanh ba cổ tay. Qua cửa kính, một bàn tay già nua gõ lên song sắt. Hai tiếng ngắn. Một tiếng dài.'},
  bad:{title:'Chiếc chuông câm',kind:'Kết xấu',line:'Bàn tay bà buông rơi chiếc chuông. Từng cái tên trên cánh cửa máu bị gạch đi. Khi dòng cuối cùng biến mất, cả căn nhà tắt thở.'},
  false:{title:'Ghế số bảy',kind:'Kết giả',line:'Mọi người cùng quay lại. Vũ Ngưng tháo chiếc khuyên tai, đặt vào tay bạn. Ngoài cửa kính, cổng biệt thự lại hiện ra. Lần thứ bảy.'}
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
export interface RecordOfCare {elapsed:number;seed:number}

type Add=(id:Spot,verb:string,optional?:boolean)=>void

export class Branches {
  unlocked=false
  loop=false
  private firstSeal=false
  mistakes=0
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
  get danger(){return this.unlocked||this.flame>0||this.intruder>0}
  private sleep(s:Story){
    this.intruder=11.5;this.awake=0;s.blackout=1.57;s.noise('door','door')
    Object.assign(s.p,{level:1,x:4.53,z:-4.01,yaw:-2.21,pitch:-.41})
  }
  targets(s:Story,add:Add){
    if(this.loop){
      add('sun','Ấn dấu mặt trời');add('moon','Ấn dấu trăng khuyết')
      return true
    }
    if(this.unlocked){add('landing','Bước vào hành lang');return true}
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
      case 'key':s.found.add(id);s.noise('latch',id);s.echo('key');s.save();return true
      case 'iron':
        if(!this.canUnlock(s)||!s.found.has('key'))return false
        this.unlocked=true;s.noise('latch',id);s.echo('unlock');return true
      case 'landing':this.resetLoop(s);return true
      case 'sun':case 'moon':
        if((id==='moon')===(this.moonFirst===this.firstSeal))this.resetLoop(s)
        else if(!this.firstSeal){this.firstSeal=true;s.noise('latch',id,'Ổ khóa xoay nửa vòng.')}
        else{
          this.unlocked=this.loop=false
          Object.assign(s.p,{level:1,x:-2.84,z:-.82,yaw:0,pitch:.07})
          s.blackout=1.12;s.noise('door','iron');s.echo('out')
          s.found.add('landing');s.save()
        }
        return true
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
          this.flame=5;s.noise('snap','candle','Lửa chuyển xanh.');s.echo('wick')
        }
        return true
      default:return false
    }
  }
  seed=Math.floor(Math.random()*65536)
  get busSide(){return this.seed&1?1:-1}
  cookX(real:boolean){return !!(this.seed&2)===real?3:6}
  elapsed=0
  snapshot():RecordOfCare{return {elapsed:this.elapsed,seed:this.seed}}
  restore(data?:RecordOfCare){
    if(data&&Number.isInteger(data.seed))this.seed=data.seed
    this.elapsed=Number.isFinite(data?.elapsed)?Math.max(0,data!.elapsed):0
  }
  transition(act:Act){
    if(act!=='visit')this.awake=0
    if(!careLimit(act))this.elapsed=0
  }
  warning(s:Story){
    if(this.loop){
      const order=this.firstSeal?(this.moonFirst?'Còn dấu mặt trời':'Còn dấu trăng khuyết'):
        this.moonFirst?'Trăng trước, mặt trời sau':'Mặt trời trước, trăng sau'
      return order+' · Vòng '+(this.mistakes+1)+' / 3'
    }
    if(this.unlocked)return 'Khóa sắt đã mở. Đi hết bậc thang phía sau cổng.'
    if(this.intruder)return 'Có người trên giường! Uống nước hoặc rửa mặt · '+Math.ceil(Math.min(10,this.intruder))+' s'
    if(!this.flame&&this.awake>=34&&!s.listening)return 'Mí mắt trĩu xuống. Uống nước hoặc vào buồng tắm rửa mặt.'
    if(this.flame)return 'Thổi tắt nến · '+Math.ceil(this.flame)+' s'
    if(s.doubles&&s.found.has('mirror'))return 'Trong gương chỉ có cô gái đứng bên '+(this.cookX(true)===3?'trái':'phải')+' khi nhìn về phía gương.'
    const limit=careLimit(s.act)
    if(!limit||this.elapsed<limit*.55)return ''
    const time=Math.max(0,Math.ceil(limit-this.elapsed))
    const task=limit===150?'Lau mặt cho bà':limit===180?'Cho bà ăn cháo trắng':'Cho bà uống nước'
    return (time<=25?'Bà đang lịm đi! ':'Chuông yếu dần · ')+task+' · '+time+' s'
  }
  update(s:Story,dt:number){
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
    if(s.p.level===1&&s.p.x>2&&Math.abs(s.p.z+4)<2&&
      (s.act==='window'||s.act==='visit'&&!s.listening||s.act==='listen'&&s.quiet)){
      this.awake+=dt
      if(this.awake>=34&&this.awake-dt<34)s.echo('tired')
      if(this.awake>=52)this.sleep(s)
    }
    const limit=careLimit(s.act)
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
