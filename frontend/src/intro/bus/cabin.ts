import * as T from 'three'
import {actor,sit} from '../../graphics/cast.ts'
import {basic, paint, metalTint, leatherTint, dark, type BusMaterials} from './materials.ts'
import {batch, glow, sides} from './geometry.ts'

const {PI}=Math
export function cabin(scene:T.Scene,m:BusMaterials,simple=false,withEntrance=false) {
  const passengers:ReturnType<typeof actor>[]=[]
  const b=batch(scene), {add,box,ball,rod,plane,pipe,finish}=b
  const steel=m.metal, body=0x68766e
  box([0,-.063,1.836],[2.82,.126,8.15],steel,0x343733)
  box([0,2.315,1.836],[2.82,.115,8.15],steel,body)
  for(let i=0;i<8;i++){
    const z=-1.675+i
    box([0,.004,z],[.82,.008,.988],m.rubber,0x51494a)
    box([0,2.25,z],[2.76,.023,.027],steel,metalTint)
  }
  for(const s of sides){
    const entrance=withEntrance&&s===1
    const length=entrance?6.78:7.94
    const center=entrance?2.433:1.853
    box([s*.918,.04,center],[1,.08,length],steel,0x5b5750)
    box([s*.426,.05,1.872],[.035,.068,7.98],steel,metalTint)
    box([s*1.402,.416,center],[.082,.86,length],steel,body)
    box([s*1.402,2.124,1.855],[.082,.303,7.96],steel,body)
    for(const y of [.73,.842,1.706,1.986]){
      box([s*1.342,y,center],[.069,.057,length],steel,0x48514c)
    }
    for(let i=0;i<7;i++){
      const z=-1.55+i*1.133
      box([s*1.37,1.428,z+.558],[.13,1.222,.093],steel,body)
      if(entrance&&i===0)continue
      plane([s*1.39,1.425,z],[1.13,1.175],m.side,0xffffff,[0,-s*PI/2,0])
      if(i===0)continue
      const drape=new T.PlaneGeometry(1,1,18,16)
      const p=drape.attributes.position
      for(let j=0;j<p.count;j++){
        const u=p.getX(j),v=p.getY(j)
        p.setXYZ(j,s*(1.265+.036*Math.sin(u*38)+.031*Math.cos(v*6)),.985*v,
          u*(.144+.424*v*v)+.14*Math.sin(v*3))
      }
      drape.computeVertexNormals()
      add(drape,[0,1.388,z+.507],m.cloth,0x523332)
      box([s*1.25,1.343,z+.495],[.086,.047,.169],steel,0x866139)
    }
    rod([s*.67,2.107,-1.386],[s*.67,2.107,5.638],.021,steel,metalTint)
    rod([s*.494,2.097,-.044],[s*.494,2.097,5.638],.019,steel,metalTint)
    for(let j=0;j<7;j++){
      const z=.22+j*.88
      rod([s*.494,2.1,z],[s*.494,1.936,z],.012,m.leather,dark)
      add(new T.TorusGeometry(.066,.011,6,14),[s*.494,1.875,z],m.leather,0xaa955e,[0,.28*Math.sin(z*9),0])
      rod([s*1.365,1.934,z],[s*.862,1.934,z],.019,steel,metalTint)
      rod([s*.862,2.242,z],[s*.862,1.932,z],.014,steel,metalTint)
    }
    for(const x of [.866,.967,1.067,1.167,1.267]){
      rod([s*x,1.939,.222],[s*x,1.939,5.634],.011,steel,metalTint)
    }
    for(const z of [2.161,4.872]){
      rod([s*.49,.081,z],[s*.49,2.254,z],.023,steel,0xc3a35a)
      for(const y of [.096,1.04,2.092])
        rod([s*.49,y-.034,z],[s*.49,y+.034,z],.032,steel,metalTint)
    }
    pipe([[s*.49,.09,-.08],[s*.49,.853,-.08],[s*.535,.912,-.08],[s*1.32,.912,-.08]],.024,steel,metalTint)
    box([s*.935,.453,-.09],[.818,.839,.03],steel,body)
    for(let i=0;i<6;i++){
      const z=.55+i*.93,x=s*.925
      for(const offset of [-.268,.268])
        box([x+offset,.224,z-.163],[.052,.333,.224],steel,0x40443e)
      box([x,.389,z-.174],[.818,.121,.474],m.leather,leatherTint,.04)
      box([x,.729,z+.049],[.819,.731,.123],m.leather,leatherTint,.051,[.119,0,0])
      for(const dx of [-.396,.396]){
        rod([x+dx,.423,z],[x+dx,1.102,z+.099],.017,steel,metalTint)
        rod([x+dx,.478,z],[x+dx,.676,z-.273],.016,steel,metalTint)
        box([x+dx,.671,z-.107],[.057,.044,.409],m.leather,dark,.016)
      }
      rod([x-.4,1.098,z+.105],[x+.4,1.098,z+.105],.021,steel,metalTint)
      box([x,.863,z+.143],[.589,.252,.043],m.leather,0x133033,.021,[.105,0,0])
      box([x,.965,z+.174],[.589,.013,.023],steel,0x826c51)
      const variant=i*2+(s>0?1:0)
      if([0,1,2,4,5,7].includes(variant)){
        const id=[0,1,2,4,5,7].indexOf(variant)
        const person=actor(id,true,simple)
        passengers[id]=person
        person.model.position.set(x+(id%2?.048:-.065),0,z-.129)
        sit(person,.53)
        person.neck.rotation.x=-.15
        person.chest.rotation.x=-.19
        scene.add(person.model)
        box([x,.643,z-.417],[.212,.01,.129],m.cloth,0xf4d3a3,0,[.16,0,0])
        ball([x,.653,z-.418],[.014,.007,.014],m.leather,0xb11712)
      }
    }
  }
  // Rear wall and escape hatch.
  box([0,.426,5.806],[2.86,.9,.111],steel,body)
  box([0,2.106,5.806],[2.86,.315,.111],steel,body)
  plane([0,1.405,5.813],[2.82,1.137],m.side,0xffffff,[0,PI,0])
  for(const x of [-1.346,-.384,.384,1.346])
    box([x,1.415,5.787],[.107,1.13,.139],steel,body)
  for(const y of [.885,1.916])box([0,y,5.754],[2.797,.039,.07],steel,dark)
  const rearSign=basic(paint(512,76,c=>{
    c.fillStyle='#560d0a';c.fillRect(0,0,512,76)
    c.fillStyle='#ffb695';c.font='bold 44px sans-serif';c.textAlign='center'
    c.fillText('CỬA THOÁT HIỂM',256,55)
  }))
  plane([0,2.065,5.737],[.849,.126],rearSign,0xffffff,[0,PI,0])
  for(const z of [-1.51,.614,2.74,4.868]){
    box([0,2.208,z],[.85,.096,.191],steel,metalTint,.027)
    box([0,2.16,z],[.774,.024,.129],m.leather,dark)
    if(z===.614||z===4.868)continue
    for(const dz of [-.036,.036])
      rod([-.361,2.139,z+dz],[.361,2.139,z+dz],.022,m.lamp,0xe6ffff)
    glow(scene,m.glow,[0,2.081,z],0x65fff3,1.54,.215)
  }
  finish()
  return passengers
}
