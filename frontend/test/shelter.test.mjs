import assert from 'node:assert/strict'
import test from 'node:test'
import {Crew} from '../src/estate/crew.ts'
import {plan} from '../src/estate/layout.ts'
import {shelterPlaces} from '../src/estate/shelter.ts'
import {Story,spots} from '../src/estate/story.ts'

function retreat(act,progress={}){
  const audio=[]
  const state={act,p:{level:2,x:4.24,z:8.42,yaw:0,pitch:0},found:[],...progress}
  const saved=new Map([['qx-estate-v1:refuge',JSON.stringify(state)]])
  globalThis.localStorage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)}
  const s=new Story('refuge',()=> (type,x,z,y)=>audio.push({type,x,z,y,age:s.age}),()=>{})
  const crew=new Crew()
  function tick(seconds){
    for(let i=0;i<Math.round(seconds/.05);i++){
      s.update(.05)
      crew.update(s,.05,[])
    }
  }
  function press(id){
    tick(.45)
    const target=s.targets().find(t=>t.id===id)
    assert.ok(target,id+' absent in '+s.act+' / '+s.shelter.phase)
    s.use(target)
  }
  return {s,crew,audio,tick,press}
}

test('a mistimed hand at the lit stairs leaves time to see the real cook cross',()=>{
  const {s,crew,audio,tick,press}=retreat('signal')
  tick(5)
  press('letter')
  press('short');press('short');press('long')
  tick(3.5)
  const falseBell=audio.find(a=>a.type==='falseBell')
  const reply=audio.find(a=>a.type==='bell')
  assert.equal(falseBell.z,spots.signalBeyond.z)
  assert.equal(reply.z,spots.floorBelow.z)
  assert.ok(reply.y<falseBell.y)
  assert.ok(s.shelter.replyGlow(s.age)>0)
  assert.ok(!s.targets().some(t=>t.id==='lowerDiary'))

  Object.assign(s.p,{x:4.68,z:3.42})
  assert.ok(plan(2,s.access).contains(s.p))
  press('lowLamp')
  tick(1.7)
  assert.match(s.targets().find(t=>t.id==='takeBinh').verb,/tiếng gọi/)
  press('takeBinh')
  assert.equal(s.shelter.rescue,undefined)
  assert.ok(!s.targets().some(t=>t.id==='takeBinh'))
  tick(6)
  assert.equal(s.shelter.phase,'threshold')
  assert.ok(crew.actors[0].z<2.11)
  assert.match(s.targets().find(t=>t.id==='takeBinh').verb,/Ấu Bình/)
  press('takeBinh')
  tick(1.3)
  assert.ok(crew.actors[0].z>shelterPlaces.threshold.z)
  assert.equal(s.shelter.rescue,'stairs')
  assert.ok(s.access.refuge)
  tick(5)
  assert.equal(s.act,'signal')
  press('shelterSeat')
  assert.equal(s.act,'water')
})

test('refusing the signal closes the rescue but leaves the end of watch to the player',()=>{
  const {s,audio,tick,press}=retreat('signal')
  tick(6)
  press('closeRefuge')
  assert.equal(s.shelter.phase,'departing')
  tick(19)
  assert.ok(audio.some(a=>a.type==='bang'&&a.z===spots.foyerBelow.z))
  assert.equal(s.shelter.phase,'quiet')
  assert.equal(s.act,'signal')
  assert.equal(s.shelter.rescue,undefined)
  press('shelterSeat')
  assert.equal(s.act,'water')
})

test('stepping away before the rope goes slack lets go of the thread',()=>{
  const {s,tick,press}=retreat('signal',{found:['thread'],shelter:{signal:'verified',mistakes:0}})
  press('bind')
  press('lowerDiary')
  tick(1.5)
  press('holdThread')
  tick(.3)
  s.p.z=6.44
  tick(.1)
  assert.equal(s.shelter.phase,'taut')
  s.p.z=8.42
  press('holdThread')
  tick(1.8)
  assert.equal(s.shelter.phase,'approaching')
})

test('the bedside and water jug have distinct reach and spilled water does not extend a shorter deadline',()=>{
  const flask=Math.hypot(spots.flask.x-spots.rest.x,spots.flask.z-spots.rest.z)
  const {s,audio,tick,press}=retreat('water',{care:{elapsed:108,seed:3,attention:0}})
  Object.assign(s.p,{x:3.85,z:6.84})
  press('flask')
  assert.equal(s.act,'water')
  s.p.z=6.85
  press('flask')
  const rest=s.targets().find(t=>t.id==='rest')
  assert.ok(rest.range+spots.flask.range<flask)
  assert.equal(audio.at(-1).z,spots.signalBeyond.z)
  tick(1.2)
  assert.ok(audio.some(a=>a.type==='bell'&&a.z===spots.rest.z&&a.age<=1.08))
  const before=s.branch.elapsed
  press('spill')
  assert.ok(s.branch.elapsed>=before)
  assert.match(s.targets().find(t=>t.id==='rest').verb,/ngụm cuối/)
  assert.ok(!s.targets().some(t=>t.id==='spill'))
  press('rest')
  assert.equal(s.act,'watch')
})

test('one companion can swap jobs and two can keep separate assignments through the next dawn',()=>{
  for(const rescue of [undefined,'stairs']){
    const {s,press}=retreat('watch',{shelter:{signal:'quiet',mistakes:0,rescue}})
    press('wedge')
    assert.equal(s.shelter.carrier('wedge'),'phong')
    press('lamp')
    assert.equal(s.shelter.carrier('lamp'),rescue?'binh':'phong')
    assert.equal(s.shelter.wedge,!!rescue)
    press('shelterSeat')
    assert.equal(s.act,'arrival')
    assert.ok(s.shelter.lamp)
  }
})
