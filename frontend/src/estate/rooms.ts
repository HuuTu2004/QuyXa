import {rooms,rise} from './layout.ts'
import type {Pursuit} from './pursuit.ts'
import type {Story} from './story.ts'

const {abs,cos,sin,hypot}=Math
export const elderDoor=rooms.length,frontDoor=elderDoor+1
const doors=[
  ...rooms.map((z,i)=>({x:1.66,z,label:'phòng '+String.fromCharCode(65+i)})),
  {x:-1.66,z:-4,label:'phòng bà'},
  {x:0,z:10,label:'chính'}
]
export type RoomAction={id:'toggleDoor'|'peek'|'leave'|'lie'|'hide'|'sleep';verb:string;index:number}
export type RoomView={kind:'gap'|'bed'|'under';index:number;x:number;z:number;h:number;yaw:number;pitch:number}

export class Rooms {
  private readonly s:Story
  private next=0
  private encounters=0
  private visitor?:{index:number;time:number;arrive:number;depart:number;feint:boolean;empty:boolean;grabs:boolean;stare:number}
  private search?:{time:number;depart:number;feint:boolean}
  crouched=false
  view?:RoomView
  // The renderer reports blocked hinges. Wait for both the guest and
  // the moving leaf to clear the opening before offering a floor view.
  readonly ajar=new Set<number>()
  private manual=new Map<number,boolean>()
  constructor(s:Story,saved?:[number,boolean][]){
    this.s=s
    if(Array.isArray(saved))for(const pair of saved){
      if(Array.isArray(pair)&&Number.isInteger(pair[0])&&doors[pair[0]]&&typeof pair[1]==='boolean')this.manual.set(...pair)
    }
  }
  snapshot(){return [...this.manual]}
  crouch(){
    const s=this.s
    if(s.trapped||s.branch.sending||s.carrying)return
    if(this.view){this.perform('leave');return}
    this.crouched=!this.crouched
  }
  reset(){
    this.crouched=false
    this.view=undefined
    this.next=0
    this.visitor=this.search=undefined
  }
  transition(){
    this.visitor=undefined
    const {act}=this.s
    if(act==='shutter'||act==='listen'||act==='carry'||act==='escape')this.reset()
    if(act==='shutter')this.manual.clear()
    if(act==='window'||act==='switch')this.manual.delete(frontDoor)
    if(act==='wind'||act==='visit'||act==='ascent')this.manual.delete(0)
    if(act==='missing'||act==='second')this.manual.delete(rooms.length-1)
  }
  open(i:number):boolean{
    const s=this.s
    if(i===0){
      if(s.closed||s.branch.latched)return false
      if(s.act==='wind')return true
    }
    if(i===rooms.length-1&&s.act==='shutter')return false
    if(i===frontDoor){
      if(s.act==='welcome')return false
      if(s.since('escape')||s.leaving)return true
      return this.manual.get(i)??(s.act==='bed'||s.p.level===0&&s.p.z>9.46)
    }
    return this.manual.get(i)??(i===0||i===rooms.length-1||i===elderDoor)
  }
  // A knock is only a sound. During a feint the footsteps fade away
  // down the hall while the hem stays in the slit of light.
  private pattern(){
    const {seed}=this.s.branch
    const n=((seed^(seed>>6))+this.encounters++*13)&31
    const feint=!!(n&1)
    return {n,time:0,arrive:1.18+(n>>3)*.21,depart:4.6+((n>>1)&3)*.58+(feint?2.06:0),feint}
  }
  get visitorZ(){
    const v=this.visitor
    if(!v||v.empty||v.time<v.arrive)return
    return rooms[v.index]-Math.max(0,v.time-v.depart)*4
  }
  get reach(){
    return Math.max(0,((this.visitor?.stare??0)-1.4)/2.49)
  }
  get visitorDoor(){return this.visitor?.index}
  update(dt:number){
    const v=this.visitor
    if(!v||this.ajar.has(v.index))return
    const s=this.s,z=rooms[v.index]
    const t=v.time+=dt,at=(delay:number)=>t>=delay&&t-dt<delay
    if(at(v.arrive))s.noiseAt('knock',1.46,z,'Hai tiếng gõ. Tay nắm cửa khẽ xoay.')
    if(v.grabs&&this.view?.kind==='gap'&&this.view.index===v.index&&t>=v.arrive&&t<v.depart){
      v.stare+=dt
      if(v.stare>=1.4&&v.stare-dt<1.4)s.noiseAt('cut',1.63,z,'Móng tay luồn qua khe cửa…')
      if(this.reach>=1){
        s.die('Những ngón tay xuyên qua khe cửa. Nó cũng nhìn thấy bạn.','fingersMemory')
        return
      }
    }else v.stare=0
    if(v.feint&&at(v.depart-2.45))s.noiseAt('footfalls',.69,z-3.6,'Tiếng chân đang nhỏ dần…')
    if(v.feint&&at(v.depart-1.02))s.noiseAt('sigh',1.42,z,'Có hơi thở sát mặt gỗ.')
    if(at(v.depart))s.noiseAt('cut',.94,z,'Tiếng kim loại kéo lê trên sàn.')
    if(t>v.depart+1.36)this.visitor=undefined
  }
  // The player stays at the last valid walking position. The shade searches
  // along the free aisle beside the mattress, then backs out through the door.
  searchBed(hunt:Pursuit,dt:number){
    const view=this.view
    if(view?.kind!=='under')return false
    const s=this.s,z=rooms[view.index]
    const search=this.search??=this.pattern()
    const t=search.time+=dt,at=(delay:number)=>t>=delay&&t-dt<delay
    if(at(.57)){
      this.manual.set(view.index,true)
      s.noiseAt('door',1.66,z,'Cánh cửa kẽo kẹt.')
    }
    const retreat=Math.max(0,t-search.depart)
    const slide=Math.max(0,Math.min(1,(t-.76)/1.74)-retreat/1.92)
    const x=1.08+3.91*slide
    if(t>.61)hunt.position={x,y:rise,z:z+.04,t}
    if(at(1.29))s.noiseAt('footfalls',x,z,'Tiếng chân dừng ở cuối giường.')
    if(at(2.67))s.noiseAt('cut',x,z,'Lưỡi dao cạ vào thành giường.')
    if(search.feint&&at(search.depart-2.31))s.noiseAt('footfalls',2,z,'Tiếng chân đang nhỏ dần…')
    if(search.feint&&at(search.depart-.83))s.noiseAt('sigh',x,z,'Một hơi thở ngay trước mặt.')
    if(at(search.depart))s.noiseAt('footfalls',x,z)
    if(retreat>1.92){
      this.search=undefined
      s.noiseAt('latch',1.66,z,'Chỉ còn tiếng mưa ngoài cửa sổ.')
      s.branch.loseTrail(s)
    }
    return true
  }
  private facing(x:number,z:number,range:number){
    const {p}=this.s
    const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz)
    return d<range&&(-sin(p.yaw)*dx-cos(p.yaw)*dz)>.42*d
  }
  private nearDoor(){
    const {p}=this.s
    if(p.level===0)return this.facing(0,10,2.86)?frontDoor:-1
    if(p.level!==1||p.z> -2.3)return -1
    return doors.findIndex(({x,z},i)=>i!==frontDoor&&abs(p.z-z)<1.31&&this.facing(x,z,abs(p.x)>1.66?2.22:1.93))
  }
  aim(action:RoomAction){
    const {index,id}=action
    if(id==='hide'||id==='lie')return {x:5.5,z:rooms[index]+1.13,h:.71}
    return {...doors[index],h:1.09}
  }
  get actions():RoomAction[]{
    const s=this.s
    if(s.trapped||s.branch.sending||s.branch.flame||s.branch.intruder||s.since('escape'))return []
    if(this.view){
      const {kind,index}=this.view
      const list:RoomAction[]=[{id:'leave',index,verb:kind==='gap'?'Rời khe cửa':kind==='bed'?'Ngồi dậy':'Bò ra'}]
      if(kind==='bed'&&!s.listening)list.push({id:'sleep',index,verb:'Nhắm mắt'})
      return list
    }
    if(s.p.level===1&&s.p.x>3.55&&!s.carrying&&!s.branch.unlocked&&s.act!=='wind'){
      const index=rooms.findIndex(z=>abs(s.p.z-z)<1.8&&this.facing(5.5,z+1.13,2.22))
      if(index>=0&&!(index===rooms.length-1&&s.day===2)){
        const list:RoomAction[]=[{id:'hide',index,verb:'Chui xuống gầm giường'}]
        if(!s.branch.hunt)list.push({id:'lie',index,verb:'Nằm lên giường'})
        return this.crouched?list:list.reverse()
      }
    }
    const i=this.nearDoor()
    if(i<0||i===0&&(s.act==='wind'||s.branch.latched||s.branch.hunt&&s.p.x>2.06))return []
    if(i===frontDoor&&(s.act==='welcome'||s.night||s.leaving))return []
    const list:RoomAction[]=[]
    const locked=i===rooms.length-1&&s.act==='shutter'
    if(!locked)list.push({id:'toggleDoor',index:i,verb:(this.open(i)?'Đóng':'Mở')+' cửa '+doors[i].label})
    if(i!==frontDoor&&!this.open(i)&&!s.carrying&&!s.branch.hunt){
      list.push({id:'peek',index:i,verb:'Nhìn qua khe dưới cửa'})
      if(this.crouched||s.act==='visit')list.reverse()
    }
    return list
  }
  peek(i:number){
    const {x,z}=doors[i]
    const side=this.s.p.x>x?1:-1
    this.view={kind:'gap',index:i,x:x+side*.185,z,h:.062,yaw:side*Math.PI/2,pitch:-.042}
  }
  perform(id:RoomAction['id']){
    const s=this.s
    if(!s.ready||s.time<this.next)return
    const action=this.actions.find(a=>a.id===id)
    if(!action)return
    this.next=s.time+.35
    if(id==='leave'){
      const search=this.search
      if(search&&search.time>=1.32&&search.time<search.depart+1.48){
        s.die('Một bàn tay chộp lấy cổ chân khi bạn vừa bò ra.','hideMemory')
        return
      }
      if(search&&search.time>search.depart)s.branch.loseTrail(s)
      if(this.visitor)this.visitor.stare=0
      this.search=this.view=undefined
      return
    }
    const i=action.index,{x,z}=doors[i],open=this.open(i)
    if(id==='lie'||id==='hide'){
      this.view=id==='hide'
        ?{kind:'under',index:i,x:5.33,z:z+.81,h:.147,yaw:.62,pitch:.014}
        :{kind:'bed',index:i,x:4.86,z:z+1.13,h:1.06,yaw:-1.22,pitch:.12}
      s.noise('rustle')
      if(id==='hide'&&open&&!s.branch.hunt&&(s.act==='window'||s.act==='switch')){
        const {n}=this.pattern()
        if((n&3)===1||s.branch.attention>=60)s.branch.pursuit(s)
      }
      return
    }
    if(id==='sleep'){
      if(s.night)s.branch.sleep(s,z)
      else{s.blackout=1.4;s.noise('sigh')}
      return
    }
    if(id==='peek'){
      if(this.ajar.has(i)){
        s.noiseAt('latch',x,z,'Cửa vẫn chưa khép hết.')
        return
      }
      if(i===0&&s.act==='visit')return s.use(s.targets().find(t=>t.id==='door'))
      this.peek(i)
      return
    }
    if(i===0&&s.closed){
      if(s.act==='listen')s.use(s.targets().find(t=>t.id==='door'))
      else s.openVigil()
      return
    }
    // From inside, the free corner sweeps back past the player before
    // reaching the jamb. Don't start a knock while the leaf is still blocked.
    const {p}=s
    const front=i===frontDoor,side=i===elderDoor?-1:1
    const inward=front?z-p.z:(p.x-x)*side
    const along=front?p.x+1.18:(z-p.z)*side+.724
    const inArc=inward>0&&along>=0&&hypot(inward,along)<(front?2.68:1.77)
    if(open&&(abs(inward)<(front?.49:.38)||inArc)){
      s.noise('latch',undefined,'Lùi thêm một bước để cửa khép hết.')
      return
    }
    if(this.visitor?.index===i){
      const v=this.visitor
      if(!v.empty&&v.time>=v.arrive&&v.time<v.depart+.24){
        s.die('Bạn hé cửa. Nữ quỷ đã đứng sẵn ở đó.','doorMemory')
        return
      }
      this.visitor=undefined
    }
    this.manual.set(i,!open)
    s.noiseAt(open?'latch':'door',x,z,inArc?'Lùi một bước để nhường chỗ cho cánh cửa.':'')
    if(open&&i<rooms.length&&s.p.x>x&&!s.branch.danger&&(s.act==='window'||s.act==='switch')){
      const pattern=this.pattern()
      const empty=(pattern.n&24)===16&&s.branch.attention<30
      const grabs=!empty&&pattern.feint&&(pattern.n>=24||s.branch.attention>=41)
      this.visitor={index:i,...pattern,empty,grabs,stare:0}
      s.branch.disturb(6)
    }
  }
}
