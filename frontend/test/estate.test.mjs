import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {voiceLines} from '../scripts/voice-lines.mjs'
import {bites,deathFrame,impact,rebirth} from '../src/core/death.ts'
import {Story} from '../src/estate/story.ts'
import {elevation,move,nextCorner,plan,rise} from '../src/estate/layout.ts'
import {supper} from '../src/estate/distress.ts'

const storage=new Map()
globalThis.localStorage={
  getItem(key){return storage.get(key)??null},
  setItem(key,value){storage.set(key,value)},
  removeItem(key){storage.delete(key)}
}
const make=(name='test',exit=()=>{})=>new Story(name,()=>()=>{},exit)
function step(s,t){
  for(let i=0;i<Math.round(t/.05);i++)s.update(.05)
}

function walk(s,id){
  const dest=s.targets().find(v=>v.id===id)
  assert.ok(dest,'No target '+id+' in '+s.act)
  const p=s.p,act=s.act
  for(let i=0;i<550;i++){
    const d=Math.hypot(p.x-dest.x,p.z-dest.z)
    if(p.level===dest.level&&d<dest.range*.8&&Math.abs(elevation(p)-dest.level*rise)<.56){
      const otherSide=p.level===1&&dest.z< -2&&(
        (p.x>1.65)!==(dest.x>1.65&&id!=='door')&&id!=='door'||
        (p.x< -1.65)!==(dest.x< -1.65))
      if(!otherSide)break
    }
    const q=nextCorner(p,dest,s.access)
    const distance=Math.hypot(p.x-q.x,p.z-q.z)
    const k=Math.min(1,(s.carrying?.0975:.208)/Math.max(.001,distance))
    const y=elevation(p)
    move(p,(q.x-p.x)*k,(q.z-p.z)*k,s.access)
    assert.ok(Math.abs(elevation(p)-y)<.14,'Floor jump at '+JSON.stringify(p))
    assert.ok(plan(p.level,s.access).contains(p),'Invalid position '+JSON.stringify(p))
    s.update(.05)
    assert.ok(!s.fatal,s.failure+' '+JSON.stringify(p))
    if(s.act!==act&&s.act!=='study')return
    if(i===549)assert.fail('Stuck walking to '+id+' '+JSON.stringify({p,q,act}))
  }
  step(s,.7)
  if(act===s.act||s.act==='study')s.use(dest)
}

test('all five days can be traversed through the actual doors and flights with both clue orders',()=>{
  for(const reverse of [false,true]){
    let home=false
    const s=make('guest',()=>{home=true})
    step(s,1.1)
    const sequence=(...ids)=>ids.forEach(id=>walk(s,id))
    sequence('hostess','elder','tray','cloth','elder','window','door')
    step(s,10)
    assert.equal(s.day,2)
    sequence('shutter','body','fork','beef','elder','rice','elder')
    if(reverse)sequence('bag','rack','body','shutter')
    else sequence('rack','bag','shutter','body')
    const reload=make('guest')
    assert.equal(reload.act,'switch')
    sequence('light','door')
    step(s,1)
    assert.equal(s.act,'listen')
    step(s,9)
    sequence('door')
    if(reverse)sequence('bones','book','pendant')
    else sequence('pendant','book','bones')
    sequence('elder','sill')
    step(s,4)
    assert.equal(s.act,'safe')
    assert.equal(s.cycle,0,'The rescue is not a player death')
    sequence('friend')
    assert.equal(s.day,3)
    sequence('sill','letter')
    step(s,13)
    assert.equal(s.day,4)
    sequence('flask','rest','pendant')
    assert.equal(s.day,5)
    sequence('sill','rest')
    step(s,7)
    sequence('pendant','bus')
    step(s,7)
    s.use()
    step(s,5)
    sequence('bus')
    assert.ok(s.escaped)
    step(s,15)
    s.use()
    assert.ok(home)
    assert.equal(make('guest').day,1)
  }
})

test('the spilled meal survives a detour and both ways of helping Vũ Ngưng',()=>{
  for(const helpFirst of [true,false]){
    const name='supper-'+helpFirst,key='qx-estate-v1:'+name,heard=[]
    storage.set(key,JSON.stringify({act:'towel',p:{level:0,x:-5.46,z:.46,yaw:0,pitch:0},found:['tray']}))
    const s=new Story(name,()=> (sound,x,z,y)=>heard.push({sound,x,z,y}),()=>{})
    step(s,1.7)
    assert.equal(s.distressAlarm,false)
    assert.equal(s.canTakeTowel,false)
    assert.ok(!s.targets().some(t=>t.id==='vuNgung'))
    step(s,supper.drop+.12-s.age)
    assert.equal(s.distressAlarm,true)
    assert.equal(s.canTakeTowel,false)
    assert.deepEqual(heard.filter(h=>h.sound==='crockery'||h.sound==='cry').map(h=>[h.sound,h.x,h.z]),
      [['crockery',supper.bowl.x,supper.bowl.z]])
    assert.match(s.cue,/bát vỡ.*tầng hai/)
    step(s,supper.cry+.12-s.age)
    assert.equal(s.canTakeTowel,true)
    assert.equal(s.voice,undefined)
    assert.deepEqual(heard.slice(-1).map(h=>[h.sound,h.x,h.z]),[['cry',supper.vuNgung.x,supper.vuNgung.z]])
    assert.ok(heard.every(h=>h.y>rise))

    step(s,32)
    walk(s,'droppedBowl')
    assert.ok(s.found.has('droppedBowl'))
    assert.match(s.cue,/hai miếng thịt/)
    const restored=make(name)
    assert.ok(restored.canTakeTowel&&restored.found.has('droppedBowl'))
    step(restored,5)
    assert.equal(restored.cue,'','A saved discovery must not restart the scream')

    if(helpFirst){
      walk(s,'vuNgung')
      assert.equal(s.act,'towel')
      assert.ok(s.found.has('vuNgung'))
    }
    walk(s,'cloth')
    assert.equal(s.act,'care')
    assert.ok(s.found.has('cloth')&&s.branch.elapsed>35)
    assert.equal(s.voice,undefined,'The account follows the help at the bedside')
    if(!helpFirst)walk(s,'vuNgung')
    walk(s,'bedWindow')
    assert.ok(s.found.has('bedWindow'))
    walk(s,'elder')
    assert.equal(s.act,'window')
    assert.equal(s.branch.elapsed,0)
    assert.equal(s.voice?.speaker,'Vương Vũ Ngưng')
    assert.match(s.voice?.words,/tôi nghe như… “thịt nhạt”/)
    assert.equal(s.voiceSource?.x,supper.vuNgung.x)
  }
  storage.set('qx-estate-v1:old-care',JSON.stringify({act:'care',p:{level:1,x:-4.28,z:-5.3,yaw:0,pitch:0},found:[]}))
  const legacy=make('old-care')
  assert.equal(legacy.act,'care')
  assert.ok(legacy.distressAlarm)
  walk(legacy,'elder')
  assert.equal(legacy.act,'window')
})

test('fatal encounters automatically begin a fresh life, including after a reload',()=>{
  for(const cause of ['light','early','wrong-way','locked','wind','jade','caught','timeout']){
    const act=['jade','caught','timeout'].includes(cause)?'offer':'switch'
    const p=act==='offer'?{level:2,x:4.61,z:5}:{level:1,x:0,z:-.79}
    const effects=[]
    storage.set('qx-estate-v1:retry',JSON.stringify({act,p:{...p,yaw:0,pitch:0},found:['rack','bag'],cycle:2}))
    const s=new Story('retry',()=>n=>effects.push(n),()=>assert.fail('Unexpected return to the lobby'))
    function use(id){
      step(s,.78)
      s.use(s.targets().find(t=>t.id===id))
    }
    if(act==='switch'){
      use('light')
      if(cause==='light')use('light')
      if(cause==='locked')use('iron')
      if(cause==='early'||cause==='wrong-way'){
        Object.assign(s.p,{x:.93,z:-3.43})
        use('door')
        for(let j=0;j<24;j++){
          s.update(.05)
          assert.ok(plan(s.p.level,s.access).contains(s.p))
        }
        assert.equal(s.act,'listen')
        if(cause==='wrong-way')step(s,9)
        use('door')
        if(cause==='wrong-way'){
          Object.assign(s.p,{x:0,z:-7.4})
          step(s,.1)
        }
      }
      if(cause==='wind')step(s,14.15)
    }else{
      use('rest')
      if(cause!=='jade')step(s,7)
      use('pendant')
      if(cause==='caught')step(s,6.85)
      if(cause==='timeout'){
        // Keep moving, missing the bus without touching the pursuer.
        for(let i=0;i<685&&!s.fatal;i++){
          s.p.x+=.114
          s.update(.05)
        }
        assert.match(s.failure,/xe/)
      }
    }
    assert.ok(s.fatal,cause)
    assert.equal(make('retry').act,'welcome')
    assert.equal(make('retry').cycle,3)
    step(s,2.42)
    s.use()
    assert.ok(s.fatal&&s.trapped,'E must not skip a death')
    assert.ok(s.death.floor>.95)
    step(s,5.29)
    assert.equal(s.death.fade,1)
    assert.deepEqual(effects.filter(n=>['snare','fall','bite','tear'].includes(n)),
      ['snare','fall','bite','tear','bite','tear','bite','tear'])
    step(s,1)
    assert.ok(!s.fatal&&!s.trapped)
    assert.equal(s.act,'welcome');assert.equal(s.day,1)
    assert.equal(s.found.size,0);assert.equal(s.cycle,3)
    assert.deepEqual(s.p,{x:0,z:20.54,level:0,yaw:0,pitch:.09})
    assert.match(s.voice.words,/Sao mình lại ở đây.*Mình đã chết rồi mà/)
    assert.ok(effects.includes('inhale'))
    step(s,1.5)
    walk(s,'hostess')
    assert.equal(s.act,'bed')
    assert.equal(make('retry').act,'bed')
  }
})
test('fall, jaws, eyelids and final blackout use one timeline',()=>{
  assert.equal(deathFrame(0).floor,0)
  assert.equal(deathFrame(impact).floor,1)
  for(const t of bites){
    assert.ok(deathFrame(t-.15).jaw>deathFrame(t+.12).jaw)
    assert.equal(deathFrame(t).bite,1)
    assert.ok(deathFrame(t+.24).tear>.95)
  }
  assert.equal(deathFrame(rebirth-.34).lids,1)
  assert.equal(deathFrame(rebirth-.34).fade,1)
})
test('every spoken line has its own non-overlapping ZeroTTS interval',()=>{
  for(const [track,script] of Object.entries(voiceLines())){
    const cues=JSON.parse(readFileSync(new URL('../src/audio/'+track+'-vi.json',import.meta.url)))
    assert.deepEqual(Object.keys(cues).sort(),Object.keys(script).sort())
    let stop=0
    for(const [words,[start,length]] of Object.entries(cues)){
      assert.ok(start>stop&&length>.25&&length<12,words)
      stop=start+length
    }
    assert.ok(readFileSync(new URL('../src/audio/'+track+'-vi.mp3',import.meta.url)).length>stop*3000)
  }
})

const open={front:true,gate:true,shut:false,refuge:false,lastRoom:true}
test('swept walls stop a sprint through furniture, railings, shutters and the fence',()=>{
  for(const [name,level,x,z,dx,dz] of [
    ['island',0,-4.77,4.45,0,-5],['kitchen',0,-5,1,-3,0],
    ['dining',0,4.36,.02,0,5],['sofa',0,5.78,6.25,3,0],
    ['shoe rack',0,2.9,7.61,0,3],['fish pond',0,-1.09,14.5,-6,0],
    ['flowers',0,.6,15.42,6,0],['fence',0,2.4,20.04,0,4],
    ['lamp',0,0,17.37,4,0],['rail',0,0,3.2,6,0],
    ['gate rail',1,-3,3.35,5,0],['bed',1,-5.69,-4.34,0,-4],
    ['table',1,-4,-5.243,0,-3],['shutter',1,0,-27.31,0,-3],
    ['study wall',2,4.71,-6,-4,0],['desk',2,6.32,6.71,0,4],
    ['supplies',2,4.29,6.46,-4,0],['mattress',2,4.33,4.11,-4,0]
  ]){
    const p={x,z,level},f=plan(level,open)
    assert.ok(f.contains(p),name+' origin')
    move(p,dx,dz,open)
    assert.ok(f.contains(p),name+' final')
    assert.ok(Math.hypot(x-p.x,z-p.z)<Math.hypot(dx,dz)*.77,name)
  }
  const closed={...open,gate:false,front:false,refuge:true,shut:true}
  for(const [p,dx,dz] of [[{level:1,x:-3,z:-1},0,5],[{level:0,x:0,z:8},0,5],
    [{level:1,x:2.68,z:-4},-4,0],[{level:2,x:4.72,z:4},0,-3]]){
    const old={...p}
    move(p,dx,dz,closed)
    assert.ok(Math.hypot(p.x-old.x,p.z-old.z)<2)
  }
})
test('all seven en-suites have a walkable path and solid walls',async()=>{
  const {rooms}=await import('../src/estate/layout.ts')
  const f=plan(1,open)
  assert.equal(rooms.length,7)
  assert.ok(Math.abs(rooms[6])-.2>=20)
  for(const z of rooms){
    const p={level:1,x:0,z}
    for(const [dx,dz] of [[4.08,0],[0,-1.29],[-.84,0]]){
      move(p,dx,dz,open)
      assert.ok(f.contains(p))
    }
    assert.ok(Math.abs(p.x-3.24)<.001&&Math.abs(p.z-z+1.29)<.001)
    move(p,0,2,open)
    assert.ok(p.z<=z-.89)
    move(p,-3,0,open)
    assert.ok(p.x>=2.87)
  }
})
test('moving leaf cannot sweep through the player, stationary guests stay solid',async()=>{
  const {swing,contact,person}=await import('../src/estate/physics.ts')
  const p={level:0,x:.72,z:-.72}
  const hinge={position:{x:0,z:0},rotation:{y:0}},bodies=[]
  swing(p,bodies,hinge,0,1.55,Math.PI/2,1)
  const leaf=bodies[0]
  assert.ok(hinge.rotation.y>0&&hinge.rotation.y<Math.PI/4)
  assert.ok(contact(p,leaf).d2>=leaf.clearance**2)
  const actor=person(0,0,14)
  const runner={x:0,z:17,level:0}
  move(runner,0,-6,open,[actor])
  assert.ok(runner.z>=14+actor.clearance)
  const door={ax:0,az:13,bx:1.31,bz:14.31,clearance:.31,level:0}
  for(let i=0;i<100;i++){
    move(runner,.004,-.09,open,[door])
    assert.ok(contact(runner,door).d2>=door.clearance**2-1e-8)
  }
})
test('diagonal movement across a landing never skips a floor or clips a wall',()=>{
  let seed=927
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5)
  for(const [level,x,z] of [[0,0,5],[1,-2.8,-.62],[1,0,-14],[2,-2.9,7],[2,4.44,4.62]]){
    const p={level,x,z}
    for(let i=0;i<1500;i++){
      const y=elevation(p)
      move(p,r()*1.4,r()*1.4,open)
      assert.ok(plan(p.level,open).contains(p))
      assert.ok(Math.abs(elevation(p)-y)<.415)
    }
  }
})
