import * as T from 'three'
import {flat,lit,kit,rand,batch,rainfall,step} from '../graphics/craft.ts'
import {lettering,type Palette} from './materials.ts'
import {studyX,pathLights,planters} from './layout.ts'
import {landscape,greenery} from './foliage.ts'
import {coachStop} from './finale.ts'
import {gateLine,gateTiming,type Gate} from './gate.ts'
const pi=Math.PI
export function garden(scene:T.Scene,m:Palette,camera:T.PerspectiveCamera,simple:boolean){
  const {box,mesh,panel,group,rod,floor,ball,pipe}=kit(scene,simple)
  const yard=group(0,0,0),r=rand(143)
  const gardenGate=new T.Group(),groves=[new T.Group(),new T.Group()]
  const {stone,lawn}=landscape()
  const stucco=lit(0xbead8b,m.plaster.map)
  const slate=lit(0x30383e),pool=lit(0x305d62,null,{shininess:88,specular:0xbad9de})
  const glass=lit(0x253b3b,m.pane.map,{specular:0x90abba,shininess:65})
  floor(lawn,0,-.021,14,102,88,yard)
  floor(stone,0,.005,17.93,2.79,12.17,yard)
  floor(slate,0,-.034,27,58,7,gardenGate)
  floor(m.tile,0,.001,11,9,2,yard)
  box(pool,-5,-.04,15.5,5.4,.11,4.83,0,yard)
  for(const s of [-1,1]){
    box(m.iron,-5+s*2.53,.086,15.5,.32,.29,5,0,yard)
    box(m.iron,-5,.095,15.5+2.4*s,5.4,.31,.35,0,yard)
    // The side boundary continues around the garden, past the last lamp.
    for(let i=0;i<6;i++){
      const z=11+i*2.02
      box(stucco,s*8.49,.62,z, .34,1.31,2.05,0,yard)
      box(slate,s*8.49,1.31,z,.44,.09,2.06,0,yard)
      box(stucco,s*8.49,1.13,z+.99,.52,2.29,.47,0,yard)
      box(slate,s*8.49,2.3,z+.99,.63,.12,.59,0,yard)
      for(let j=0;j<8;j++){
        const zz=z-1+j*.25
        rod(m.iron,[s*8.49,1.31,zz],[s*8.49,2.03,zz],.017,.012,yard)
      }
      box(m.iron,s*8.49,1.94,z,.04,.04,2.05,0,yard)
    }
    box(slate,5.26*s,.16,22,6.81,.42,.38,0,gardenGate)
    for(let i=0;i<23;i++){
      const x=(2+i*.3)*s
      rod(m.iron,[x,.3,22],[x,1.6,22],.026,.026,gardenGate)
      rod(m.iron,[x,1.59,22],[x,1.74,22],.064,.001,gardenGate)
    }
    for(const h of [.69,1.39])box(m.iron,s*5.3,h,22,6.65,.049,.06,0,gardenGate)
    box(stucco,1.84*s,1,22,.48,2,.54,0,gardenGate)
    ball(m.bulb,1.84*s,2.11,22,.207,.24,.207,gardenGate)
    for(const z of pathLights){
      const x=s*1.61
      const g=group(x,0,z,yard)
      floor(m.contact,0,.021,0,1.28,.92,g)
      for(const [h,a,b] of [[.06,.16,.117],[.171,.116,.061],[.491,.044,.031],[.78,.113,.179],[1.195,.253,.081],[1.3,.08,.009]]){
        rod(m.iron,[0,h-(h===.491?.306:.07),0],[0,h+(h===.491?.31:.07),0],a,b,g)
      }
      box(m.bulb,0,.99,0,.226,.271,.226,0,g)
      for(const i of [-1,1])for(const j of [-1,1])box(m.iron,i*.128,.99,j*.128,.022,.353,.022,0,g)
      panel(m.haze,0,.982,.19,1.46,1.46,g)
      floor(m.pool,0,.013,0,1.63,1.78,g)
    }
    for(let i=0;i<5;i++){
      const x=s*(2.71+i*1.021)
      for(const z of [21.91,22.05])pipe(m.iron,[[x-.491,1.27,z],[x-.33,1.724,z],[x,1.859,z],[x+.33,1.72,z],[x+.49,1.27,z]],.018,gardenGate,12)
    }
    for(let i=0;i<11;i++){
      const a=r()*2*pi
      const x=-5+s*(1.22+r()*.765),z=14.02+r()*2.9
      mesh(new T.CircleGeometry(.115+r()*.116,18,a,5.82),m.green,x,.022,z,yard).rotation.x=-pi/2
      if(i%4===0)for(let j=0;j<7;j++)ball(m.white,x+Math.sin(j)*.048,.062,z+Math.cos(j)*.048,.03,.041,.032,yard)
    }
  }
  for(const {x,z,width,depth} of planters){
    box(m.walnut,x,.046,z,width,.106,depth,0,yard)
    for(const s of [-1,1]){
      for(let i=0;i<10;i++){
        box(i%3?slate:m.iron,x+width*((i+.5)/10-.5),.122,z+s*depth*.5,width/10-.013,.264,.153,.013,yard)
      }
      box(slate,x+s*width*.5,.122,z,.165,.264,depth,0,yard)
    }
  }
  function villa(g:T.Group,front:boolean){
    if(front){
      box(stucco,0,4.98,-.18,15.26,3.73,.33,0,g)
      for(const [a,b] of [[-7.63,studyX-.948],[studyX+.948,7.63]]){
        box(stucco,(a+b)/2,8.369,-.18,b-a,3.043,.33,0,g)
      }
      for(const s of [-1,1])box(stucco,studyX+s*1.035,8.43,.226,.188,2.76,.47,0,g)
      for(const y of [7.18,9.77])box(stucco,studyX,y,-.18,2.05,.68,.33,0,g)
      box(stucco,studyX,7.44,.214,2.34,.159,.53,0,g)
      box(stucco,studyX,9.85,.214,2.34,.131,.53,0,g)
      // A single outward-facing pane keeps the sightline to the bus clear
      // from the inside, even when the upper rooms are culled from the yard.
      panel(glass,studyX,8.572,.006,1.966,2.3,g)
      for(const h of [7.51,8.54,9.65])panel(m.walnut,studyX,h,.067,2,.071,g)
      for(let j=-4;j<=4;j++)panel(m.iron,studyX+j*.213,8.61,.115,.038,2.22,g)
    }else box(stucco,0,6.5,-.18,15.26,6.76,.33,0,g)
    for(const s of [-1,1]){
      box(stucco,4.44*s,1.63,.029,6.41,3.27,.2,0,g)
      for(const a of [2.94,5.91])for(const b of [1.9,5.25,8.44]){
        if(front&&b>7&&s===1)continue
        box(m.walnut,a*s,b,.19,1.8,2.35,.15,0,g)
        box(glass,a*s,b,.31,1.57,2.14,.13,0,g)
        box(m.walnut,a*s,b,.4,.067,2.15,.063,0,g)
        box(m.walnut,a*s,b+.37,.405,1.6,.062,.075,0,g)
        box(stucco,a*s,b-1.19,.36,2.06,.16,.44,0,g)
        if(front){
          box(m.plaster,a*s,b+1.19,.31,2.13,.14,.47,0,g)
          for(const t of [-1,1]){
            box(m.plaster,a*s+t*.88,b,.28,.115,2.37,.27,0,g)
            box(m.walnut,a*s+t*.37,b,.409,.034,2.143,.053,0,g)
          }
          box(m.walnut,a*s,b-.391,.41,1.59,.041,.066,0,g)
          if(b>2){
            for(const h of [b-1.117,b-.462,b-.384])box(m.iron,s*a,h,.779,1.956,.047,.061,0,g)
            for(let j=0;j<11;j++){
              const x=s*a+(j-5)*.191
              rod(m.iron,[x,b-1.16,.76],[x,b-.37,.78],.013,.018,g)
              ball(m.gilt,x,b-.368,.77,.032,.046,.033,g)
            }
          }
        }
      }
      for(const a of [7.45,1.72]){
        box(m.plaster,a*s,4.88,.25,.37,9.76,.43,0,g)
        box(slate,a*s,.44,.25,.53,.88,.59,0,g)
      }
      rod(stucco,[s*2.56,0,1.61],[s*2.56,3.18,1.61],.176,.127,g)
      for(const h of [.15,.36,2.94,3.14])box(m.plaster,s*2.56,h,1.61,.43,.154,.44,0,g)
      if(front){
        for(let i=0;i<12;i++){
          const a=i*pi/6
          rod(stucco,[s*2.56+.178*Math.sin(a),.32,1.61+.178*Math.cos(a)],[s*2.56+.123*Math.sin(a),2.9,1.61+.123*Math.cos(a)],.024,.02,g)
        }
        floor(m.contact,s*2.56,.014,1.61,1.58,1.28,g)
        pipe(m.iron,[[s*2.56,2.15,1.62],[s*2.23,2.65,1.62],[s*1.83,3.01,1.62],[s*1.084,3.11,1.61]],.039,g,22)
        for(const [x,y,a] of [[2.28,2.89,.185],[1.93,3.039,.095],[2.401,2.606,.098]])mesh(new T.TorusGeometry(a,.028,5,24),m.iron,s*x,y,1.62,g)
        for(let j=0;j<5;j++)box(stucco,s*(1.31+j*.062),1.37,.29-j*.015,.045,2.74,.223,0,g)
        box(m.plaster,s*1.46,2.734,.28,.68,.15,.6,0,g)
      }
      box(slate,s*3.98,10.98,-.4,8.69,.21,3.73,0,g).rotation.z=-s*.26
      const pediment=new T.Shape()
      pediment.moveTo(-7.64,9.79);pediment.lineTo(0,12.01);pediment.lineTo(7.64,9.79)
      if(s===1)mesh(new T.ShapeGeometry(pediment),stucco,0,0,0,g)
    }
    for(const h of [3.22,6.61,9.91]){
      box(slate,0,h,.26,15.84,.19,.77,0,g)
      box(m.plaster,0,h+.17,.26,15.67,.13,.63,0,g)
    }
    box(m.walnut,0,3.24,1.23,6.27,.19,2.49,0,g)
    box(slate,0,3.42,1.29,6.55,.25,2.69,0,g)
    for(const h of [5.04,8.41]){
      box(m.walnut,0,h,.18,2.06,2.39,.15,0,g)
      box(glass,0,h,.28,1.87,2.17,.117,0,g)
      for(const a of [-.5,0,.5])box(m.walnut,a,h,.35,.05,2.21,.046,0,g)
    }
    for(const s of [-1,1]){
      ball(m.bulb,1.48*s,2,.52,.101,.21,.108,g)
      panel(m.haze,1.48*s,2,.685,1.47,1.47,g)
    }
    if(!front)box(m.walnut,0,1.35,.35,2.4,2.7,.25,0,g)
  }
  greenery(yard,groves,m,simple)
  batch(yard)
  // These bounds stay separate from the courtyard so the gate and each grove
  // can be skipped when the player is looking towards the manor.
  const edges=[gardenGate,...groves].map(group=>{
    yard.add(batch(group))
    return {group,bounds:new T.Box3().setFromObject(group)}
  })
  const ward=group(0,0,gateLine,yard)
  const bronze=lit(0xb28a4d,null,{emissive:0x4c2a13,shininess:43,specular:0xf4c383})
  box(slate,0,.019,0,2.84,.026,.253,0,ward)
  for(const z of [-.051,.051])box(bronze,0,.036,z,2.72,.012,.025,0,ward)
  for(const x of [-1.22,-.61,0,.61,1.22]){
    const knot=box(bronze,x,.036,0,.131,.012,.131,0,ward)
    knot.rotation.y=pi/4
  }
  const wardGlow=flat(0xff9361,m.glow,{transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending})
  floor(wardGlow,0,.046,0,3.1,.72,ward)

  const handprint=group(1.835,1.15,22.282,yard)
  const soot=flat(0x3d211b)
  ball(soot,0,0,0,.104,.127,.005,handprint).rotation.z=-.23
  for(const [x,y,length,slant] of [[-.105,.041,.098,-.21],[-.07,.132,.151,-.04],[-.012,.154,.179,.009],[.046,.144,.153,.035],[.095,.104,.102,.041]]){
    rod(soot,[x,y,0],[x+slant,y+length,0],.021,.009,handprint)
  }
  handprint.rotation.z=-.39
  batch(handprint)

  const lantern=group(-1.63,.98,22.39,yard)
  const oil=flat(0xffcc88,null,{toneMapped:false})
  const lanternPool=flat(0xffb65d,m.glow,{transparent:true,opacity:.58,depthWrite:false,blending:T.AdditiveBlending})
  floor(lanternPool,0,-.941,0,2.18,2.4,lantern)
  box(slate,0,-.19,0,.42,.072,.261,0,lantern)
  rod(bronze,[0,-.15,0],[0,-.093,0],.094,.074,lantern)
  ball(oil,0,-.015,0,.05,.11,.05,lantern)
  for(const x of [-.06,.06])rod(m.iron,[x,-.12,0],[x,.105,0],.011,.011,lantern)
  rod(bronze,[0,.08,0],[0,.137,0],.085,.024,lantern)
  pipe(m.iron,[[-.053,.093,0],[-.043,.179,0],[.038,.181,0],[.058,.094,0]],.012,lantern,12)
  panel(lanternPool,0,.01,.05,.62,.72,lantern)
  const lampLight=new T.PointLight(0xffb766,1.86,4.15)
  lampLight.position.set(.02,.075,.07)
  lantern.add(lampLight)
  const facade=group(0,0,10,yard)
  villa(facade,true)
  batch(facade)
  const fish=[0,1,2,3,4].map(i=>{
    const g=group(-5,.035,16,yard)
    ball(i%2?m.red:m.gilt,0,0,0,.061,.034,.19,g)
    ball(m.white,0,.004,.199,.068,.022,.077,g)
    return g
  })

  // The surrounding villas share geometry and draw calls. Submit only the
  // instances whose bounds intersect the current camera frustum.
  const template=new T.Group()
  villa(template,false)
  batch(template)
  const bounds=new T.Box3().setFromObject(template)
  const placements=[[-16,39,pi],[0,39,pi],[16,39,pi],[-18,16,pi/2],[18,16,-pi/2],[-16,-6,-.21],[16,-6,.21]].map(([x,z,angle])=>{
    const matrix=new T.Matrix4().makeRotationY(angle).setPosition(x,0,z)
    return {matrix,bounds:bounds.clone().applyMatrix4(matrix)}
  })
  const backdrop=group(0,0,0,yard)
  const villas:T.InstancedMesh[]=[]
  for(const part of template.children){
    if(!(part instanceof T.Mesh))continue
    const mesh=new T.InstancedMesh(part.geometry,part.material,placements.length)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    backdrop.add(mesh)
    villas.push(mesh)
  }
  const projection=new T.Matrix4(),frustum=new T.Frustum()
  let visibleVillas=-1
  function updateSightlines(){
    camera.updateWorldMatrix(true,false)
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection,camera.coordinateSystem,camera.reversedDepth)
    for(const {group,bounds} of edges)group.visible=frustum.intersectsBox(bounds)
    let visible=0
    for(let i=0;i<placements.length;i++)if(frustum.intersectsBox(placements[i].bounds))visible|=1<<i
    if(visible===visibleVillas)return
    visibleVillas=visible
    backdrop.visible=!!visible
    if(!visible)return
    for(const mesh of villas){
      let count=0
      for(let i=0;i<placements.length;i++)if(visible&(1<<i))mesh.setMatrixAt(count++,placements[i].matrix)
      mesh.count=count
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  const coach=group(coachStop.x,0,coachStop.z+1.74)
  const frame=group(0,0,0,coach)
  const jade=lit(0x21484a),cream=lit(0xc4b395),tire=lit(0x15191b),beam=flat(0xffe6a3)
  const headlights=flat(0xffd291,m.glow,{transparent:true,opacity:.84,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,depthWrite:false,fog:false})
  box(cream,0,3.03,1.67,2.78,.42,6.45,.16,frame)
  box(jade,0,.92,1.67,2.78,1.25,6.44,.146,frame)
  box(jade,0,1.85,4.841,2.69,1.65,.15,.055,frame)
  box(cream,0,1.37,-1.56,2.67,.19,.11,0,frame)
  for(const s of [-1,1]){
    box(glass,s*.62,2.139,-1.477,1.15,1.15,.114,.055,frame)
    box(cream,s*1.293,2.192,-1.48,.138,1.56,.17,.016,frame)
    box(m.iron,s*1.473,2.515,-1.54,.308,.048,.07,0,frame)
    box(m.iron,s*1.61,2.358,-1.568,.191,.268,.145,.037,frame)
    rod(m.ink,[s*.136,1.625,-1.569],[s*.895,2.077,-1.558],.015,.015,frame)
    ball(beam,s*.982,.91,-1.581,.166,.164,.074,frame)
    panel(headlights,s*.982,.91,-1.718,2.72,2.72,frame)
    floor(headlights,s*.982,.023,-4.85,1.56,8.52,frame)
    for(const z of [-.32,1.14,2.6,4.05]){
      if(s===1&&z===-.32)continue
      box(glass,s*1.332,2.19,z,.084,1.18,1.33,.033,frame)
      box(cream,s*1.361,2.187,z+.698,.101,1.42,.09,0,frame)
    }
    for(const z of [-.42,3.58]){
      rod(tire,[1.08*s,.453,z],[1.435*s,.453,z],.445,.445,frame)
      rod(m.iron,[1.432*s,.453,z],[1.46*s,.453,z],.242,.221,frame)
      ball(jade,1.46*s,.453,z,.07,.13,.13,frame)
    }
    ball(m.red,s*1.134,.953,4.963,.074,.133,.048,frame)
  }
  box(m.iron,0,.52,-1.597,2.77,.152,.155,.029,frame)
  box(cream,0,2.862,-1.552,2.62,.345,.087,.026,frame)
  for(let i=0;i<5;i++)box(m.ink,0,.698+i*.079,-1.573,1.363,.037,.037,0,frame)
  panel(flat(0xffffff,lettering('07','#222820','#ffe0a2')),0,2.878,-1.607,.88,.342,frame).rotation.y=pi
  batch(frame)
  const leaves=[-1,1].map(s=>{
    const hinge=group(1.385,0,-.32+s*.668,coach)
    const span=-s*.334
    box(jade,0,1.11,span,.082,.81,.667,0,hinge)
    box(glass,0,2.093,span,.084,1.18,.603,.02,hinge)
    for(const z of [0,span*2])box(cream,0,2.077,z,.087,1.29,.065,0,hinge)
    return batch(hinge)
  })
  const real=coach.clone()
  scene.add(real)
  const realLeaves=leaves.map(leaf=>real.children[coach.children.indexOf(leaf)])
  const roadLights=group(0,0,11.79,yard)
  const stillBeam=flat(0xffbd73,m.glow,{transparent:true,opacity:.82,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
  for(const side of [-1,1]){
    ball(beam,side*.93,.82,0,.106,.104,.041,roadLights)
    panel(stillBeam,side*.93,.82,.031,1.95,1.72,roadLights)
    floor(stillBeam,side*.93,.031,2.4,.72,4.72,roadLights)
  }
  const wet=group(0,0,0,real)
  const runoff=flat(0xc5e7de,m.glow,{transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
  const wash=flat(0xffca8c,m.glow,{transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
  floor(wash,0,.031,-3.41,3.8,6.4,wet)
  const sprays=[-1,1].map(side=>{
    const edge=group(side*1.42,.055,-.41,wet)
    for(let i=0;i<4;i++){
      const fan=panel(runoff,side*(i*.095+.14),.225-i*.044,-.06+i*.063,.32+i*.14,.34-i*.037,edge)
      fan.rotation.set(-.42,side*.71,side*(.49+.1*i))
    }
    floor(runoff,side*.48,0,-.22,1.79,.82,edge)
    return batch(edge)
  })

  function showCoach(visible:boolean,gate?:Gate,lampPlanned=gate?.lamp??false){
    const age=gate?.age??0
    const leaving=step(gate?.lureExit??0,0,1),arriving=step(gate?.realApproach??0,0,1)
    coach.visible=visible&&!lampPlanned&&leaving<1
    coach.position.set(coachStop.x-13.4*leaving,0,coachStop.z+1.74+4.68*leaving)
    coach.rotation.y=1.18*step(leaving,0,.77)
    const closes=gate?step(age,gate.lureLeavesAt,gate.lureLeavesAt+.39):0
    for(const [i,leaf] of leaves.entries())leaf.rotation.y=(i===0?-1:1)*(1-closes)*1.38
    real.visible=visible&&!!gate&&age>=gate.approachAt
    real.position.set(coachStop.x+17*(1-arriving),0,coachStop.z+1.74+5.6*(1-arriving))
    real.rotation.y=1.53*(1-arriving)
    const opens=gate?step(age,gate.stopAt-.47,gate.stopAt):0
    for(const [i,leaf] of realLeaves.entries())leaf.rotation.y=(i===0?-1:1)*opens*1.38
    const brake=gate?step(age,gate.stopAt-1.7,gate.stopAt-.39)*(1-step(age,gate.stopAt,gate.stopAt+.73)):0
    wet.visible=real.visible&&brake>.005
    wash.opacity=brake*.71
    runoff.opacity=brake*.76
    for(const [i,spray] of sprays.entries()){
      spray.scale.x=.73+.7*brake
      spray.rotation.z=(i===0?-1:1)*brake*.18
    }
    const signal=gate?.lampLit?step(age,gateTiming.lamp,gateTiming.lamp+.33):0
    lantern.visible=visible&&signal>0
    lampLight.intensity=signal*3.6
    roadLights.visible=visible&&!!gate?.distantLure
    handprint.visible=visible&&age>=.63
    wardGlow.opacity=visible&&gate ? .61*(1-step(age,.38,1.64)) : .05
  }
  const drizzle=group(0,0,18)
  const rain=rainfall(drizzle,1850,21,12,15,.38)
  return {yard,facade,gardenGate,showCoach,drizzle,update(t:number,dt:number,detailReduced:boolean){
    if(drizzle.visible)rain(dt,detailReduced?.55:1)
    if(yard.visible){
      updateSightlines()
      for(const [i,f] of fish.entries()){
        const a=t*.6+i*1.256
        f.position.x=-5+1.68*Math.cos(a)
        f.position.z=15.5+1.29*Math.sin(a)
        f.rotation.y=-a+Math.sin(9*a)*.19
      }
    }
  }}
}
