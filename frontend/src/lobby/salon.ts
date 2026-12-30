import * as T from 'three'
import {kit,batch,rand,lit,flat} from '../graphics/craft.ts'
import {radial,canvasMap} from '../graphics/textures.ts'
import {runner} from './decor.ts'
import {lobbyY} from './arrivals.ts'
import {hall} from './movement.ts'
import type {Mansion} from './manor.ts'
import type {HorrorSound} from '../audio/sound.ts'

const {sin,cos,PI}=Math

export function salon({scene,materials:m}:Mansion,sound:HorrorSound,simple=false){
  const {group,box,ball,rod,mesh,put,floor}=kit(scene,simple)
  const {brazier,sofa:centre,sofaLeft,sofaRight,bookshelf}=hall.fixtures
  const root=group(brazier.x,lobbyY,brazier.z)
  const room=group(0,0,0,root)
  const {brass,patina,black,shadow}=m
  const rng=rand(717)
  const leather=lit(0x673532,null,{specular:0x613933,shininess:18})
  const piping=lit(0x3a1d1c)
  const carpet=lit(0xe4c5a8,runner(),{specular:0x111010})
  floor(carpet,0,.023,0,4.36,3.66,room)
  for(const side of [0,-1,1]){
    const seat=side===0?centre:side<0?sofaLeft:sofaRight
    const sofa=group(seat.x-brazier.x,0,seat.z-brazier.z,room)
    sofa.rotation.y=-side*PI/2
    const width=(side?seat.depth:seat.width)-.08
    floor(shadow,0,.029,0,width*1.24,1.48,sofa)
    box(black,0,.184,0,width,.162,.8,.024,sofa)
    box(patina,0,.218,.386,width,.028,.061,0,sofa)
    box(leather,0,.636,-.301,width,.814,.23,.097,sofa).rotation.x=-.081
    box(black,0,1.04,-.333,width,.075,.099,.029,sofa)
    for(const s of [-1,1]){
      for(const edge of [-1,1]){
        rod(black,[s*(width/2-.136),.027,edge*.289],[s*(width/2-.148),.177,edge*.275],.052,.079,sofa)
      }
      box(leather,s*(width/2-.084),.44,.02,.23,.537,.817,.08,sofa)
      rod(piping,[s*(width/2-.084),.668,.411],[s*(width/2-.084),.69,-.264],.129,.146,sofa)
      ball(patina,s*(width/2-.084),.666,.429,.071,.071,.024,sofa)
    }
    for(const i of [-1,0,1]){
      box(leather,i*.637,.357,.046,.636,.197,.743,.068,sofa)
      box(piping,i*.637,.343,.409,.589,.018,.016,0,sofa)
    }
    for(let j=0;j<3;j++)for(let k=-5;k<=5;k++){
      const x=k*.166+(j===1?.072:0),y=.542+j*.191
      ball(patina,x,y,-.168,.012,.012,.012,sofa)
      for(const s of [-1,1])box(piping,x,y,-.178,.104,.006,.008,0,sofa).rotation.z=s*.77
    }
  }

  // Bookshelves on the left, including the return along the far wall.
  const spines=[0x5b2e27,0x514333,0x264044,0x442127,0x694e36,0x36392f].map(c=>lit(c))
  const books=lit(0xffffff,null,{vertexColors:true})
  // Omit the bottom and rear faces behind the shelf's own geometry. One
  // vertex-colored material lets each bay draw all its book covers together.
  const covers=simple?spines.map(({color})=>{
    const geometry=new T.BoxGeometry(1,1,1)
    const sides=geometry.index!.array
    geometry.setIndex([...sides.slice(0,18),...sides.slice(24,30)])
    geometry.clearGroups()
    const colors=new Float32Array(geometry.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)color.toArray(colors,i)
    geometry.setAttribute('color',new T.BufferAttribute(colors,3))
    return geometry
  }):null
  for(let bay=0;bay<4;bay++){
    const shelf=group(bookshelf.x-brazier.x-.069,0,bookshelf.z-brazier.z+(bay-1.5)*1.45,simple?root:room)
    shelf.rotation.y=PI/2
    box(black,0,1.95,-.114,1.5,3.9,.24,0,shelf)
    for(const s of [-1,1]){
      box(black,s*.714,1.95,.139,.078,3.96,.412,0,shelf)
      box(patina,s*.714,1.95,.351,.02,3.81,.024,0,shelf)
    }
    for(let row=0;row<8;row++){
      const y=.18+.514*row
      box(black,0,y,.134,1.53,.062,.459,0,shelf)
      box(patina,0,y+.029,.351,1.41,.011,.025,0,shelf)
      if(row===7)break
      for(let a=-.658;a<.56;){
        const w=.044+rng()*.071,height=.24+rng()*.184,z=.212+rng()*.079
        const index=Math.floor(rng()*spines.length),x=a+w/2,centre=y+.031+height/2
        if(covers)mesh(covers[index],books,x,centre,z-.122,shelf).scale.set(w,height,.244)
        else box(spines[index],x,centre,z-.122,w,height,.244,0,shelf)
        for(const v of [.077,height-.04]){
          if(simple)mesh(new T.PlaneGeometry(w*.87,.012),patina,a+w/2,y+.027+v,z+.0075,shelf)
          else box(patina,a+w/2,y+.027+v,z+.003,w*.87,.012,.009,0,shelf)
        }
        a+=w+.006
      }
    }
    box(black,0,3.91,.17,1.6,.16,.49,0,shelf)
    if(simple)batch(shelf)
  }

  // Open brass fire bowl. The coals, flame bodies and embers share one origin.
  floor(shadow,0,.036,0,1.72,1.61,room)
  const profile=[[.21,.063],[.292,.094],[.208,.147],[.217,.185],[.415,.243],[.481,.42],[.49,.444],[.463,.463],[.432,.446],[.359,.29],[.041,.17]]
  const bowlSegments=simple?24:36
  mesh(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),bowlSegments),patina,0,0,0,room)
  for(const [radius,y] of [[.29,.093],[.461,.37],[.487,.433]]){
    mesh(new T.TorusGeometry(radius,.017,simple?5:6,bowlSegments),brass,0,y,0,room).rotation.x=PI/2
  }
  for(let i=0;i<24;i++){
    const a=i*PI/12
    box(black,.45*sin(a),.327,.45*cos(a),.047,.051,.049,0,room).rotation.y=a
  }
  const carbon=lit(0x32190b,null,{emissive:0x450d00})
  const coal=flat(0xee4214)
  for(let k=0;k<46;k++){
    const a=rng()*PI*2,r=.388*rng()
    mesh(new T.DodecahedronGeometry(.046+rng()*.073),k%4?carbon:coal,r*cos(a),.422+rng()*.026,r*sin(a),room)
  }
  batch(room)
  const flame=canvasMap(128,256,(c,w,h)=>{
    for(let i=0;i<25;i++){
      c.fillStyle=i<5?'#ff480670':i<13?'#ff821524':'#ffda924a'
      const x=w*(.41+.18*rng()),d=(w*.41)*(1-i*.035),end=h*(.07+.027*i)
      c.beginPath()
      c.moveTo(x-d,h*.84)
      c.bezierCurveTo(x-d*.93,h*.49,x+d,h*.5,x-d*.21,end)
      c.bezierCurveTo(x+d*.37,end+h*.22,x+d,h*.54,x+d,h*.83)
      c.quadraticCurveTo(x,h*1.08,x-d,h*.84);c.fill()
    }
  })
  const blaze=flat(0xffd694,flame,{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending})
  const flames=Array.from({length:16},(_,i)=>{
    const a=i*2.4,r=.308*rng(),height=.241+.346*rng()
    return {a,x:r*cos(a),z:r*sin(a),width:.211+rng()*.19,height}
  })
  const flameMesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),blaze,flames.length)
  flameMesh.boundingSphere=new T.Sphere(new T.Vector3(0,.7,0),1)
  flameMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(flameMesh)
  const flameTransform=new T.Object3D()
  const flare=put(new T.Sprite(new T.SpriteMaterial({color:0xff7028,transparent:true,blending:T.AdditiveBlending,
    map:radial([[0,'#fffe'],[.19,'#fff7'],[1,'#fff0']]),depthWrite:false})),0,.68,.24,root)
  flare.scale.set(2.41,1.74,1)
  const fire=put(new T.PointLight(0xff9346,6,5.27),0,.84,.01,root)
  const sparks=new T.BufferGeometry()
  const v=new Float32Array(132)
  const positions=new T.BufferAttribute(v,3)
  sparks.setAttribute('position',positions)
  put(new T.Points(sparks,new T.PointsMaterial({color:0xffb659,size:.014,transparent:true,opacity:.86})),0,.529,0,root)
  let nextPop=.47,lastAnimation=-1
  return (time:number,z:number,still:boolean)=>{
    root.visible=z>19
    if(!root.visible)return
    const t=still?0:time
    if(t!==lastAnimation){
      lastAnimation=t
      const shimmer=.65*sin(t*13)+.35*sin(t*24)
      fire.intensity=5.1+.54*shimmer
      flare.material.opacity=.42+.061*shimmer
      for(let i=0;i<flames.length;i++){
        const {a,x,z,width,height}=flames[i]
        const h=height*(.94+.225*sin(t*9+i)+.19*sin(16*t+i*1.19))
        flameTransform.position.set(x,.43+h*.41,z)
        flameTransform.rotation.set(0,a,.19*sin(4*t+i))
        flameTransform.scale.set(width,h,1)
        flameTransform.updateMatrix()
        flameMesh.setMatrixAt(i,flameTransform.matrix)
      }
      flameMesh.instanceMatrix.needsUpdate=true
      for(let i=0;i<v.length;i+=3){
        v[i]=.29*sin(i*2+t*1.18)
        v[i+1]=1.067*((i*.173+t*(.35+.17*sin(i)))%1)
        v[i+2]=.22*cos(i*4.81+t)
      }
      positions.needsUpdate=true
    }
    if(sound.active&&time>=nextPop&&z>=25.25){
      nextPop=time+.09+rng()**2*.87
      const out=sound.at((rng()-.5)*.39,.32,sound.active.mix)
      sound.layer(out,0,.031,.026+rng()*.041,2800+rng()*950,540,'bandpass')
      sound.layer(out,.014,.123,.023,1196,133,'lowpass')
    }
  }
}
