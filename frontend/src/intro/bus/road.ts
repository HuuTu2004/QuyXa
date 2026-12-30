import * as T from 'three'
import {basic, paint, grain, type BusMaterials} from './materials.ts'
import {batch, glow, sides} from './geometry.ts'
import {rand as seeded,kit,flat,batch as combine} from '../../graphics/craft.ts'

const {PI}=Math
export function highway(scene:T.Object3D,m:BusMaterials,repeatLandmark=false) {
  const {box,finish}=batch(scene)
  const roadMap=paint(512,512,(c,w,h,r)=>{
    c.fillStyle='#192f32';c.fillRect(0,0,w,h)
    for(let i=0;i<25000;i++){
      c.fillStyle=i%3?'#00060a24':'#27727536'
      c.fillRect(r()*w,r()*h,r()*8,r()*2)
    }
    for(const x of [54,458]){c.fillStyle='#659694';c.fillRect(x,0,5,h)}
    for(const x of [131,167,341,379]){
      for(let i=0;i<390;i++){
        c.fillStyle='#73d3c444';c.fillRect(x+r()*18,r()*512,r()*4,1)
      }
    }
    for(const x of [191,205]){
      c.fillStyle='#aac6ab';c.fillRect(x,0,5,h)
    }
    c.fillStyle='#b6d9d2';c.fillRect(358,68,6,160)
    grain(c,w,h,r,49000)
  })
  roadMap.wrapT=T.RepeatWrapping;roadMap.repeat.y=10
  const road=new T.Mesh(new T.PlaneGeometry(12,80),basic(roadMap,{vertexColors:false}))
  road.rotation.x=-PI/2;road.position.set(0,-.77,0);scene.add(road)
  const beams=new T.MeshBasicMaterial({
    map:m.glow,color:0x80f2dd,opacity:.25,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending
  })
  for(const s of sides){
    const beam=new T.Mesh(new T.PlaneGeometry(5.8,19),beams)
    beam.position.set(s*1.3,-.761,-9.2)
    beam.rotation.x=-PI/2
    scene.add(beam)
  }
  const horizon=new T.Mesh(new T.SphereGeometry(25,28,18),new T.ShaderMaterial({
    side:T.BackSide,vertexShader:`
      varying vec3 pos;
      void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
    `,
    fragmentShader:`
      varying vec3 pos;
      void main(){
        vec3 d=normalize(pos);
        float glow=pow(abs(d.z),14.0)*exp(-abs(d.y)*7.2);
        vec3 color=mix(vec3(.0015,.005,.008),vec3(.016,.11,.12),exp(-abs(d.y)*6.));
        gl_FragColor=vec4(color+vec3(.032,.16,.152)*glow,1.);
        #include <colorspace_fragment>
      }`
  }))
  horizon.position.y=1.05
  horizon.renderOrder=1
  scene.add(horizon)
  for(const s of sides) {
    box([s*4.96,-.224,0],[.092,.32,80],m.metal,0x9ab4ab)
    box([s*4.96,-.038,0],[.134,.054,80],m.unlit,0x4a7772)
    box([s*4.92,-.239,0],[.054,.045,80],m.unlit,0x263e3f)
  }
  finish()
  const stripe=paint(160,200,c=>{
    c.fillStyle='#c2beb2';c.fillRect(0,0,160,200)
    c.fillStyle='#d82317';c.fillRect(0,0,160,72)
    c.fillStyle='#f0ddd4';c.font='bold 44px sans-serif';c.textAlign='center';c.fillText('KM',80,52)
    c.fillStyle='#141614';c.font='bold 92px sans-serif';c.fillText('07',80,163)
    c.strokeStyle='#483b32';c.lineWidth=5;c.beginPath();c.moveTo(158,58);c.lineTo(118,98);c.lineTo(135,117);c.lineTo(101,152);c.stroke()
  })
  const scenery=new T.Group()
  const ext=batch(scenery)
  for(const s of sides){
    for(let i=0;i<4;i++){
      const z=i*4
      ext.box([s*5.02,-.42,z],[.133,.719,.121],m.unlit,0x0c2224)
      ext.box([s*4.9,.022,z],[.089,.147,.14],m.unlit,0xf44827)
    }
    const x=s*5.35,z=s<0?0:8
    ext.rod([x,-.78,z],[x,4.66,z],.073,m.unlit,0x0b191c)
    ext.rod([x,4.64,z],[x-s*1.56,4.93,z],.045,m.unlit,0x0b191c)
    ext.box([x-s*1.53,4.89,z],[.84,.12,.28],m.unlit,0x437272)
    ext.box([x-s*1.53,4.82,z],[.77,.024,.268],m.unlit,0xbaffef)
    ext.box([x,.783,z],[.179,.392,.202],m.unlit,0xff300e)
    glow(scenery,m.glow,[x-s*.115,.84,z],0xff240f,2.4,.76)
  }
  const landmark=new T.Group()
  const marker=repeatLandmark?batch(landmark):ext
  marker.rod([4.46,-.77,3],[4.46,.76,3],.054,m.unlit,0x2b4b4a)
  marker.plane([4.44,.735,3],[.71,.879],basic(stripe),0xb6cfca,[0,-.42,0])
  if(repeatLandmark){marker.finish();scene.add(landmark)}
  const rand=seeded(741)
  for(let j=0;j<53;j++){
    const x=(7+rand()*9)*(j%2?-1:1),z=rand()*16
    const y=2+rand()*5,t=rand()*.19+.073
    ext.rod([x,-1,z],[x+rand()*.57,y,z],t,m.unlit,0x041312,t*.3,5)
    for(let k=0;k<3;k++)ext.rod([x,y*.53+rand()*2,z],[x+rand()*4-2,y+rand()*2,z+rand()*2],t*.42,m.unlit,0x051315,.02,4)
  }
  ext.finish()
  const moving=new T.Group()
  for(let i=-3;i<=2;i++){
    const g=scenery.clone()
    g.position.z=i*16;moving.add(g)
  }
  scene.add(moving)
  return (t:number)=>{
    const distance=t*15.5
    roadMap.offset.y=distance/8
    moving.position.z=distance%16
    if(repeatLandmark){
      landmark.position.z=(distance+7)%61-40
      landmark.visible=landmark.position.z<9
    }
  }
}

export function destination(scene:T.Scene){
  const gate=new T.Group()
  scene.add(gate)
  const m=flat(0x080f12),trim=flat(0x152022),amber=flat(0xff4021)
  const {box,rod,ball,panel}=kit(gate)
  const name=flat(0xffc97f,paint(512,142,(c,w,h)=>{
    c.fillStyle='#1e0f09';c.fillRect(0,0,w,h)
    c.fillStyle='#ffceb0';c.font='bold 94px Georgia,serif';c.textAlign='center';c.fillText('QUỶ XÁ',256,101)
  }))
  for(const s of sides){
    box(m,3*s,2.28,0,.679,5.88,.64)
    box(trim,3*s,4.84,0,.914,.116,.94)
    box(m,s*5.86,3.165,-3.3,6.9,8,1)
    box(m,s*6,6.526,-3.3,7.5,2.452,1).rotation.z=s*.11
    for(let j=0;j<16;j++)rod(m,[s*(3.42+j*.24),-.8,0],[s*(3.42+j*.24),3.31,0],.041)
    for(let j=0;j<3;j++)box(m,s*5.66,.169+j*1.18,0,4.796,.093,.143)
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)box(trim,s*(3.66+i*1.62),1.53+2.71*j,-2.711,.948,1.85,.04)
    ball(amber,3*s,3.197,.425,.236,.359,.276)
  }
  box(m,0,3.387,-4,6.8,8.47,1)
  for(let i=-4;i<=4;i++)box(trim,i*.852,4.52,-3.44,.62,1.548,.21)
  box(m,0,4.35,0,5.637,.377,.4)
  box(trim,0,4.356,.162,3.08,.918,.24)
  panel(name,0,4.356,.291,2.92,.81)
  box(trim,0,1.205,-3.229,2.91,4.24,.21)
  for(let s of sides)box(amber,s*.053,1.205,-3.061,.021,4.17,.089)
  combine(gate)
  return (z:number)=>{gate.visible=z>-23;gate.position.z=z}
}
