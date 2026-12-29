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
  flame=0
  awake=0
  intruder=0
  get lids(){return this.intruder>10?1:Math.min(.71,Math.max(0,(this.awake-29)/31))}
  get danger(){return this.flame>0||this.intruder>0}
  private sleep(s:Story){
    this.intruder=11.5;this.awake=0;s.blackout=1.57;s.noise('door','door')
    Object.assign(s.p,{level:1,x:4.53,z:-4.01,yaw:-2.21,pitch:-.41})
  }
  targets(s:Story,add:Add){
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
