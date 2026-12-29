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
    if(p.level===target.level&&d<target.range*.79&&Math.abs(elevation(p)-target.level*rise)<.6){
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
  path('letter')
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
  const first=s.warning.includes('Trăng trước')?'moon':'sun'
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
