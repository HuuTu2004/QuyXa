import type {Position} from '../core/collision.ts'
import {elevation,rooms,studyX,type Place} from './layout.ts'
import {person,type Body} from './physics.ts'
import {spots,type Story} from './story.ts'
import {distance,near,Walker,type Direction,type Gesture} from './walking.ts'
import {gateTiming} from './gate.ts'
import {droppingMeal,supper} from './distress.ts'
import {shelterPlaces} from './shelter.ts'

// Same seat numbers as in the coach and the lobby. The last two belong to
// the household. Every place below is a destination, not a keyframed pose.
export const names=['Nghiêm Ấu Bình','Lưu Thừa Phong','Bắc Đảo','Vương Vũ Ngưng','Tiết Quy Trạch','Nha Mạt','Chủ nhà','Đoàn Đoàn']
const cook=0,partner=1,glasses=2,earrings=3,crewcut=4,bob=5,host=6,child=7
const ground=(x:number,z:number):Place=>({level:0,x,z})
const middle=(x:number,z:number):Place=>({level:1,x,z})
const upper=(x:number,z:number):Place=>({level:2,x,z})
const yard=[ground(-1.42,14.47),ground(-.89,17.01),ground(1.89,14.24),ground(1.11,13.52),
  ground(1.48,16.11),ground(-1.67,15.75),ground(.84,11.73),ground(1.39,11.53)]
const front=[ground(-1.54,13.35),ground(-.78,12.79),ground(1.91,13.71),ground(1.28,13.48),
  ground(.73,14.44),ground(-1.45,14.13)]
const tour=[middle(.92,-2.71),middle(-.89,-3.16),middle(.9,-1.25),middle(-4.06,-5.71),
  middle(-1.95,-.87),middle(.91,-5.05),middle(-4.57,-4.34)]
const meal=[ground(-4.11,3.82),ground(-5.28,1.94),ground(5.36,4.68),ground(3.27,4.67),
  ground(6.17,1.06),ground(3.13,.97)]
const bedroom=[middle(3.77,-27.17),middle(3.8,-3.12),middle(3.79,-7.08),middle(5.14,-28.1),
  middle(5.52,-8.14),middle(6.42,-28.67)]
const aroundG=[middle(-.75,-26.69),middle(.88,-26.19),middle(.87,-28.11),middle(0,-25),
  middle(-.84,-25.22),middle(3.77,-27.03)]
const search=[ground(3.67,7.49),ground(-3.83,.21),ground(1.76,8.1),ground(0,0),
  ground(-2.49,8.61)]
const suitcase=ground(1.842,11.339),windowA=middle(6.49,-4.25)
const laundry=middle(-3.6,-5.44),doorA=middle(3.76,-3.57)
const lightStand=middle(-.71,-1.69)
const kitchen=ground(-3.8,.65),foot=ground(-.72,7.48),exit=ground(.42,22.94)
const toFoot=ground(-1.75,6.83),sickroom=middle(-3.73,-4.62)
const supplies=ground(-3.41,1.38),shelf=upper(3.76,6.46),stone=upper(4.76,8.74)
const inside=upper(5.06,3.49),cord=upper(4.1,8.76)
const refugeWatch=upper(5.54,3.57),refugeBed=upper(2.84,4.94)
const boarding=ground(.89,23.05),secondSurvivor=ground(-.7,23.04)
const lampStand=ground(-.95,22.17),behindParty=ground(-.28,18.21)
const {abs,min,max}=Math

function walk(to:Place,watch?:Position,gesture:Gesture='idle',pace=2.12,lead=false):Direction{
  return {to,watch,gesture,pace,lead}
}
function after(delay:number,age:number,d:Direction){d.wait=delay>age;return d}
function preparation(s:Story,who:'phong'|'binh',actor:Walker){
  if(s.shelter.carrier('wedge')===who){
    const place=upper(3.91,3.31)
    return walk(place,shelterPlaces.threshold,near(actor,place,.43)?'work':'guard',1.93)
  }
  if(s.shelter.carrier('lamp')===who){
    const place=upper(5.21,8.03)
    return walk(place,shelterPlaces.lamp,near(actor,place,.52)?'jade':'guard',2.14)
  }
}

export class Crew {
  actors=names.map((_,i)=>new Walker(i))
  private act=''
  private revision=-1
  private farewell=0
  private diningSet=false
  private panic=0
  private lastAlarm=''
  private cooldown=0
  private supplies:'out'|'back'|'window'|'waiting'='out'
  private hanging=0
  private gone=false
  get friend(){return this.actors[partner]}
  get returning(){return this.supplies==='back'}
  get delivered(){return this.supplies==='window'||this.supplies==='waiting'}
  get jade(){return this.supplies==='waiting'&&this.hanging<.59}
  get luggage(){return this.actors[child].alive}
  get walkingOut(){return this.farewell>=3}
  get stirring(){return this.friend.gesture==='work'&&near(this.friend,meal[partner],.4)&&this.friend.stride<.16}

  // A passer-by in the corridor should never swing every door open.
  readonly passing=new Set<number>()
  private passage(a:Place,b:Place){
    if(a.level!==1||abs(a.x)>3.45)return
    const room=(p:Place)=>p.level!==1?-1:p.x>1.65?rooms.findIndex(z=>abs(p.z-z)<2):p.x< -1.65&&p.z< -2.4?rooms.length:-1
    const from=room(a),to=room(b)
    if(from===to)return
    const door=from>=0?from:to
    if(door>=0&&abs(a.z-(rooms[door]??-4))<1.29)this.passing.add(door)
  }
  private family(s:Story,a:Walker):Direction|undefined{
    const i=a.index,{act,age,p}=s
    if(this.gone||s.since('window'))return
    if(act==='welcome')return walk(yard[i],i===host?p:yard[host],i===host?'wave':'worry')
    if(act==='bed'){
      if(i===child)return walk(yard[i],p,'worry')
      return after(1.41,age,walk(tour[host],spots.elder,'point',2.13,true))
    }
    if(i===host){
      if(!this.farewell&&near(a,kitchen,.49))this.farewell=1
      if(this.farewell===1&&a.beat>1.57&&a.gesture==='point'&&!s.voice?.speaker.includes('Chủ nhà'))this.farewell=2
      if(this.farewell<2)return walk(kitchen,spots.tray,'point',2.68)
      if(this.farewell===2&&near(a,yard[host],.45))this.farewell=3
      if(this.farewell===2)return walk(yard[host],yard[child],'idle',3.2)
      if(near(a,exit,.47))this.gone=true
      return walk(exit,this.actors[child],'idle',2.22)
    }
    if(this.farewell<3)return walk(yard[child],this.actors[host],'worry')
    // The girl turns back at the gate, just as the player loses sight of her.
    const glance=a.z>16.48&&a.z<17.89
    return walk(ground(-.26,22.49),glance?p:this.actors[host],glance?'worry':'idle',glance?.66:2.43)
  }

  private companion(s:Story,a:Walker):Direction{
    const {p,act,age}=s
    switch(act){
      case 'welcome':{
        if(s.voice?.speaker===names[partner]&&s.age<5&&!s.cycle)
          return walk(ground(-1.31,16.33),spots.pond,'point',1.14)
        return walk(front[partner],p,'wave',1.92,true)
      }
      case 'bed':return after(2.17,age,walk(tour[partner],spots.elder,'point',2.47,true))
      case 'dinner':return walk(meal[partner],spots.pan,'work',2.89,true)
      case 'towel':case 'care':{
        if(!s.distressAlarm)return walk(meal[partner],spots.pan,'work')
        if(act==='towel'&&age<supper.cry+.48)return walk(meal[partner],toFoot,'guard')
        const helped=s.found.has('vuNgung')
        return walk(helped?laundry:sickroom,helped?spots.elder:spots.vuNgung,'tend',3.66)
      }
      case 'window':
        return walk(bedroom[partner],s.cue?spots.ceiling:windowA,'point',3.09,true)
      case 'visit':return walk(doorA,s.vigilClear||age<1.24?p:spots.door,s.vigilClear?'look':s.doorHeld?'push':age<1.24?'hush':'listen',4.58)
      case 'shutter':case 'missing':
        return walk(aroundG[partner],act==='missing'?spots.body:spots.shutter,'point',2.83,true)
      case 'fork':case 'cook':
        return walk(meal[partner],act==='fork'?spots.table:spots.pan,act==='fork'?'look':'work',3.16)
      case 'taste':case 'plain':case 'feed':
        return walk(laundry,spots.elder,'tend',2.86)
      case 'evidence':case 'second':{
        if(p.level===1)return walk(aroundG[partner],s.found.has('shutter')?spots.body:spots.shutter,'guard',3.59,true)
        const shoes=!s.found.has('rack')&&(s.found.has('bag')||p.z>3)
        return walk(shoes?ground(1.76,7.87):search[partner],shoes?spots.rack:spots.bag,'look',2.92,true)
      }
      case 'switch':return walk(lightStand,spots.light,'point',3.42)
      case 'wind':case 'listen':
        return walk(doorA,act==='listen'&&!s.quiet?p:spots.door,act==='listen'?(s.quiet?'point':s.doorHeld?'push':'hush'):'guard',4.26)
      case 'ascent':{
        // Leave room for the player to go through the iron gate first.
        const d=walk(p,spots.iron,'guard',2.84)
        d.radius=1.27
        return d
      }
      case 'study':{
        const book=!s.found.has('book'),bones=!s.found.has('bones')
        const item=book?spots.book:bones?spots.bones:spots.pendant
        return walk(book?upper(5.37,7.49):bones?upper(5.42,5.12):stone,item,bones&&!book?'look':'point',2.96,true)
      }
      case 'rescue':case 'carry':{
        if(this.supplies==='out'&&near(a,supplies,.24))this.supplies='back'
        if(this.returning&&near(a,shelf,.28))this.supplies='window'
        if(this.supplies==='window'&&near(a,stone,.28))this.supplies='waiting'
        if(this.supplies==='out')return walk(supplies,undefined,'idle',4.76)
        if(this.returning)return walk(shelf,undefined,'bags',4.62)
        if(this.supplies==='window')return walk(stone,spots.pendant,'reach',4.1)
        return walk(inside,spots.sill,'jade',4.19)
      }
      case 'grab':{
        this.supplies='waiting'
        // Keep his chest towards the victim as he backs through the doorway.
        const x=age<1.56?max(3.56,min(5.65,p.x)):studyX
        const d=walk(age<3.21?upper(x,p.z+.92):stone,p,age<3.21?'reach':'jade',4.86)
        d.rescue=age<3.21
        d.radius=.04
        d.backwards=age>=1.39&&age<3.21
        return d
      }
      case 'safe':
        return this.hanging<.91?walk(stone,spots.pendant,'reach',3.83):
          walk(upper(5.06,8.42),p,'down',1.21)
      case 'voices':return walk(inside,spots.sill,'call',2.25)
      case 'signal':case 'loss':{
        const phase=s.shelter.phase
        if(s.rescued&&phase==='quiet'&&s.shelter.stageAge<2.02)
          return walk(refugeWatch,upper(5.02,3.84),'reach',1.51)
        if(s.shelter.approaching||phase==='departing')
          return walk(refugeWatch,shelterPlaces.outside,phase==='crossing'?'reach':phase==='departing'?'call':'guard',2.32)
        if(s.shelter.threadDropped)return walk(cord,spots.letter,'pull',2.41)
        return walk(refugeWatch,phase==='quiet'?spots.rest:spots.letter,phase==='quiet'?'worry':'listen',1.79)
      }
      case 'water':case 'drink':
        return walk(upper(5.48,5.45),act==='drink'&&age>.9?spots.rest:spots.flask,'tend',1.69)
      case 'watch':return preparation(s,'phong',a)??walk(upper(5.48,5.45),spots.rest,'worry',1.46)
      case 'arrival':return walk(inside,spots.sill,'point',2.54)
      case 'offer':return walk(upper(3.92,4.77),spots.rest,'worry',1.96)
      case 'wait':
        if(age<4.46)return walk(upper(3.88,4.27),spots.rest,'push',1.57)
        return walk(upper(5.72,3.57),s.feeding?spots.pendant:spots.sill,s.feeding?'look':'worry',2.68)
      case 'escape':{
        const job=s.shelter.carrier('wedge')==='phong'&&age<1.42
        return job?walk(inside,spots.sill,'push',2.69):walk(boarding,p,'wave',5.78)
      }
      case 'onboard':case 'aboard':return walk(boarding,p,'wave',5.78)
      case 'transfer':return s.shelter.carrier('lamp')==='phong'&&(s.gate?.age??0)<gateTiming.lamp+.42
        ?walk(lampStand,spots.bus,'push',4.46):walk(boarding,spots.bus,s.gate?.available?'wave':'look',3.72)
    }
  }

private guest(s:Story,a:Walker):Direction|undefined{
    const i=a.index,{act,p,age}=s
    if(i>=host)return this.family(s,a)
    if(i===partner)return this.companion(s,a)
    if(act==='welcome'){
      if(age<[3.8,0,2.9,1.4,3.1,4.6][i])return walk(yard[i],yard[[5,1,3,2,2,0][i]],i===bob?'worry':'idle')
      return walk(front[i],yard[host],'idle',1.02+.12*i)
    }
    if(act==='bed'){
      const d=walk(tour[i],i===earrings?spots.elder:tour[host],i===earrings?'tend':'idle',2.08+.084*i)
      return after([3.96,0,4.69,2.93,5.47,6.2][i],age,d)
    }
    if(act==='dinner'){
      const task=i===cook?'work':i===crewcut?'point':'idle'
      return walk(meal[i],i===cook?spots.rice:meal[i===crewcut?earrings:crewcut],task,2.46)
    }
    if(s.day===1){
      if(i===earrings){
        if(act==='towel'||act==='care'){
          if(!s.distressAlarm)return walk(supper.serving,spots.elder,droppingMeal(s)?'guard':'bowl',1.38)
          const helped=s.found.has('vuNgung')
          const supported=helped||act==='care'&&near(this.friend,supper.vuNgung,1.25)
          const d=walk(helped?supper.composed:supper.vuNgung,spots.elder,supported?'worry':'down',1.27)
          if(!supported&&!near(a,supper.vuNgung,.2))d.backwards=true
          return d
        }
        if(s.lampWaiting){
          if(s.distress&&age<supper.approachLamp)return walk(s.found.has('vuNgung')?supper.composed:supper.vuNgung,p,'worry',1.53)
          return walk(supper.lamp,spots.shutter,'point',2.71)
        }
      }
      if(s.since('window'))return walk(bedroom[i],i===bob?bedroom[cook]:spots.door,'idle',2.69)
      if(!s.distressAlarm)return walk(meal[i],meal[crewcut],i===cook?'work':'idle')
      if(i===cook)return walk(toFoot,supper.door,'guard',2.2)
      return walk(meal[i],toFoot,'worry')
    }
    if(i===cook&&act==='signal'&&s.shelter.approaching){
      if(s.shelter.phase==='crossing'){
        const side=p.x<studyX?1:-1
        const d=walk(upper(studyX+side*.47,3.54),refugeWatch,'reach',2.14)
        d.rescue=true
        return d
      }
      return walk(shelterPlaces.outside,refugeWatch,s.shelter.phase==='threshold'?'reach':'guard',s.shelter.route==='stairs'?5.08:3.53)
    }
    if(i===cook&&s.rescued){
      if(act==='signal'&&s.shelter.stageAge<2.02)return walk(upper(5.02,3.84),refugeWatch,'reach',1.62)
      if(act==='transfer'){
        const t=s.gate?.age??0
        if(s.shelter.carrier('lamp')==='binh'&&t<gateTiming.lamp+.42)return walk(lampStand,spots.bus,'push',5.72)
        return t<gateTiming.companion-1.65?walk(behindParty,p,'guard',5.64):walk(secondSurvivor,spots.bus,'call',5.64)
      }
      if(s.chasing){
        if(s.shelter.carrier('wedge')==='binh'&&age<1.52)return walk(inside,spots.sill,'push',2.7)
        return after(.64,age,walk(s.shelter.carrier('lamp')==='binh'?lampStand:behindParty,p,'call',5.64))
      }
      if(s.onCoach)return walk(secondSurvivor,p,'call',5.64)
      if(s.day===5)return walk(upper(5.81,3.73),spots.sill,'guard',2.28)
      if(act==='watch')return preparation(s,'binh',a)??walk(refugeBed,spots.rest,'down',1.7)
      return walk(refugeBed,act==='drink'&&age<.9?spots.flask:spots.rest,act==='drink'&&age>=.9?'tend':'worry',1.87)
    }
    if(i===earrings||s.since('ascent'))return
    if(i===cook&&s.gChanged&&!s.since('wind'))return walk(s.cookPosition(true),p,s.found.has('cookReal')?'guard':'work',3.71)
    if(act==='shutter'||act==='missing'){
      return walk(i===bob&&act==='shutter'?middle(.86,-27.38):aroundG[i],spots.body,i===bob?'worry':i===glasses?'look':'idle',2.53)
    }
    if(i===bob){
      if(this.panic>=2)return
      if(act==='fork')return after(1.3,age,walk(laundry,spots.fork,'look',3.25))
      if(!this.panic&&act==='cook'&&age<.78)return walk(laundry,spots.fork,'worry')
      this.panic=1
      if(near(a,foot,.4)&&p.level===1||near(a,ground(-2.13,9.15),.3)){
        this.panic=2
        return
      }
      return walk(p.level===1?foot:ground(-2.13,9.15),undefined,'worry',4.16)
    }
    if(s.since('wind'))return walk(i===cook?middle(6.55,-8.72):bedroom[i],bedroom[glasses],'worry',3.62)
    if(s.gChanged){
      if(p.level===1&&!s.found.has('body'))return after(1.08+.37*i,age,walk(aroundG[i],spots.body,'worry',3.22))
      return walk(search[i],i===crewcut?spots.rack:foot,'call',2.35)
    }
    if(i===cook)return walk(meal[i],spots.rice,'work',3.24)
    if(i===glasses&&act==='fork')return walk(middle(-.89,-3.54),spots.elder,'point',3.47)
    return walk(meal[i],i===crewcut?spots.table:meal[crewcut],i===glasses?'worry':'idle',2.28)
  }

  // A loaded checkpoint or a genuine time cut can start a new arrangement.
  // Ordinary objectives only redirect actors who are already in the world.
  private startPlace(s:Story,a:Walker,d:Direction):Place{
    const i=a.index
    switch(s.act){
      case 'welcome':case 'bed':return yard[i]
      case 'towel':if(i===earrings)return s.distressAlarm?supper.vuNgung:middle(-2.68,-4.03);break
      case 'shutter':if(i===partner)return bedroom[i];break
      case 'window':if(i===earrings)return tour[i];break
      case 'cook':if(i===bob)return laundry;break
      case 'ascent':return doorA
      case 'rescue':return inside
      case 'carry':return shelf
      case 'voices':return upper(5.25,7.8)
      case 'signal':
        if(i===cook&&s.shelter.approaching)return shelterPlaces.stairs
        break
      case 'arrival':return upper(5.07,8.24)
      case 'transfer':return i===partner?s.shelter.carrier('lamp')==='phong'&&!s.gate?.lampLit?lampStand:boarding:
        s.gate?.companionAtGate?secondSurvivor:s.shelter.carrier('lamp')==='binh'&&!s.gate?.lampLit?lampStand:behindParty
    }
    return d.to
  }

  update(s:Story,dt:number,solids:Body[],step?:(a:Walker)=>void){
    const {p,act}=s
    const fresh=this.revision!==s.revision
    if(fresh){
      this.revision=s.revision
      this.gone=s.since('towel')
      this.diningSet=false
      this.farewell=this.panic=this.hanging=this.cooldown=0
      this.lastAlarm=''
      this.supplies=s.since('safe')?'waiting':act==='carry'?'back':'out'
      if(s.since('safe'))this.hanging=1
    }
    const changed=this.act!==act
    const cut=fresh||changed&&['towel','shutter','voices','water','arrival'].includes(act)&&s.blackout>.8
    if(changed&&act==='towel')this.gone=true
    this.act=act
    this.cooldown-=dt
    const sudden=s.cue&&s.cue!==this.lastAlarm
    this.lastAlarm=s.cue
    // Once the player has barred A, only the arriving companion may still enter.
    const open=s.access
    if(act==='safe'&&(this.hanging>0||near(this.friend,stone,.53)||s.age>3.35))this.hanging+=dt
    if(act==='grab')this.hanging=0
    if(cut)this.actors=names.map((_,i)=>new Walker(i))
    this.passing.clear()
    const roles=this.actors
    const speaking=names.indexOf(s.voice?.speaker??'')
    for(const a of roles){
      const d=this.guest(s,a)
      if(!d){a.alive=false;continue}
      if(!a.alive||cut){
        const start=this.startPlace(s,a,d)
        a.start(start,d.watch??p)
      }
      if(sudden||changed&&((act==='fork'&&a.index!==partner)||act==='arrival'))a.alarm=1
      if(a.index===speaking&&a.gesture!=='work'&&a.gesture!=='reach'&&a.gesture!=='pull'&&near(a,p,4.3)){
        if(a.beat%3.54<1.42||d.gesture==='idle')d.watch=p
      }else if(speaking>=0&&roles[speaking].alive&&d.gesture==='idle'&&near(a,roles[speaking],5.7)){
        d.watch=roles[speaking]
      }else if(near(a,p,1.68)&&d.gesture==='idle')d.watch=p
      if(s.fatal)continue
      if(a.index===partner&&(act==='switch'||act==='wind'||act==='taste'))d.pace=4.83
      this.passage(a,d.to)
      const crossing=a.index===cook&&act==='signal'&&s.shelter.phase==='crossing'
      const access=crossing?{...open,refuge:false}:a.index===partner&&s.admitting?{...open,shut:false}:open
      a.walk(dt,d,p,access,solids,roles)
      if(a.index===cook&&act==='signal')s.shelter.runner(s,a,dt)
      if(a.step&&this.cooldown<=0&&!s.closed&&act!=='wind'&&act!=='grab'&&distance(p,a)<5.8&&abs(elevation(a)-elevation(p))<1.88){
        step?.(a)
        this.cooldown=.104
      }
    }
    // The cook can step aside when approached without making her double vanish.
    this.diningSet=s.canConfirmCook&&(roles[cook].alive&&near(roles[cook],s.cookPosition(true),.78)||this.diningSet&&!s.cookRetreated)
    s.branch.diningReady=this.diningSet
    const ngung=roles[earrings]
    s.lampWitness=s.lampWaiting&&ngung.alive&&near(ngung,supper.lamp,.73)?{x:ngung.x,z:ngung.z}:undefined
    s.admitting=(act==='window'||act==='visit'||act==='wind'||act==='listen')&&
      !(this.friend.level===1&&this.friend.x>2.42&&abs(this.friend.z+4)<1.78)
    s.hanging=act==='safe'&&this.hanging<.59
    s.friend=act==='safe'?{x:this.friend.x,z:this.friend.z}:undefined
    s.leaving=s.act==='dinner'&&!this.gone&&(this.farewell<3||this.actors[host].z<12.72)
    for(const a of roles){
      if(!a.alive||a.level!==p.level||distance(p,a)>2.1)continue
      // Never pin the player under an ally during forced walking.
      if(s.trapped||s.ending||s.chasing||s.branch.hunt)continue
      solids.push(person(a.level,a.x,a.z))
    }
    if(this.luggage&&!this.walkingOut)solids.push(person(0,suitcase.x,suitcase.z))
  }
}
