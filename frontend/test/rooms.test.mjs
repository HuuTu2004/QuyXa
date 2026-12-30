import test from 'node:test'
import assert from 'node:assert/strict'
import {Story} from '../src/estate/story.ts'
import {rooms} from '../src/estate/layout.ts'

const disk=new Map()
globalThis.localStorage={
  getItem:key=>disk.get(key)??null,
  setItem:(key,value)=>disk.set(key,value),
  removeItem:key=>disk.delete(key)
}
function wait(s,seconds){
  for(let i=0;i<Math.round(seconds*20);i++)s.update(.05)
}
function game(act,x,z,yaw=-Math.PI/2,level=1,found=[]){
  disk.set('qx-estate-v1:rooms',JSON.stringify({act,p:{x,z,level,yaw,pitch:0},found}))
  const s=new Story('rooms',()=>()=>{},()=>{})
  assert.equal(s.act,act)
  wait(s,1.3)
  return s
}
function choose(s,id){
  assert.ok(s.rooms.actions.some(a=>a.id===id),id+' missing at '+JSON.stringify(s.p))
  s.rooms.perform(id)
  wait(s,.8)
}
test('an unlocked bedroom door can be operated from both sides and stays put after walking away',()=>{
  const s=game('dinner',.61,rooms[2])
  assert.equal(s.rooms.open(2),false)
  choose(s,'toggleDoor')
  assert.ok(s.rooms.open(2))
  s.p.z=-4
  wait(s,3)
  assert.ok(s.rooms.open(2))
  Object.assign(s.p,{x:3.31,z:rooms[2],yaw:Math.PI/2})
  choose(s,'toggleDoor')
  assert.equal(s.rooms.open(2),false)
  assert.equal(s.act,'dinner')
  s.save()
  const reload=new Story('rooms',()=>()=>{},()=>{})
  assert.equal(reload.rooms.open(2),false)
  assert.equal(reload.act,'dinner')
})

test('peeking under a closed door can be cancelled, returns to the same stance and never unlocks G',()=>{
  const s=game('shutter',.71,rooms[6])
  assert.equal(s.rooms.actions.some(a=>a.id==='toggleDoor'),false)
  s.rooms.crouch()
  assert.ok(s.rooms.crouched)
  choose(s,'peek')
  assert.equal(s.rooms.view?.kind,'gap')
  assert.equal(s.rooms.open(6),false)
  assert.equal(s.access.lastRoom,false)
  choose(s,'leave')
  assert.ok(s.rooms.crouched)
  assert.equal(s.rooms.view,undefined)
  assert.equal(s.act,'shutter')
})
test('the first vigil starts at the window, can be watched from anywhere in A, and gives one safe door attempt',()=>{
  const vigil=()=>{
    const s=game('window',2.91,-4,Math.PI/2)
    s.use(s.targets().find(t=>t.id==='window'))
    wait(s,1)
    assert.ok(s.listening&&!s.rooms.view)
    return s
  }
  const standing=vigil()
  wait(standing,8.6)
  assert.equal(standing.day,2)
  assert.ok(!standing.fatal&&!standing.rooms.view)
  const watching=vigil()
  wait(watching,3.4)
  assert.ok(watching.bladeZ< -4)
  choose(watching,'peek')
  assert.ok(watching.age>5&&watching.rooms.view)
  choose(watching,'leave')
  assert.ok(watching.listening&&!watching.rooms.view)
  wait(watching,5)
  assert.equal(watching.day,2)
  const retreat=vigil()
  choose(retreat,'toggleDoor')
  assert.ok(retreat.doorHeld&&!retreat.fatal&&!retreat.rooms.open(0))
  wait(retreat,8)
  assert.equal(retreat.day,2)
  const rush=vigil()
  choose(rush,'toggleDoor')
  assert.ok(!rush.fatal)
  choose(rush,'toggleDoor')
  assert.ok(rush.fatal)
})

test('lying down, looking around and getting up are safe. Closing your eyes wakes something in that very bed',()=>{
  const s=game('window',5.32,rooms[2]-.04,Math.PI)
  const entry={...s.p}
  choose(s,'lie')
  assert.equal(s.rooms.view.kind,'bed')
  assert.equal(s.targets().length,0)
  wait(s,2)
  assert.equal(s.branch.intruder,0)
  choose(s,'leave')
  assert.deepEqual(s.p,entry)
  choose(s,'lie')
  choose(s,'sleep')
  assert.ok(s.branch.intruder)
  assert.equal(s.rooms.view,undefined)
  assert.ok(Math.abs(s.p.z-rooms[2])<.2)
  wait(s,1.8)
  const cup=s.targets().find(t=>t.id==='cup')
  assert.ok(Math.abs(cup.z-rooms[2])<2)
  s.use(cup)
  assert.equal(s.branch.intruder,0)
})
test('crouching favors hiding, and time keeps passing while the player is under the bed',()=>{
  const s=game('care',5.32,-4,Math.PI)
  s.rooms.crouch()
  assert.equal(s.rooms.actions[0].id,'hide')
  choose(s,'hide')
  assert.equal(s.rooms.view.kind,'under')
  assert.equal(s.targets().length,0)
  s.rooms.crouch()
  assert.ok(!s.rooms.view&&s.rooms.crouched)
  wait(s,1)
  choose(s,'hide')
  wait(s,151)
  assert.equal(s.ending,'bad')
  assert.equal(s.rooms.view,undefined)
})

test('a door closed from inside at night draws a visitor. The exact wait varies between lives',()=>{
  function knock(seed){
    const s=game('window',3.38,-4,Math.PI/2)
    s.branch.seed=seed
    choose(s,'toggleDoor')
    wait(s,1.7)
    assert.equal(s.rooms.visitorZ,-4)
    return s
  }
  const day=game('care',3.38,-4,Math.PI/2)
  choose(day,'toggleDoor')
  wait(day,2)
  choose(day,'toggleDoor')
  assert.ok(!day.fatal&&day.rooms.open(0))
  const early=knock(14)
  choose(early,'toggleDoor')
  assert.ok(early.fatal)
  const lengths=new Set()
  for(let i=0;i<8;i++){
    const s=knock(i)
    choose(s,'peek')
    for(let n=0;n<200&&s.rooms.visitorZ!==undefined;n++)wait(s,.05)
    lengths.add(Math.round(s.time))
    assert.equal(s.rooms.visitorZ,undefined)
    choose(s,'leave')
    choose(s,'toggleDoor')
    assert.ok(!s.fatal&&s.rooms.open(0))
  }
  assert.ok(lengths.size>1)
})
test('a pursuing shade searches the room. Leaving under its feet is fatal, staying until it retreats ends this hunt',()=>{
  function search(){
    const s=game('switch',5.32,-4,Math.PI,1,['force'])
    assert.ok(s.branch.hunt)
    choose(s,'hide')
    wait(s,2.55)
    assert.ok(s.branch.hunt.position.x>4)
    return s
  }
  const early=search()
  choose(early,'leave')
  assert.ok(early.fatal)
  const patient=search()
  wait(patient,12)
  assert.equal(patient.branch.hunt,undefined)
  assert.equal(patient.rooms.view.kind,'under')
  choose(patient,'leave')
  wait(patient,5)
  assert.ok(!patient.fatal&&!patient.branch.hunt&&!patient.rooms.view)
  const restored=new Story('rooms',()=>()=>{},()=>{})
  wait(restored,1)
  assert.ok(!restored.branch.hunt&&!restored.rooms.view)
})
test('a near knock can be empty, a glance can save you, and lingering for a grasp can be fatal',()=>{
  function peek(seed){
    const s=game('window',3.32,-4,Math.PI/2)
    s.branch.seed=seed
    choose(s,'toggleDoor')
    wait(s,1.5)
    choose(s,'peek')
    return s
  }
  const empty=peek(16)
  assert.ok(empty.cue.includes('gõ'))
  assert.equal(empty.rooms.visitorZ,undefined)
  choose(empty,'leave')
  choose(empty,'toggleDoor')
  assert.ok(empty.rooms.open(0)&&!empty.fatal)
  const quick=peek(25)
  wait(quick,1.4)
  assert.ok(quick.rooms.reach>0)
  choose(quick,'leave')
  wait(quick,6)
  assert.ok(!quick.fatal)
  assert.equal(quick.rooms.reach,0)
  const slow=peek(25)
  wait(slow,3.5)
  assert.ok(slow.fatal)
})

test('a bed in an open room may be searched even before a chase',()=>{
  const s=game('window',5.32,-4,Math.PI)
  s.branch.seed=9
  choose(s,'hide')
  wait(s,3.1)
  assert.ok(s.branch.hunt?.position)
  wait(s,10)
  assert.equal(s.branch.hunt,undefined)
  assert.ok(!s.fatal&&s.rooms.view.kind==='under')
  choose(s,'leave')
  choose(s,'hide')
  wait(s,4)
  assert.ok(!s.branch.hunt)
})

test('standing in the swing arc cannot close a door on the player or summon a visitor',()=>{
  const s=game('window',2.72,-4,Math.PI/2)
  choose(s,'toggleDoor')
  assert.ok(s.rooms.open(0)&&s.cue)
  wait(s,2)
  assert.equal(s.rooms.visitorDoor,undefined)
  s.p.x=3.46
  choose(s,'toggleDoor')
  assert.equal(s.rooms.open(0),false)
})

test('the second vigil clears the door arc, allows a glance and still respects the knife at B',()=>{
  const vigil=()=>{
    const s=game('switch',.92,-3.47,-Math.PI/2)
    s.use(s.targets().find(t=>t.id==='light'))
    wait(s,.81)
    s.use(s.targets().find(t=>t.id==='door'))
    wait(s,1.31)
    assert.equal(s.act,'listen')
    assert.ok(Math.hypot(s.p.x-1.66,s.p.z+3.276)>1.77)
    choose(s,'peek')
    choose(s,'leave')
    return s
  }
  const early=vigil()
  choose(early,'toggleDoor')
  assert.ok(!early.fatal&&early.doorHeld&&!early.rooms.open(0))
  choose(early,'toggleDoor')
  assert.ok(early.fatal)
  const ready=vigil()
  choose(ready,'toggleDoor')
  assert.ok(!ready.fatal&&ready.doorHeld)
  wait(ready,7)
  assert.ok(ready.quiet&&!ready.doorHeld)
  choose(ready,'toggleDoor')
  assert.equal(ready.act,'ascent')
  assert.ok(!ready.fatal&&ready.rooms.open(0))
})

test('the knife crossing time at B is stable for the same run seed and varies between seeds',()=>{
  function whenQuiet(seed){
    const s=game('switch',.92,-3.47,-Math.PI/2)
    s.branch.seed=seed
    s.use(s.targets().find(t=>t.id==='light'))
    wait(s,.81)
    s.use(s.targets().find(t=>t.id==='door'))
    wait(s,1.31)
    assert.equal(s.act,'listen')
    for(let i=0;i<200&&!s.quiet;i++)wait(s,.05)
    assert.ok(s.quiet&&s.age>=6.3&&s.age<8.36)
    return s.age
  }
  const first=whenQuiet(5)
  assert.equal(whenQuiet(5),first)
  assert.ok(whenQuiet(248)>first+1)
})

test('the main entrance can be reopened from outside and the sickroom can be checked from the corridor',()=>{
  const s=game('care',0,8.1,Math.PI,0)
  choose(s,'toggleDoor')
  assert.ok(s.access.front)
  Object.assign(s.p,{z:11.28,yaw:0})
  choose(s,'toggleDoor')
  assert.ok(!s.access.front)
  choose(s,'toggleDoor')
  assert.ok(s.access.front)
  Object.assign(s.p,{level:1,x:-.42,z:-4,yaw:Math.PI/2})
  choose(s,'toggleDoor')
  choose(s,'peek')
  assert.ok(s.rooms.view.x<0&&s.rooms.view.yaw>0)
})

test('a blocked hinge postpones the knock and will not let the player look through a moving door',()=>{
  const s=game('window',3.38,-4,Math.PI/2)
  s.branch.seed=3
  s.rooms.ajar.add(0)
  choose(s,'toggleDoor')
  wait(s,3)
  choose(s,'peek')
  assert.ok(!s.rooms.view&&s.rooms.visitorZ===undefined)
  s.rooms.ajar.delete(0)
  wait(s,2)
  assert.equal(s.rooms.visitorZ,-4)
})

test('daytime rest is harmless, but staying in bed too long on the night watch causes a real lapse',()=>{
  const day=game('dinner',5.22,-4,Math.PI)
  choose(day,'lie')
  choose(day,'sleep')
  wait(day,53)
  assert.equal(day.branch.intruder,0)
  assert.equal(day.rooms.view.kind,'bed')
  const night=game('window',5.22,-4,Math.PI)
  choose(night,'lie')
  wait(night,51)
  assert.ok(night.branch.intruder>0)
  assert.equal(night.rooms.view,undefined)
})
