import test from 'node:test'
import assert from 'node:assert/strict'
import cases from '../../backend/hub/testdata/collisions.json' with {type:'json'}
import {createFloorPlan} from '../src/core/collision.ts'
import {roomPlan, streetPlan, cabinPlan, villaPlan} from '../src/intro/layout.ts'
import {advance, createWalker, hall, manorPlan, motion} from '../src/lobby/movement.ts'

const point = ([x,z]) => ({x,z})
const distance = (p,q) => Math.hypot(p.x-q.x,p.z-q.z)

test('prediction matches the shared Go collision cases', () => {
  for (const {name, from, cmd, to} of cases) {
    const p = point(from)
    assert.ok(manorPlan.contains(p), name)
    advance(p,...cmd)
    assert.ok(manorPlan.contains(p), name)
    assert.ok(distance(p,point(to)) < 1e-8, name)
  }
})

test('sweeps through thin walls, wall slides, and tangents', () => {
  const plan = createFloorPlan([-10,10,-10,10],{wall:{x:0,z:0,width:.02,depth:3}})
  const p = {x:-4,z:0}
  plan.move(p,8,1)
  assert.deepEqual(p,{x:-.29,z:1})
  plan.move(p,0,3)
  assert.deepEqual(p,{x:-.29,z:4})
  plan.move(p,4.29,0)
  assert.deepEqual(p,{x:4,z:4})
  plan.move(p,-8,-8)
  assert.deepEqual(p,{x:.29,z:-4})
})

test('real opening props and narrow aisle stop a sprint from either side', () => {
  for (const [plan,from,delta,to] of [
    [roomPlan,[0,2],[0,-2],[0,.825]],
    [roomPlan,[0,2],[2,0],[.7,2]],
    [roomPlan,[-1,2.6],[0,1],[-1,2.8]],
    [roomPlan,[0,1.4],[-2,0],[-1.26,1.4]],
    [streetPlan,[-3,6.04],[-3,0],[-4.183,6.04]],
    [streetPlan,[-2.5,2.43],[-3,0],[-3.23,2.43]],
    [streetPlan,[-4.44,3.8],[0,-3],[-4.44,3.015]],
    [cabinPlan,[0,2.17],[.44,0],[.178,2.17]],
    [cabinPlan,[0,4.85],[-.44,0],[-.178,4.85]],
    [cabinPlan,[0,-.5],[0,-1],[0,-.757]],
    [villaPlan,[3.5,9],[0,-5],[3.5,8.01]],
    [villaPlan,[0,6],[-4,0],[-1.82,6]],
    [villaPlan,[4.02,12],[0,-3],[4.02,11.355]]
  ]) {
    const p = point(from)
    assert.ok(plan.contains(p))
    plan.move(p,...delta)
    assert.deepEqual(p,point(to))
  }
})

function follow(plan, from, target) {
  const p = point(from), goal = point(target)
  assert.ok(plan.contains(p) && plan.contains(goal))
  for (let i=0; i<420; i++) {
    if (distance(p,goal) < .08) return
    const q = plan.waypoint(p,goal)
    if (plan===manorPlan) {
      const cmd = motion(Math.atan2(p.x-q.x,p.z-q.z),Math.min(.89,distance(p,q)/.156),0,false)
      advance(p,cmd.dx,cmd.dz)
    } else {
      const k = Math.min(1,.34/Math.max(.001,distance(p,q)))
      plan.move(p,(q.x-p.x)*k,(q.z-p.z)*k)
    }
    assert.ok(plan.contains(p))
  }
  assert.fail('Stuck walking from '+from+' to '+target+' at '+JSON.stringify(p))
}

test('automated approach, both sides of the gate, and return to dialogue', () => {
  follow(roomPlan,[.53,2.872],[0,1.086])
  follow(roomPlan,[-1.76,2.47],[0,3.154])
  follow(streetPlan,[-5.7,6.8],[0,1.394])
  follow(streetPlan,[-4.3,3.14],[0,1.394])
  follow(cabinPlan,[0,4.71],[0,-.59])
  for (const x of [-4.7,4.7]) follow(villaPlan,[x,12],[0,2.74])
  for (const start of [...hall.spawns,[-2.94,29.43],[4.9,26],[-1.2,25.9],[4.7,17.3],[-4.86,19.88],[5.37,9.3]]) {
    follow(manorPlan,start,[0,4.18])
    follow(manorPlan,start,[-2.94,30.52])
  }
})

test('partial frames and replay of unacknowledged input stay on the correct face', () => {
  const walker = createWalker()
  walker.reconcile(3.12,26.42,0,true)
  let seq=0
  for (let i=0;i<10;i++){
    walker.update(.021,{dx:0,dz:-127,yaw:0},()=>++seq)
    assert.ok(walker.pose.z>=26.331)
  }
  walker.reconcile(3.12,26.331,1,false)
  walker.update(.01,{dx:0,dz:0,yaw:0},()=>null)
  assert.equal(walker.pose.z,26.331)
})
