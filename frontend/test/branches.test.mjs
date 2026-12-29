import test from 'node:test'
import assert from 'node:assert/strict'
import {Story} from '../src/estate/story.ts'
import {move,nextCorner,elevation,rise} from '../src/estate/layout.ts'

const storage=new Map()
globalThis.localStorage={
  getItem:key=>storage.get(key)??null,
  setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key)
}
function advance(s,seconds){
  for(let i=0;i<Math.round(seconds*20);i++)s.update(.05)
}
const load=(name,exit=()=>{})=>new Story(name,()=>()=>{},exit)
function resume(name,act,level,x,z){
  storage.set('qx-estate-v1:'+name,JSON.stringify({act,p:{level,x,z,yaw:0,pitch:0},found:[]}))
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
  const s=resume('care','water',2,4.73,5)
  advance(s,90)
  assert.match(s.warning,/bà/i)
  use(s,'flask')
  const restored=load('care')
  assert.equal(restored.act,'drink')
  advance(restored,45)
  assert.equal(restored.ending,'bad')
  assert.equal(restored.day,4)
  assert.equal(load('care').day,1)
  assert.ok(load('care').endings.includes('bad'))
  advance(restored,10)
  restored.use()
  assert.equal(restored.act,'welcome')
  assert.equal(restored.cycle,1)
})
test('the two coaches lead to distinct endings and only the amber 07 can return to the hall',()=>{
  for(const bus of ['bus','decoy']){
    let home=false
    const name='night-'+bus
    resume(name,'offer',2,4.69,5.39)
    const s=load(name,()=>{home=true})
    use(s,'rest')
    advance(s,7)
    use(s,'pendant')
    assert.equal(s.chasing,true)
    const [real,other]=['bus','decoy'].map(id=>s.targets().find(t=>t.id===id))
    assert.ok(real.x*other.x<0)
    assert.match(real.verb,/vàng/)
    assert.match(other.verb,/xanh/)
    use(s,bus)
    assert.equal(s.ending,bus==='bus'?'normal':'false')
    advance(s,8)
    s.use()
    assert.equal(home,bus==='bus')
    if(!home)assert.equal(s.day,1)
  }
})

function walk(s,id){
  const target=s.targets().find(t=>t.id===id)
  assert.ok(target,s.act+' has no '+id)
  const {p}=s
  for(let j=0;j<680;j++){
    if(id==='landing'&&s.branch.loop)return
    if(s.act==='grab'&&id==='sill')return
    const d=Math.hypot(target.x-p.x,target.z-p.z)
    if((id!=='bolt'||p.x>2.06)&&p.level===target.level&&d<target.range*.79&&Math.abs(elevation(p)-target.level*rise)<.6){
      use(s,id)
      assert.ok(!s.fatal,s.failure)
      return
    }
    const q=nextCorner(p,target,s.access)
    const scale=Math.min(1,.189/Math.max(.001,Math.hypot(q.x-p.x,q.z-p.z)))
    move(p,(q.x-p.x)*scale,(q.z-p.z)*scale,s.access)
    advance(s,.05)
    assert.ok(!s.fatal,s.failure)
  }
  assert.fail('Unreachable '+id+' from '+JSON.stringify(p))
}
test('a second survivor can be led upstairs with the bell code, earring thread and a promise to the real cook',()=>{
  let broughtHome=false
  let s=load('thread')
  const path=(...ids)=>ids.forEach(id=>walk(s,id))
  path('hostess','elder','tray','cloth','elder','bell','window','door')
  advance(s,10)
  path('shutter','body','thread','fork','beef','elder','rice','elder','mirror')
  const real=s.targets().find(t=>t.id==='cookReal')
  assert.match(s.warning,real.x<4.5?/trái/:/phải/)
  path('cookReal','rack','bag','shutter','body','light','door')
  advance(s,10)
  path('door','book','pendant','bones','elder','sill')
  advance(s,4)
  path('friend','sill','bind')
  s=load('thread',ok=>{broughtHome=ok})
  path('letter','short','short','long')
  advance(s,13)
  assert.ok(s.rescued)
  path('flask','rest','pendant','sill','rest')
  advance(s,7)
  path('pendant','bus')
  assert.equal(s.ending,'hidden')
  advance(s,5)
  s.use()
  assert.ok(broughtHome)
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
  assert.equal(load('flame').cycle,1)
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
  for(const id of ['rice','elder','bag','rack','body','shutter'])walk(s,id)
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

test('the dead passenger and a false bell interrupt the second vigil, only the stop at B makes it safe',()=>{
  const s=resume('lure','switch',1,-1,-.79)
  use(s,'light')
  walk(s,'door')
  advance(s,3.8)
  assert.equal(s.act,'listen')
  assert.match(s.voice?.speaker??'',/ngoài cửa/)
  assert.match(s.warning,/dài.*ngắn/)
  use(s,'door')
  assert.ok(s.fatal)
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
  assert.equal(s.branch.attention,0)
  assert.equal(s.cycle,1)
})

test('one incorrect reply can be corrected, repeating it snaps the thread and keeps the ordinary way out',()=>{
  const name='reply'
  const ready=()=>{
    storage.set('qx-estate-v1:'+name,JSON.stringify({act:'signal',p:{level:2,x:4.9,z:8.51,yaw:0,pitch:0},found:['bell','thread','cookReal','bind']}))
    const s=load(name)
    use(s,'letter')
    assert.ok(s.branch.sending)
    for(const id of ['long','short','short'])use(s,id)
    assert.match(s.warning,/lần cuối/)
    return s
  }
  const saved=ready()
  for(const id of ['short','short','long'])use(saved,id)
  advance(saved,13)
  assert.ok(saved.rescued)
  const missed=ready()
  for(const id of ['long','long','long'])use(missed,id)
  advance(missed,13)
  assert.equal(missed.act,'water')
  assert.ok(!missed.rescued)
})
test('the voice at the threshold wants the last water, a mistake leaves a short window to actually help',()=>{
  for(const help of [true,false]){
    const s=resume('voice','drink',2,4.6,4.98)
    advance(s,4)
    assert.match(s.voice?.speaker??'',/ngoài cửa/)
    use(s,'spill')
    assert.match(s.warning,/bà/i)
    if(help)use(s,'rest')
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
  assert.equal(load('badSeal').act,'welcome')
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
    advance(s,14)
    assert.equal(s.ending,'bad')
    assert.equal(s.p.level,1)
    assert.equal(load(name).cycle,1)
  }
})
test('voices in the dark come from the correct side of the room',()=>{
  const s=resume('spatial','drink',2,4.68,5.12)
  advance(s,4)
  assert.equal(s.voiceSource?.z,s.targets().find(t=>t.id==='spill').z)
  const k=resume('spatial-twin','plain',0,-3,.11)
  assert.equal(k.voiceSource?.x,-3.09)
  const m=resume('spatial-mirror','evidence',0,4.43,.64)
  assert.equal(m.voiceSource?.x,m.targets().find(t=>t.id==='cookFalse').x)
})
