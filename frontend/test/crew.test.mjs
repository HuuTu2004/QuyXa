import assert from 'node:assert/strict'
import test from 'node:test'
import {Crew} from '../src/estate/crew.ts'
import {Story} from '../src/estate/story.ts'
import {distance,near} from '../src/estate/walking.ts'
import {elevation,plan,nextCorner,move} from '../src/estate/layout.ts'
import {supper} from '../src/estate/distress.ts'

function rehearsal(act,level,x,z,dt=.05){
  const p={level,x,z,yaw:0,pitch:0}
  globalThis.localStorage={
    getItem(){return JSON.stringify({act,p,found:[]})},
    setItem(){},removeItem(){}
  }
  const s=new Story('group',()=>()=>{},()=>{})
  assert.equal(s.act,act)
  const cast=new Crew(),steps=[]
  const run=(seconds,watch=()=>{})=>{
    for(let i=0;i<Math.round(seconds/dt);i++){
      const before=cast.actors.map(a=>({a,alive:a.alive,x:a.x,z:a.z,y:elevation(a)}))
      s.update(dt)
      const bodies=[]
      cast.update(s,dt,bodies,a=>steps.push(a.index))
      for(const a of cast.actors){
        if(!a.alive)continue
        const old=before[a.index]
        assert.ok(plan(a.level,s.access).contains(a),s.act+' actor '+a.index+' inside a wall at '+[a.x,a.z])
        if(old.alive&&old.a===a){
          assert.ok(distance(a,old)<5.81*dt,'Unexpected warp on '+s.act+' actor '+a.index)
          assert.ok(Math.abs(elevation(a)-old.y)<3.45*dt,'Unexpected floor jump in '+s.act)
        }
      }
      watch(cast,bodies)
    }
  }
  const use=id=>s.use(s.targets().find(t=>t.id===id))
  return {s,cast,run,use,steps}
}

test('the host and Thừa Phong stop for a newcomer and resume through the stairs',()=>{
  const {s,cast,run,steps}=rehearsal('bed',0,.08,13.61)
  run(6)
  const host=cast.actors[6],friend=cast.friend
  assert.ok(host.waiting&&friend.waiting)
  assert.equal(friend.gesture,'wave')
  assert.ok(steps.includes(1))
  const stopped=host.z
  run(1)
  assert.ok(Math.abs(host.z-stopped)<.11)
  Object.assign(s.p,{x:.06,z:8.17})
  run(3)
  assert.ok(host.z<stopped-1)
  Object.assign(s.p,{level:1,x:-3.22,z:-5.76})
  run(10)
  assert.ok(near(host,{level:1,x:-4.57,z:-4.34},.45))
  assert.equal(friend.level,1)
  assert.equal(friend.gesture,'point')
  assert.ok(cast.actors[7].level===0,'Đoàn Đoàn should be waiting by the luggage')
})

test('meal, alarm and room A use separate roles, with no footsteps over the blade',()=>{
  const {s,cast,run,use,steps}=rehearsal('dinner',0,-5.46,.46)
  run(2)
  assert.equal(cast.friend.gesture,'work')
  assert.equal(cast.actors[0].gesture,'work')
  assert.ok(cast.stirring)
  use('tray')
  run(1)
  assert.equal(cast.actors[3].gesture,'bowl')
  assert.ok(!cast.actors[6].alive)
  run(supper.slip-.95)
  assert.equal(cast.actors[3].gesture,'guard')
  run(supper.drop-supper.slip+.2)
  assert.equal(cast.actors[3].gesture,'down')
  Object.assign(s.p,{level:1,x:-2.31,z:-3.82})
  run(8)
  assert.equal(cast.friend.level,1)
  use('cloth')
  run(1)
  use('elder')
  Object.assign(s.p,{level:1,x:5.51,z:-4.07})
  run(7)
  assert.ok(near(cast.friend,{level:1,x:3.8,z:-3.12},.45))
  use('window')
  const before=steps.length
  run(1)
  assert.equal(cast.friend.gesture,'hush')
  assert.ok(s.access.shut)
  use('door')
  run(2)
  assert.equal(cast.friend.gesture,'listen')
  assert.equal(steps.length,before)
  run(8)
  assert.equal(s.act,'shutter')
  assert.ok(!cast.actors[3].alive,'Vũ Ngưng cannot return with the group on day two')
})

test('Nha Mạt runs from the fork and cannot speak or walk among the survivors again',()=>{
  const {s,cast,run,use}=rehearsal('fork',1,-4.28,-5.3)
  run(.95)
  use('fork')
  let fled=false
  run(13,c=>{if(c.actors[5].alive&&c.actors[5].speed>3.4)fled=true})
  assert.ok(fled)
  assert.ok(!cast.actors[5].alive)
  s.act='second'
  run(1)
  assert.deepEqual(cast.actors.filter(a=>a.alive).map(a=>a.index),[0,1,2,4])
})

test('the food trip and rescue use both flights, the same jade and a physical pull',()=>{
  for(const dt of [1/60,.05,.1]){
    const {s,cast,run,use}=rehearsal('rescue',2,4.14,7.82,dt)
    const itinerary=[],record=c=>{
      const a=c.friend
      if(a.level!==itinerary.at(-1))itinerary.push(a.level)
      if(c.returning)assert.equal(a.gesture,'bags')
    }
    run(12,record)
    Object.assign(s.p,{level:1,x:-4.27,z:-5.34})
    use('elder')
    run(24,record)
    assert.deepEqual(itinerary,[2,1,0,1,2])
    assert.ok(cast.delivered&&cast.jade)
    assert.equal(cast.friend.gesture,'jade')
    Object.assign(s.p,{level:2,x:4.57,z:-.51,yaw:Math.PI})
    run(1.5)
    assert.equal(s.act,'grab')
    assert.equal(cast.friend.gesture,'reach')
    run(1.56,c=>{
      assert.ok(c.friend.z-s.p.z>.74,'Rescuer must stay ahead of the camera')
    })
    run(5)
    assert.equal(s.act,'safe')
    assert.ok(s.p.z>4.7&&s.access.refuge)
    assert.equal(cast.jade,false)
    assert.equal(cast.friend.gesture,'down')
    const photo=s.targets().find(t=>t.id==='friend')
    assert.ok(near(cast.friend,photo,.01))
    assert.equal(s.cycle,0)
  }
})

test('the living cook walks from the kitchen to her side of the mirror during the search',()=>{
  for(const seed of [0,2]){
    const {s,cast,run,use}=rehearsal('feed',1,-4.3,-5.55)
    s.branch.seed=seed
    run(1.6)
    use('elder')
    run(.1)
    assert.ok(!s.branch.diningReady)
    run(7)
    const real=s.targets().find(t=>t.id==='cookReal')
    assert.ok(near(cast.actors[0],real,.31))
    Object.assign(s.p,{level:0,x:real.x,z:real.z+.62})
    run(.65)
    assert.ok(s.branch.diningReady)
  }
})

for(const rescued of [false,true])test('survivors reach the coach '+(rescued?'with Ấu Bình':'without Ấu Bình'),()=>{
  const {s,cast,run,use}=rehearsal('offer',2,4.53,4.15)
  if(rescued)s.shelter.rescue='thread'
  run(1)
  use('rest')
  const go=(id,speed,bodies)=>{
    const goal=s.targets().find(v=>v.id===id)
    const q=nextCorner(s.p,goal,s.access)
    const k=Math.min(1,.05*speed/Math.max(.001,distance(s.p,q)))
    move(s.p,(q.x-s.p.x)*k,(q.z-s.p.z)*k,s.access,bodies)
  }
  run(7.3,(_,b)=>{if(s.p.z<8.61)go('pendant',2.21,b)})
  assert.ok(s.feeding)
  use('pendant')
  run(24,(c,b)=>{
    assert.ok(!s.fatal,s.failure)
    assert.equal(c.actors.filter(a=>a.alive).length,rescued?2:1)
    if(s.chasing)go('gate',3.55,b)
  })
  assert.equal(s.act,'transfer')
  const bus={level:0,x:.08,z:23.72}
  assert.ok(near(cast.friend,bus,1.8))
  if(rescued){
    const actor=cast.actors[0]
    assert.ok(near(actor,bus,1.8),'Ấu Bình at '+[actor.level,actor.x,actor.z]+' after '+s.gate.age+' seconds at the gate')
  }
})

test('spoken hints yield to story lines and cannot skip a task or repeat on demand',()=>{
  const {s,run}=rehearsal('welcome',0,0,20.54)
  run(2)
  const voice=s.voice
  s.prompt()
  assert.equal(s.voice,voice)
  run(5)
  s.prompt()
  assert.match(s.voice.words,/bảy người/)
  run(5)
  s.prompt()
  assert.equal(s.voice,undefined)
  assert.equal(s.act,'welcome')
})
test('a door waits for a passing companion, then opens fully',async()=>{
  const {swing,contact}=await import('../src/estate/physics.ts')
  const p={level:0,x:0,z:17},a={level:1,x:.76,z:-.71}
  const hinge={position:{x:0,z:0},rotation:{y:0}},bodies=[]
  swing(p,bodies,hinge,1,1.43,Math.PI/2,1,0,[a])
  assert.ok(hinge.rotation.y>0&&hinge.rotation.y<Math.PI/4)
  assert.ok(contact(a,bodies[0]).d2>=bodies[0].clearance**2)
  a.z=-2.3
  swing(p,bodies,hinge,1,1.43,Math.PI/2,1,0,[a])
  assert.equal(hinge.rotation.y,Math.PI/2)
})

test('resuming near the final night leaves a single amulet hanging at the window',()=>{
  const {cast,run}=rehearsal('offer',2,4.46,4.85)
  run(1)
  assert.equal(cast.jade,false)
})
