import test from 'node:test'
import assert from 'node:assert/strict'
import {Story,spots} from '../src/estate/story.ts'
import {Crew} from '../src/estate/crew.ts'
import {falseRide,endingTime} from '../src/estate/finale.ts'
import {gateLine} from '../src/estate/gate.ts'
import {shelterPlaces} from '../src/estate/shelter.ts'
import {move,nextCorner,elevation,rise} from '../src/estate/layout.ts'

const storage=new Map()
const casts=new WeakMap()
globalThis.localStorage={
  getItem:key=>storage.get(key)??null,
  setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key)
}
function advance(s,seconds){
  const cast=casts.get(s)
  for(let i=0;i<Math.round(seconds*20);i++){
    s.update(.05)
    cast?.update(s,.05,[])
  }
}
const load=(name,exit=()=>{})=>new Story(name,()=>()=>{},exit)
function resume(name,act,level,x,z){
  storage.set('qx-estate-v1:'+name,JSON.stringify({act,p:{level,x,z,yaw:0,pitch:0},found:[],care:{elapsed:0,seed:18,attention:0}}))
  const s=load(name)
  assert.equal(s.act,act)
  advance(s,1.2)
  return s
}
function use(s,id){
  advance(s,.75)
  const t=s.targets().find(t=>t.id===id)
  assert.ok(t,id+' missing at '+s.act)
  s.use(t)
}
test('missing a call weakens the elder, persists across reloads and ends the contract before day five',()=>{
  const s=resume('care','water',2,3.85,7.15)
  advance(s,90)
  assert.match(s.warning,/bà/i)
  use(s,'flask')
  advance(s,4)
  s.persistProgress()
  const restored=load('care')
  assert.equal(restored.act,'drink')
  assert.equal(restored.age,s.age)
  assert.equal(restored.branch.elapsed,s.branch.elapsed)
  advance(restored,30)
  assert.equal(restored.ending,'bad')
  assert.equal(restored.day,4)
  assert.equal(restored.canRecover,false)
  const result=load('care')
  assert.equal(result.day,4)
  assert.equal(result.ending,'bad')
  assert.ok(result.canRecover)
  assert.deepEqual(result.endings,['bad'])
  result.use()
  assert.equal(result.act,'water')
  assert.equal(result.cycle,0)
  assert.equal(result.branch.elapsed,0)
})

test('a legacy first or second day save can retry its care task with enough time',()=>{
  for(const [act,elapsed] of [['care',149.7],['feed',179.7]]){
    const name='legacy-'+act
    storage.set('qx-estate-v1:'+name,JSON.stringify({act,p:{level:1,x:-4.4,z:-5.36,yaw:0,pitch:0},
      found:[act==='care'?'cloth':'rice'],care:{elapsed,seed:18,attention:15}}))
    const s=load(name)
    advance(s,2)
    assert.equal(s.ending,'bad')
    const failed=load(name)
    failed.use()
    assert.equal(failed.act,act)
    assert.equal(failed.branch.elapsed,0)
    assert.equal(failed.runSeed,18)
    use(failed,'elder')
    assert.equal(failed.act,act==='care'?'window':'evidence')
  }
})
function walk(s,id){
  const target=s.targets().find(t=>t.id===id)
  assert.ok(target,s.act+' has no '+id)
  const {p}=s
  for(let j=0;j<680;j++){
    if(id==='gate'&&s.act==='transfer')return
    if(id==='landing'&&s.branch.loop)return
    if(s.act==='grab'&&id==='sill')return
    const d=Math.hypot(target.x-p.x,target.z-p.z)
    if((id!=='bolt'||p.x>2.06)&&(id!=='flask'||s.canFillCup)&&p.level===target.level&&d<target.range*.79&&Math.abs(elevation(p)-target.level*rise)<.6){
      use(s,id)
      assert.ok(!s.fatal,s.failure)
      return
    }
    const q=nextCorner(p,id==='flask'?shelterPlaces.fill:target,s.access)
    const scale=Math.min(1,.189/Math.max(.001,Math.hypot(q.x-p.x,q.z-p.z)))
    move(p,(q.x-p.x)*scale,(q.z-p.z)*scale,s.access)
    advance(s,.05)
    assert.ok(!s.fatal,s.failure)
  }
  assert.fail('Unreachable '+id+' from '+JSON.stringify(p))
}

function reachGate(name, rescued=false, exit=()=>{},lamp=false){
  resume(name,'offer',2,4.69,5.39)
  const s=load(name,exit)
  s.shelter.restore({rescue:rescued?'stairs':undefined,jobs:lamp?{phong:'lamp'}:{}})
  s.markRetry()
  use(s,'rest')
  advance(s,7)
  walk(s,'pendant')
  assert.ok(s.chasing)
  assert.deepEqual(s.targets().map(t=>t.id),['gate'])
  walk(s,'gate')
  assert.equal(s.act,'transfer')
  assert.ok(s.p.z>=gateLine)
  return s
}

test('stepping off before the coach moves preserves the trip to the hall across reloads',()=>{
  let home
  const s=reachGate('stepped-off')
  walk(s,'bus')
  assert.equal(s.ending,undefined)
  s.use()
  assert.ok(s.onCoach,'The boarding input cannot also open the exit')
  assert.equal(load('stepped-off').onCoach,true)
  advance(s,3.32)
  assert.match(s.cue,/còi/)
  s.stepOffCoach()
  assert.equal(s.onCoach,false)
  assert.equal(s.chasing,false)
  assert.equal(s.targets().length,0,'Wait until the approaching coach stops')

  const restored=load('stepped-off',rescued=>{home=rescued})
  advance(restored,8)
  assert.equal(restored.ending,undefined)
  assert.ok(!restored.fatal)
  walk(restored,'bus')
  advance(restored,1.2)
  restored.stepOffCoach()
  assert.equal(restored.gate.available,'real','The real coach waits through a second look')
  advance(restored,.4)
  restored.use(restored.targets().find(t=>t.id==='bus'))
  assert.equal(restored.act,'onboard')
  advance(restored,1.2)
  restored.use()
  assert.deepEqual(restored.endings,['normal'])
  const result=load('stepped-off',rescued=>{home=rescued})
  assert.equal(result.ending,'normal')
  assert.equal(home,undefined)
  result.use()
  assert.equal(home,false)
  assert.deepEqual(load('stepped-off').endings,['normal'])
})

test('the lure locks after the warning and resumes the same gate on retry',()=>{
  const s=reachGate('locked-in',true,()=>assert.fail('The false coach cannot go to the hall'))
  walk(s,'bus')
  assert.ok(s.rescued)
  advance(s,falseRide.latch+.43)
  assert.ok(s.canStepOff)
  assert.ok(!s.endings.length)
  advance(s,1.2)
  assert.equal(s.ending,'false')
  assert.ok(!s.canStepOff)
  const restored=load('locked-in')
  assert.equal(restored.day,5)
  assert.equal(restored.ending,'false')
  assert.ok(restored.canRecover)
  assert.deepEqual(restored.endings,['false'])
  advance(s,falseRide.driver-s.age+.24)
  assert.match(s.voice?.words??'',/Đến nơi rồi. Mời bảy vị xuống xe./)
  s.use()
  assert.equal(s.day,5)
  advance(s,endingTime.false-s.age+.2)
  assert.ok(s.canRecover)
  restored.use()
  assert.equal(restored.act,'transfer')
  assert.equal(restored.cycle,0)
  assert.equal(restored.runSeed,s.runSeed)
  assert.equal(restored.shelter.rescue,'stairs')
  assert.equal(restored.gate.available,'lure')
  assert.equal(restored.gate.age,0)
  assert.deepEqual(s.endings,['false'])
})

test('early jade contact and the stair rescue share one penalty, and a wedge delays the trail',()=>{
  for(const [rescue,wedge,touch,expected] of [[undefined,false,false,6.7],['stairs',false,true,4.7],['stairs',true,true,7.2],[undefined,true,false,9.2]]){
    const s=resume('chase-'+expected,'offer',2,4.69,5.39)
    s.shelter.restore({rescue,jobs:wedge?{phong:'wedge'}:{}})
    use(s,'rest')
    if(touch){
      use(s,'pendant')
      assert.equal(s.act,'wait')
      assert.ok(s.jadeRecoil&&!s.fatal)
      use(s,'pendant')
    }
    advance(s,7)
    use(s,'pendant')
    for(let n=0;!s.pursuer&&!s.fatal&&n<220;n++){
      s.p.x=4.62+2*Math.cos(n*.034)
      s.p.z=6.12+2*Math.sin(n*.034)
      s.update(.05)
    }
    assert.ok(s.pursuer&&!s.fatal)
    assert.ok(Math.abs(s.age-expected)<.051,'Trail sampler began at '+s.age+' with expected delay '+expected)
  }
})

test('a second survivor can be led upstairs with the bell code, earring thread and a promise to the real cook',()=>{
  let broughtHome=false
  let s=load('thread')
  const path=(...ids)=>ids.forEach(id=>walk(s,id))
  path('hostess','elder','tray','cloth','elder','bell','window')
  advance(s,10)
  path('shutter','body','thread','fork','beef','elder','rice','elder','mirror')
  const real=s.targets().find(t=>t.id==='cookReal')
  assert.match(s.warning,real.x<4.5?/trái/:/phải/)
  path('cookReal','rack','bag','shutter','body','light','door')
  advance(s,10)
  path('door','book','pendant','bones','elder','sill')
  advance(s,4)
  path('friend','bind')
  s=load('thread',ok=>{broughtHome=ok})
  casts.set(s,new Crew())
  path('letter','short','short','long')
  advance(s,1.5)
  path('lowerDiary')
  advance(s,1.55)
  path('holdThread')
  advance(s,12)
  Object.assign(s.p,{x:4.68,z:3.42})
  advance(s,2.4)
  assert.equal(s.shelter.rescue,'thread')
  path('shelterSeat','flask','rest','wedge','lamp','shelterSeat','sill','rest')
  advance(s,7)
  path('pendant','gate')
  assert.ok(s.rescued)
  advance(s,5)
  assert.equal(s.gate.available,'real')
  path('bus')
  advance(s,1.24)
  assert.equal(s.gate.seated,false)
  s.pullAubinh()
  advance(s,.75)
  assert.ok(s.gate.seated)
  s.use()
  assert.equal(s.ending,'hidden')
  assert.deepEqual(s.endings,['hidden'])
  advance(s,18)
  s.use()
  assert.ok(broughtHome)
})

test('early household observations persist and choosing plain porridge keeps the same care clock',()=>{
  let s=resume('early-evidence','cook',0,-4.95,1.34)
  walk(s,'rack')
  walk(s,'bag')
  s=load('early-evidence')
  assert.ok(s.found.has('rack'))
  assert.ok(s.found.has('bag'))
  assert.ok(!s.found.has('tray'))
  const elapsed=s.branch.elapsed
  assert.ok(elapsed>0)
  walk(s,'rice')
  assert.equal(s.act,'feed')
  assert.ok(s.branch.elapsed>elapsed)
  walk(s,'elder')
  assert.equal(s.act,'switch')
  assert.ok(!s.targets().some(t=>!t.optional&&(t.id==='rack'||t.id==='bag')))
})

test('finishing the search leaves the mirror, bell and loose earring available until the lights go out',()=>{
  const s=resume('late-evidence','evidence',0,-4.95,1.34)
  assert.ok(!s.branch.diningNoticed,'The kitchen does not reveal the doubles across the stairs')
  for(const id of ['bag','rack'])walk(s,id)
  assert.equal(s.act,'switch')
  walk(s,'mirror')
  assert.ok(s.branch.diningNoticed)
  assert.equal(s.blackout,0,'The dining dip keeps the camera and movement active')
  assert.ok(load('late-evidence').branch.diningNoticed)
  for(const id of ['shutter','body'])walk(s,id)
  assert.equal(s.act,'switch')
  assert.ok(s.targets().some(t=>t.id==='thread'&&t.verb.includes('giường')))
  for(const id of ['thread','bell','cookReal'])walk(s,id)
  assert.ok(s.canBind)
  walk(s,'light')
  assert.equal(s.act,'wind')
})

test('toggling the lights leaves any optional investigation behind without blocking the ordinary path',()=>{
  const s=resume('skip-investigation','switch',1,-1,-.79)
  for(const id of ['bell','thread','mirror'])assert.ok(s.targets().some(t=>t.id===id&&t.optional))
  walk(s,'light')
  assert.equal(s.act,'wind')
  assert.ok(!s.targets().some(t=>['bell','thread','mirror'].includes(t.id)))
  walk(s,'door')
  advance(s,2)
  assert.equal(s.act,'listen')
})

test('the dining call waits until both figures are staged',()=>{
  const s=resume('mirror-staging','evidence',0,2.12,6.9)
  s.branch.diningReady=false
  Object.assign(s.p,{x:4.42,z:1.08})
  advance(s,2)
  assert.ok(!s.branch.diningNoticed)
  assert.equal(s.voice,undefined)
  s.branch.diningReady=true
  advance(s,.1)
  assert.ok(s.branch.diningNoticed)
  assert.ok(s.branch.diningDim)
  assert.match(s.voice?.speaker??'',/sau lưng/)
})

test('a blue candle blocks other actions and must be blown out within five seconds',()=>{
  const s=resume('flame','window',1,5,-4)
  use(s,'candle')
  assert.match(s.warning,/nến/i)
  assert.deepEqual(s.targets().map(t=>t.id),['candle'])
  advance(s,3)
  use(s,'candle')
  advance(s,2)
  assert.ok(!s.fatal)
  assert.ok(s.targets().some(t=>t.id==='window'))
  use(s,'candle')
  advance(s,5.1)
  assert.match(s.failure,/nến/i)
  assert.ok(load('flame').canRecover)
})
test('drowsiness opens the door to a bed intruder, either water source can break the spell',()=>{
  const s=resume('sleep','window',1,5,-4)
  advance(s,39)
  assert.match(s.warning,/nước/i)
  use(s,'cup')
  assert.ok(s.branch.lids<.05)
  use(s,'nap')
  advance(s,2.2)
  assert.ok(s.branch.intruder>0)
  assert.ok(!s.access.shut)
  use(s,'basin')
  assert.equal(s.branch.intruder,0)
  use(s,'nap')
  advance(s,15)
  assert.match(s.failure,/ngủ/)
})
test('the stolen shoe key leads into a repeating upstairs hall and the reversed pair opens a way out',()=>{
  const s=resume('stairs','dinner',0,2.95,8.23)
  walk(s,'key')
  walk(s,'iron')
  assert.ok(s.access.gate)
  walk(s,'landing')
  assert.ok(s.branch.loop)
  assert.match(s.warning,/Dấu sáp/)
  const first=s.warning.includes('Mặt trời → Trăng')?'moon':'sun'
  const second=first==='moon'?'sun':'moon'
  walk(s,second)
  assert.ok(s.branch.loop)
  walk(s,first);walk(s,second)
  assert.equal(s.p.level,1)
  assert.equal(s.act,'dinner')
  assert.ok(!s.access.gate)
  assert.ok(load('stairs').found.has('landing'))
})
test('forcing meat after refusal marks the player for a night hunt that can be broken by bolting room A',()=>{
  let s=resume('marked','taste',1,-4.39,-5.45)
  use(s,'elder')
  assert.equal(s.branch.attention,0)
  use(s,'force')
  s=load('marked')
  assert.ok(s.branch.attention>=60)
  for(const id of ['rice','elder','bag','rack'])walk(s,id)
  advance(s,1)
  assert.ok(s.branch.hunt)
  walk(s,'bolt')
  assert.equal(s.branch.hunt,undefined)
  assert.ok(s.branch.attention<60)
  assert.equal(s.act,'switch')
  const resumed=load('marked')
  advance(resumed,1)
  assert.ok(!resumed.branch.hunt)
})

test('the kitchen double can be avoided, but approaching the standing elder starts a lethal pursuit',()=>{
  const s=resume('twin','plain',0,-3.31,.11)
  const double=s.targets().find(t=>t.id==='double')
  assert.ok(double)
  Object.assign(s.p,{x:double.x,z:double.z+.44})
  advance(s,.4)
  assert.ok(s.branch.hunt)
  advance(s,5.2)
  assert.ok(s.fatal)
})

test('watching the corridor holds the shade still, turning advances her, backing through the doorway shuts her out',()=>{
  const s=resume('watcher','window',1,.33,-4)
  advance(s,3)
  const far=s.branch.watcher
  assert.ok(far< -10)
  advance(s,2)
  assert.equal(s.branch.watcher,far)
  s.p.yaw=Math.PI
  advance(s,.5)
  assert.ok(s.branch.watcher>far)
  s.p.x=2.82
  advance(s,.3)
  assert.ok(s.access.shut)
  assert.equal(s.branch.watcher,undefined)
})

test('the false bell tests the door and the stop at B lets the first mistake be recovered',()=>{
  const s=resume('lure','switch',1,-1,-.79)
  use(s,'light')
  walk(s,'door')
  advance(s,3.8)
  assert.equal(s.act,'listen')
  assert.match(s.voice?.speaker??'',/ngoài cửa/)
  assert.match(s.warning,/dài.*ngắn/)
  use(s,'door')
  assert.ok(s.doorHeld&&!s.fatal)
  advance(s,8.6)
  assert.ok(s.quiet&&!s.doorHeld)
  use(s,'door')
  assert.equal(s.act,'ascent')
})

test('attention changes the environment, inherits the same clues on reload and resets on rebirth',()=>{
  const s=resume('noise','window',1,5,-4)
  for(let i=0;i<4;i++){
    use(s,'candle')
    use(s,'candle')
    advance(s,.15)
    if(i===0)assert.match(s.branch.sign,/đèn/i)
    if(i===1)assert.match(s.branch.sign,/bước/i)
    if(i===2)assert.match(s.branch.sign,/tìm/i)
  }
  assert.ok(s.branch.hunt)
  advance(s,6)
  assert.ok(s.fatal)
  advance(s,9)
  s.recover(true)
  assert.equal(s.branch.attention,0)
  assert.equal(s.cycle,1)
})

test('a wrong knock survives a reload and can be corrected without having inspected the bell',()=>{
  const name='reply'
  const ready=()=>{
    storage.set('qx-estate-v1:'+name,JSON.stringify({act:'signal',p:{level:2,x:4.9,z:8.51,yaw:0,pitch:0},found:[]}))
    const s=load(name)
    use(s,'letter')
    assert.ok(s.sending)
    for(const id of ['long','short','short'])use(s,id)
    assert.match(s.warning,/lần thử cuối/i)
    return s
  }
  ready()
  const saved=load(name)
  assert.equal(saved.sending,false)
  use(saved,'letter')
  assert.match(saved.warning,/lần thử cuối/i)
  for(const id of ['short','short','long'])use(saved,id)
  advance(saved,4)
  assert.equal(saved.shelter.phase,'verified')
  assert.ok(saved.targets().some(t=>t.id==='lowLamp'))
  assert.ok(!saved.targets().some(t=>t.id==='lowerDiary'))
  assert.ok(!saved.rescued)
  const missed=ready()
  for(const id of ['long','long','long'])use(missed,id)
  advance(missed,13)
  walk(missed,'shelterSeat')
  assert.equal(missed.act,'water')
  assert.ok(!missed.rescued)
})
test('the voice at the threshold wants the last water, a mistake leaves a short window to actually help',()=>{
  for(const help of [true,false]){
    const s=resume('voice','water',2,3.85,7.15)
    use(s,'flask')
    assert.match(s.voice?.speaker??'',/ngoài cửa/)
    walk(s,'spill')
    assert.match(s.warning,/bà/i)
    if(help)walk(s,'rest')
    advance(s,24)
    if(help)assert.equal(s.act,'watch')
    else assert.equal(s.ending,'bad')
  }
})
test('the same wax trail survives a reload, three failed readings of it are fatal',()=>{
  const s=resume('badSeal','dinner',0,2.95,8.23)
  use(s,'key')
  const other=load('badSeal')
  for(const game of [s,other]){
    use(game,'iron')
    walk(game,'landing')
  }
  assert.equal(s.warning,other.warning)
  const wrong=s.warning.includes('Mặt trời → Trăng')?'sun':'moon'
  for(let i=0;i<3;i++)use(s,wrong)
  assert.match(s.failure,/ba vòng/)
  assert.ok(load('badSeal').canRecover)
})
test('once spotted the watcher still catches a player who walks into her at the end of the hall',()=>{
  const s=resume('cross','window',1,0,-4)
  const z=s.branch.watcher
  assert.ok(z< -20)
  s.p.z=z+.4
  advance(s,.2)
  assert.ok(s.fatal)
})
test('neglect while away cuts back to the sickbed and debt follows the player to the next task',()=>{
  for(const [name,act,x,z,total,next] of [
    ['missed-towel','towel',-5.48,.46,150,'cloth'],
    ['missed-rice','cook',-4.95,1.34,180,'beef']
  ]){
    const s=resume(name,act,0,x,z)
    advance(s,total-12)
    use(s,next)
    advance(s,26)
    assert.equal(s.ending,'bad')
    assert.equal(s.p.level,1)
    assert.equal(load(name).ending,'bad')
  }
})
test('voices in the dark come from the correct side of the room',()=>{
  const s=resume('spatial','water',2,3.85,7.15)
  use(s,'flask')
  assert.equal(s.voiceSource?.z,spots.signalBeyond.z)
  const k=resume('spatial-twin','plain',0,-3,.11)
  assert.equal(k.voiceSource?.x,-3.09)
  const m=resume('spatial-mirror','evidence',0,4.43,.64)
  assert.equal(m.voiceSource?.x,m.targets().find(t=>t.id==='cookFalse').x)
})
