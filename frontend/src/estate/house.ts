import * as T from 'three'
import {batch,flat,kit,lit,rand} from '../graphics/craft.ts'
import {paintedWood} from '../graphics/textures.ts'
import {rise,rooms,studyX,studyScale} from './layout.ts'
import {lettering,type Palette} from './materials.ts'

const pi=Math.PI
export function house(scene:T.Scene,m:Palette,simple:boolean){
  const {put,group,box,rod,ball,panel,floor,mesh,pipe}=kit(scene,simple)
  const shell=group(0,0,0),middle=group(0,rise,0),upper=group(0,rise*2,0)
  const suiteWindows=new T.Group()
  const windowSections:T.Group[]=[]
  const facade=simple?group(0,0,0):shell
  const door=lit(0xbfae96,paintedWood()),r=rand(189)
  const lamps:T.Vector3[]=[]
  function uv(o:T.Mesh,u:number,v:number){
    const a=o.geometry.getAttribute('uv')
    for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*u,a.getY(i)*v)
  }
  function slab(p:T.Group,x:number,z:number,w:number,d:number,roof=false){
    const y=roof?rise:0
    const b=box(roof?m.plaster:p===shell?m.tile:m.boards,x,y-.075,z,w,.15,d,0,p)
    uv(b,w/3,d/3)
  }
  function rug(p:T.Group,x:number,z:number,w:number,d:number){
    uv(floor(m.rug,x,.012,z,w,d,p),1,d/w)
  }
  function wall(p:T.Group,x:number,z:number,w:number,angle=0){
    const g=group(x,0,z,p);g.rotation.y=angle
    uv(box(m.wall,0,1.65,0,w,3.3,.16,0,g),w/2.7,1)
    box(m.walnut,0,.43,0,w,.86,.21,0,g)
    for(const y of [.09,.76,.89,3.12,3.25]){
      box(y===.76?m.gilt:y===.89?m.edge:m.walnut,0,y,0,w,y===.76?.013:.09,y===3.25?.42:.29,0,g)
    }
    const n=Math.round(w/.87)
    for(let i=0;i<n;i++)box(m.edge,(i+.5)*w/n-w/2,.43,0,.04,.57,.237,0,g)
    for(const s of [-1,1]){
      const trim=panel(m.contact,0,.08,s*.16,w*1.42,.68,g)
      trim.rotation.y=s<0?pi:0
      floor(m.contact,0,.008,s*.12,w*1.49,1.05,g)
    }
  }
  function fixture(p:T.Group,x:number,z:number){
    lamps.push(new T.Vector3(x,p.position.y+2.47,z))
    rod(m.ink,[x,3.25,z],[x,2.87,z],.025,.02,p)
    rod(m.gilt,[x,3.27,z],[x,3.18,z],.16,.076,p)
    rod(m.gilt,[x,2.72,z],[x,2.89,z],.29,.089,p)
    ball(m.bulb,x,2.714,z,.164,.128,.164,p)
    for(const a of [0,pi/2])panel(m.haze,x,2.67,z,1.91,1.96,p).rotation.y=a
    floor(m.pool,x,.028,z,4.25,5.26,p)
    floor(m.pool,x,3.276,z,2.6,2.6,p).rotation.x=pi/2
  }
  function windowAt(p:T.Group,x:number,z:number,angle:number,bars:boolean,open=false){
    const g=group(x,0,z,p);g.rotation.y=angle
    if(!open){
      box(m.walnut,0,1.75,0,2.09,2.37,.19,0,g)
      box(m.pane,0,1.75,.114,1.9,2.17,.052,0,g)
    }else{
      box(m.walnut,0,.318,.018,2.07,.61,.28,0,g)
      box(m.walnut,0,3.062,.018,2.07,.49,.28,0,g)
    }
    for(const y of [.69,1.83,2.81])box(m.walnut,0,y,.17,2,.05,.08,0,g)
    for(const x of [-.94,0,.94])box(m.walnut,x,1.75,.16,.05,2.2,.075,0,g)
    box(m.edge,0,.61,.1,2.3,.092,.45,0,g)
    const grille=open?lit(0x773d25,m.boards.map):m.iron
    if(bars)for(let j=-4;j<=4;j++){
      rod(grille,[j*.21,.68,.22],[j*.21,2.87,.22],.023,.023,g)
      for(const h of [1.1,2.42])ball(m.iron,j*.21,h,.22,.046,.057,.046,g)
    }
    for(const s of [-1,1])for(let j=0;j<6;j++){
      const xx=s*(.91+j*.06),zz=.26+Math.sin(j*3)*.09
      rod(j%2?m.green:m.walnut,[xx,.18,zz],[s*(1.15+j*.054),1.1,zz],.099,.057,g)
      rod(j%2?m.green:m.walnut,[s*(1.15+j*.054),1.1,zz],[s*(.93+j*.091),3.12,zz],.055,.127,g)
    }
  }
  function frame(p:T.Group,x:number,z:number,width:number,angle=0){
    const g=group(x,0,z,p);g.rotation.y=angle
    for(const s of [-1,1]){
      box(m.walnut,s*width/2,1.18,0,.156,2.36,.32,0,g)
      box(m.edge,s*(width/2+.077),1.16,0,.036,2.32,.38,0,g)
    }
    box(m.walnut,0,2.39,0,width+.42,.18,.45,0,g)
    box(m.wall,0,2.87,0,width+.08,.84,.17,0,g)
    box(m.gilt,0,2.354,0,width+.426,.021,.46,0,g)
    return g
  }
  function hinge(x:number,z:number,width:number,level:number,angle:number){
    const g=group(x,rise*level,z)
    g.rotation.y=angle
    box(door,width/2,1.19,0,width,2.18,.101,0,g)
    for(const s of [-1,1]){
      box(m.gilt,width-.128,1.06,.057*s,.081,.26,.013,.005,g)
      for(const y of [.962,1.166])ball(m.iron,width-.128,y,.063*s,.009,.009,.007,g)
      for(const y of [.29,1.17,2.014]){
        rod(m.gilt,[.015,y-.091,.051*s],[.015,y+.091,.051*s],.018,.018,g)
        box(m.iron,.062,y,.052*s,.089,.164,.016,0,g)
      }
      for(const i of [.25,.75]){
        const w=width*.331,cx=width*i
        for(const y of [.213,1.061,1.283,2.128])box(m.edge,cx,y,s*.058,w,.026,.025,0,g)
        for(const a of [-1,1])for(const y of [.631,1.71])box(m.edge,cx+a*w/2,y,s*.058,.028,.857,.026,0,g)
      }
      ball(m.ink,width-.128,1.015,.074*s,.014,.016,.008,g)
      box(m.ink,width-.128,.995,.072*s,.012,.03,.01,0,g)
      ball(m.gilt,width-.128,1.09,.113*s,.053,.055,.059,g)
      if(!level){
        const x=width*.5
        ball(m.gilt,x,1.459,.081*s,.115,.164,.04,g)
        ball(m.iron,x,1.43,.114*s,.092,.084,.045,g)
        mesh(new T.TorusGeometry(.094,.016,9,25),m.gilt,x,1.342,.162*s,g)
      }
    }
    return batch(g)
  }
  slab(shell,0,3,15.3,14)
  slab(shell,-4.45,3,6.45,14,true);slab(shell,4.45,3,6.45,14,true)
  slab(shell,0,8,2.46,4,true)
  wall(shell,0,-4,15.3)
  wall(shell,0,-.091,2.75)
  for(const s of [-1,1]){
    wall(shell,s*1.257,-2.06,3.91,pi/2)
    for(let i=0;i<6;i++){
      const h=1.15-i*.1917
      box(m.walnut,s*1.191,h*.5,4.168+i/3,.134,h,.344,0,shell)
    }
  }
  for(const s of [-1,1]){
    wall(shell,s*7.59,3,14,pi/2)
    wall(facade,s*4.46,10,6.49)
    windowAt(shell,s*7.44,6.2,-s*pi/2,false)
    if(s<0)windowAt(shell,s*4.5,-3.84,0,false)
    fixture(shell,s*4.5,1.19)
  }
  fixture(shell,0,8.06)
  frame(facade,0,10,2.43)
  const entry=hinge(-1.18,10,2.36,0,0)
  for(const i of [0,1]){
    const p=i===0?shell:middle
    const s=i===0?-1:1,x=i===0?0:-3
    for(let j=0;j<18;j++){
      const z=3+s*((j+.5)/3-3),h=(j+1)*rise/18
      box(m.walnut,x,h-.114,z,2.4,.229,.35,0,p)
      box(m.edge,x,h-.034,z,2.47,.068,.375,0,p)
      box(m.rug,x,h+.007,z,1.34,.02,.338,0,p)
      for(const side of [-1,1]){
        const a=x+side*1.119
        rod(m.walnut,[a,h,z],[a,h+.87,z],.038,.038,p)
        ball(m.gilt,a,h+.23,z,.055,.091,.055,p)
      }
    }
    for(const side of [-1,1]){
      const xx=x+side*1.12
      for(const y of [-.12,.96])rod(m.walnut,[xx,y,3-3*s],[xx,y+rise,3+3*s],.083,.083,p)
      box(m.walnut,xx,.58,3-s*3,.19,1.16,.19,0,p)
      ball(m.gilt,xx,1.17,3-s*3,.127,.126,.127,p)
      wall(p,x+side*1.36,i?3:1.79,i?6:3.58,pi/2)
    }
  }
  slab(middle,0,-15,15.3,30)

  for(const s of [-1,1])wall(middle,s*1.399,3,6,pi/2)
  wall(middle,0,6,2.91)
  windowAt(middle,0,5.81,pi,false)
  wall(upper,-3,0,2.62)
  windowAt(upper,-3,.19,0,true)
  // The second flight is open to the landing above.
  slab(middle,0,-21.26,15.3,17.48,true)
  slab(middle,0,-6.25,15.3,12.5,true)
  slab(middle,0,3,2.92,6,true)
  wall(middle,-5.74,0,3.83);wall(middle,4.44,0,6.41)
  wall(middle,-1.5,0,.63);wall(middle,-4.19,-.93,1.87,pi/2)
  wall(middle,-5.95,-2,3.42);wall(middle,-2.94,-2,2.65)
  wall(middle,-1.66,-2.61,1.21,pi/2);wall(middle,-1.66,-17.4,25.23,pi/2)
  for(const s of [-1,1])wall(middle,7.6*s,-15,30,pi/2)
  wall(middle,0,-30,15.3);wall(middle,-4.58,-8,6)
  wall(middle,4.59,-2,6)
  for(const z of rooms.slice(1))wall(middle,4.59,z+2,6)
  windowAt(middle,-7.46,-6.11,pi/2,true)
  for(const z of rooms){
    const parent=simple?group(0,0,0,suiteWindows):middle
    if(simple)windowSections.push(parent)
    windowAt(parent,7.46,z,-pi/2,false)
  }
  windowAt(middle,0,-29.81,0,false)
  const leaves=[-1,1].map(s=>{
    const g=group(s*.98,rise,-29.47)
    box(m.walnut,-s*.48,1.76,0,.957,2.18,.07,0,g)
    for(let i=0;i<18;i++){
      box(m.edge,-s*.49,.74+i*.119,.051,.81,.085,.055,0,g).rotation.x=-.39
    }
    box(m.gilt,-s*.075,1.5,.093,.087,.29,.046,0,g)
    for(const y of [1.398,1.611])ball(m.iron,-s*.075,y,.122,.012,.011,.007,g)
    for(const y of [.931,2.553]){
      box(m.iron,-s*.159,y,.103,.314,.049,.03,0,g)
      for(const dx of [.091,.223])ball(m.gilt,-s*dx,y,.119,.013,.014,.009,g)
    }
    box(m.iron,-s*.079,1.503,.143,.083,.09,.082,.008,g)
    return batch(g)
  })
  frame(middle,-1.66,-4,1.54,pi/2)
  const elderDoor=hinge(-1.66,-4.72,1.45,1,pi)
  const gate=group(-4.15,rise,0)
  for(let i=0;i<=14;i++)rod(m.iron,[i*.164,0,0],[i*.164,3.29,0],.034,.034,gate)
  for(const y of [.23,.39,1.18,2.56,2.73,3.14])box(m.iron,1.147,y,0,2.32,.074,.098,0,gate)
  for(let i=0;i<7;i++){
    const x=.164+.328*i
    for(const y of [.604,2.11]){
      const o=mesh(new T.TorusGeometry(.143,.012,6,22),m.edge,x,y,0,gate)
      o.scale.y=1.42
      ball(m.gilt,x,y,0,.048,.067,.039,gate)
    }
  }
  pipe(m.gilt,[[2.043,1.289,-.116],[2.048,1.436,-.116],[2.16,1.436,-.116],[2.162,1.286,-.116]],.019,gate)
  box(m.gilt,2.09,1.23,-.071,.19,.25,.087,.014,gate)
  ball(m.ink,2.09,1.26,-.12,.023,.023,.01,gate)
  box(m.ink,2.09,1.216,-.126,.019,.054,.009,0,gate)
  batch(gate)
  box(m.plaster,-1.501,1.31,-.139,.226,.314,.078,0,middle)
  box(m.iron,-1.501,1.31,-.185,.159,.208,.02,.006,middle)
  for(const dx of [-.089,.089])for(const dy of [-.128,.128]){
    ball(m.gilt,-1.501+dx,1.31+dy,-.182,.011,.011,.005,middle)
    box(m.ink,-1.501+dx,1.31+dy,-.188,.013,.003,.003,0,middle)
  }
  const knob=box(m.ink,-1.501,rise+1.31,-.203,.121,.17,.07)
  const pilot=ball(flat(0xff4920),-1.5,rise+1.42,-.23,.026,.019,.015)
  const doors:T.Group[]=[]
  let last=0
  for(const [i,z] of rooms.entries()){
    wall(middle,1.66,(last+z+.765)/2,last-z-.765,pi/2)
    const g=frame(middle,1.66,z,1.54,pi/2)
    const sign=flat(0xf3d9b6,lettering(String.fromCharCode(65+i)))
    panel(sign,0,2.386,-.233,.35,.18,g).rotation.y=pi
    doors.push(hinge(1.66,z+.724,1.45,1,pi/2))
    last=z-.765
  }
  wall(middle,1.66,(last-30)/2,30+last,pi/2)
  for(const z of [-1,-6.57,-12,-17.81,-23,-27.82])fixture(middle,0,z)
  for(const z of [-8,-12,-16,-20,-24,-28])windowAt(middle,-1.5,z,pi/2,false)
  for(const [x,z] of [[-4.2,-4],[4.5,-4],[5,-28]])fixture(middle,x,z)
  rug(middle,0,-15.43,1.64,28.4)
  rug(middle,-4.8,-4.7,3.66,4.6)
  // The return wing lets the study look down on the same front path
  // used during the escape. The barred opening is a real gap in the facade.
  slab(upper,9.854,-6.25,4.408,12.5)
  slab(upper,4.56,3,6.17,6)
  slab(upper,1.69,8,11.91,4)
  for(const x of [0,studyX])for(const z of [-10,-8,-5.4,-3.81,-2,-.33]){
    floor(m.stain,x+r()-.48,.027,z,2.46,2.9,upper).rotation.z=r()*Math.PI
  }
  slab(upper,0,-1.25,15.3,22.5,true)
  wall(upper,0,-12.42,15.23)
  wall(upper,-1.21,8.3,5.86)
  wall(upper,-4.26,4.16,8.3,pi/2)
  windowAt(upper,-1,8.12,pi,false)
  wall(upper,1.66,-.24,17.04,pi/2)
  wall(upper,3.04,-3.12,11.34,pi/2)
  wall(upper,2.35,-8.83,1.47)
  for(const side of [-1,1]){
    const x=side<0?-1.66:6.32
    wall(upper,x,-10.7,3.45,pi/2)
    wall(upper,x,-6,2.08,pi/2)
    wall(upper,x,side<0?1.47:-.25,side<0?9.02:5.52,pi/2)
    wall(upper,side<0?-7.5:12.14,-5,15,pi/2)
    for(const z of [-4,-8]){
      frame(upper,x,z,1.94,pi/2)
      windowAt(upper,x+side*5.67,z,-side*pi/2,true)
      floor(m.stain,x,.023,z,2.5,3,upper).rotation.z=r()*4
    }
    for(const z of [-10.1,-6,-1.94])wall(upper,x+side*2.94,z,5.86)
    wall(upper,studyX+side*1.92,2.5,2.25)
    wall(upper,studyX+side*2.92,6.25,7.55,pi/2)
    wall(upper,studyX+side*1.93,9.97,1.99)
  }
  frame(upper,studyX,2.5,1.61)
  windowAt(upper,studyX,9.81,pi,true,true)
  for(const z of [6.7,-.63,-7.2,-10.38])fixture(upper,0,z)
  for(const z of [-10.38,-4,.13,5.59])fixture(upper,studyX,z)
  rug(upper,studyX,6.15,3.56*studyScale,5.66)
  const leak=group(4.17,rise+3.268,-4.57)
  floor(m.stain,0,0,0,2.29,2.74,leak).rotation.x=pi/2
  for(let i=0;i<9;i++)ball(m.red,r()-.5,-.02,r()-.5,.023,.095*r(),.025,leak)
  const drip=ball(m.red,4.2,0,-4.5,.021,.051,.021)
  const lamp=put(new T.PointLight(0xffc186,6,6),0,0,0)
  const fill=put(new T.PointLight(0xffddbb,2,5.5),0,0,0)
  const sky=new T.HemisphereLight(0xfff1d3,0xa5a4ad,1.68)
  const sun=put(new T.DirectionalLight(0xffebc7,1.2),6,10,8)
  scene.add(sky)
  const bg=new T.Color(0xb8c6c9)
  scene.background=bg
  const fog=scene.fog=new T.FogExp2(bg,.034)
  for(const p of [shell,middle,upper])batch(p)
  if(facade!==shell)batch(facade)

  // The suite walls block the other windows once the player enters a room.
  // Keep one draw per material and select that room's part of the index buffer.
  const windowRanges=new Map<T.Material,{start:number;count:number}[]>()
  const totals=new Map<T.Material,number>()
  for(const [index,section] of windowSections.entries())section.traverse(object=>{
    if(!(object instanceof T.Mesh)||Array.isArray(object.material))return
    const {material,geometry}=object
    const ranges=windowRanges.get(material)??[]
    const start=totals.get(material)??0
    const count=geometry.index!.count
    const range=ranges[index]??={start,count:0}
    range.count+=count
    windowRanges.set(material,ranges)
    totals.set(material,start+count)
  })
  const windowMeshes=batch(suiteWindows).children as T.Mesh<T.BufferGeometry,T.Material>[]
  middle.add(suiteWindows)
  let displayedSuite=-1
  function showSuiteWindow(index:number){
    if(displayedSuite===index)return
    displayedSuite=index
    for(const mesh of windowMeshes){
      const range=windowRanges.get(mesh.material)?.[index]
      mesh.geometry.setDrawRange(range?.start??0,index<0?Infinity:range?.count??0)
    }
  }
  return {shell,facade,middle,upper,entry,elderDoor,doors,leaves,gate,knob,pilot,drip,leak,sky,sun,bg,fog,lamps,lamp,fill,showSuiteWindow}
}
