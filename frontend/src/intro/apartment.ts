import * as T from 'three'
import {canvasMap,distress,radial,reflection} from '../graphics/textures.ts'
import {kit,rand,lit,flat,step,batch} from '../graphics/craft.ts'

const {PI,sin,cos}=Math
function upholstery(){
  const rng=rand(65)
  return canvasMap(512,512,(c,w,h)=>{
    c.fillStyle='#98463b';c.fillRect(0,0,w,h)
    for(let i=0;i<1550;i++){
      const x=rng()*w,y=rng()*h,r=2+32*rng()**3
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,i%3?'#30110e55':'#e7986833');g.addColorStop(1,'#16030300')
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
      if(i%2){
        c.beginPath();c.moveTo(x,y);c.lineTo(x+10*rng(),y-9*rng())
        c.lineTo(x+14*rng(),y-10*rng())
        c.strokeStyle='#21090736';c.stroke()
      }
    }
    distress(c,w,h,26000)
    for(let j=0;j<4;j++){
      const g=c.createLinearGradient(0,0,0,40)
      g.addColorStop(0,'#130504b8');g.addColorStop(1,'#19060500')
      c.fillStyle=g;c.fillRect(0,0,w,42)
      c.translate(512,0);c.rotate(PI/2)
    }
  })
}
export function plaster(){
  const rng=rand(80)
  return canvasMap(512,512,(c,w,h)=>{
    c.fillStyle='#84796a';c.fillRect(0,0,w,h)
    for(let j=0;j<8;j++)for(let i=0;i<5;i++){
      c.save();c.translate((i+.5)*102,(j+.5)*64)
      c.strokeStyle='#433d33a2';c.lineWidth=1.7
      for(let s of [-1,1]){
        c.beginPath();c.moveTo(0,-31);c.bezierCurveTo(s*8,-2,s*49,-17,0,31);c.stroke()
        c.beginPath();c.ellipse(s*6,1,3.4,10,s*-.45,0,2*PI);c.stroke()
      }
      c.restore()
    }
    for(let i=0;i<390;i++){
      const x=rng()*w,y=i%3?rng()**5*h:rng()*h,r=rng()**3*80+4
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,i%3?'#130f0b80':'#220e0555');g.addColorStop(1,'#130a0000')
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,r*2)
      if(i%4)c.fillRect(x,y,rng()*4,rng()*122)
    }
    for(let i=0;i<10;i++){
      c.strokeStyle='#18110f9e';c.lineWidth=rng()*1.6
      c.beginPath()
      let x=rng()*w,y=rng()*180
      c.moveTo(x,y)
      for(let j=0;j<22;j++)c.lineTo(x+=rng()*16-8,y+=rng()*7)
      c.stroke()
    }
    distress(c,w,h,25000)
  })
}
function textile(){
  return canvasMap(512,512,(c,w,h)=>{
    c.fillStyle='#676057';c.fillRect(0,0,w,h)
    for(let i=0;i<w;i+=3){
      c.fillStyle='#281a0c5c';c.fillRect(i,0,1,h)
      c.fillStyle='#ddd3b22f';c.fillRect(0,i,w,1)
    }
    for(let i=0;i<4;i++){
      c.fillStyle='#2d1113b9';c.fillRect(12,12,w-24,52)
      c.strokeStyle='#aa865d';c.lineWidth=2
      for(let x=17;x<w-17;x+=21){
        c.beginPath();c.moveTo(x,16);c.lineTo(x+10,36);c.lineTo(x,57);c.lineTo(x-10,36);c.closePath();c.stroke()
      }
      c.translate(512,0);c.rotate(PI/2)
    }
    c.translate(w/2,h/2)
    for(let j=0;j<18;j++){
      c.rotate(PI/9);c.beginPath();c.ellipse(0,75,17,101,0,0,2*PI)
      c.fillStyle='#54151143';c.fill();c.stroke()
    }
    c.setTransform(1,0,0,1,0,0)
    distress(c,w,h,35000)
  })
}

export function furnishApartment(scene:T.Scene,room:T.Object3D,wood:T.Material,iron:T.Material,brass:T.Material){
  const {box,rod,ball,pipe,panel,mesh,floor,group}=kit(room)
  const rng=rand(456)
  const leatherMap=upholstery()
  const leather=lit(0xf3d1bc,leatherMap,{specular:0x573724,shininess:17,bumpMap:leatherMap,bumpScale:.003})
  const welt=lit(0x5b291c),rug=lit(0xc0a299,textile())
  const shade=flat(0x070101,radial([[0,'#000f'],[.68,'#000c'],[1,'#0000']]),{transparent:true,depthWrite:false})
  floor(shade,1.45,.013,2.52,2.1,3.68)
  floor(shade,0,.014,.1,3.39,2.34)
  floor(rug,-.3,.012,2.14,2.4,2.77)
  for(const s of [-1,1]){
    box(wood,s*2.108,.11,1.5,.06,.23,5.16)
    box(wood,s*2.08,2.93,1.5,.145,.16,5.22)
    box(brass,s*2.04,2.826,1.5,.065,.013,5.22)
    box(iron,s*1.6,1.16,3.98,1.27,.083,.072)
    box(wood,s*1.64,.105,3.98,1.33,.21,.085)
    box(wood,s*1.56,.107,-1.03,1.29,.22,.089)
    for(let z of [1.39,3.67])rod(wood,[1.59+s*.41,.02,z],[1.59+s*.41,.213,z],.056,.079)
  }
  // Tufted sofa running along the east wall. A continuous deformed back picks up the lamplight.
  box(wood,1.601,.21,2.56,1.072,.23,2.56,.051)
  box(leather,1.986,.68,2.56,.26,.97,2.49,.098)
  const back=new T.PlaneGeometry(2.24,.711,112,49)
  const pos=back.attributes.position
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=pos.getY(i)
    const a=PI*(u/.34+v/.22),b=PI*(u/.34-v/.22)
    const fold=Math.abs(sin(a)*sin(b))**.32
    pos.setZ(i,.087*fold+.007*sin(138*u+sin(39*v))*(1-fold))
  }
  back.computeVertexNormals()
  mesh(back,leather,1.863,.81,2.55).rotation.y=-PI/2
  for(let i=-1;i<=1;i++){
    for(let j=-3;j<=3;j++)ball(brass,1.835,.81+i*.22,2.55+j*.34,.028,.024,.024)
    box(leather,1.465,.387,2.56+i*.726,.916,.218,.72,.085)
    for(const y of [.33,.457])pipe(welt,[[1.09,y,2.211+i*.726],[1.023,y,2.248+i*.726],[1.02,y,2.54+i*.726],[1.023,y,2.87+i*.726],[1.09,y,2.91+i*.726]],.005)
  }
  for(const z of [1.358,3.753]){
    box(leather,1.51,.481,z,.994,.564,.273,.11)
    rod(leather,[1.012,.763,z],[1.996,.763,z],.138)
    for(let k=0;k<20;k++)ball(brass,.997,.763+.113*sin(k*PI/10),z+.113*cos(k*PI/10),.013,.013,.013)
  }
  box(rug,1.411,.575,3.438,.69,.197,.444,.099).rotation.set(-.16,.084,.07)
  // Floor lamp with a pleated cloth shade and its own small pool of warm light.
  const light=new T.PointLight(0xff9b56,1.5,3.49)
  scene.add(light);light.position.set(1.275,1.254,1.02)
  rod(brass,[1.43,0,.953],[1.43,1.62,.953],.018)
  rod(iron,[1.43,0,.953],[1.43,.062,.953],.18,.14)
  const shadeGeo=new T.CylinderGeometry(.133,.238,.326,84,1,true)
  const verts=shadeGeo.attributes.position
  for(let i=0;i<verts.count;i+=2){
    verts.setX(i,verts.getX(i)*1.059);verts.setZ(i,verts.getZ(i)*1.059)
  }
  shadeGeo.computeVertexNormals()
  const silk=lit(0xeecb8a,textile(),{emissive:0xff6e1a,emissiveIntensity:.47,side:T.DoubleSide})
  mesh(shadeGeo,silk,1.43,1.47,.953)
  for(const [y,r] of [[1.31,.249],[1.634,.143]])rod(iron,[1.43,y,.953],[1.43,y+.013,.953],r)
  const glow=new T.Sprite(new T.SpriteMaterial({map:radial([[0,'#fff9'],[.4,'#ff962337'],[1,'#f32e0000']]),transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  glow.position.set(1.41,1.5,1.01);glow.scale.setScalar(1.34);scene.add(glow)
  const portrait=flat(0xd5af86,canvasMap(256,352,(c,w,h)=>{
    c.fillStyle='#654330';c.fillRect(0,0,w,h)
    for(let i=0;i<3;i++){
      const x=58+i*65,y=i===1?195:123
      c.fillStyle='#161313';c.beginPath();c.ellipse(x,y+146,54,115,0,0,2*PI);c.fill()
      c.beginPath();c.ellipse(x,y,32,49,0,0,2*PI);c.fill()
      c.fillStyle='#997d64';c.beginPath();c.ellipse(x,y+9,24,36,0,0,2*PI);c.fill()
      c.fillStyle='#2e0204'
      for(let k=0;k<23;k++)c.fillRect(x-26+rng()*9,y-8+15*rng(),45+rng()*21,3*rng())
    }
    distress(c,w,h,17000)
  }))
  for(const [z,y,s] of [[2.4,1.96,-1],[3.32,1.69,1],[1.42,1.95,1]]){
    const frame=group(s*2.084,y,z)
    frame.rotation.y=-s*PI/2;frame.rotation.z=.11*sin(z*5)
    box(wood,0,0,0,.703,.81,.068,.01,frame)
    box(brass,0,0,.038,.58,.71,.017,0,frame)
    panel(portrait,0,0,.052,.544,.667,frame)
  }
  // Curtains and a wall clock frozen one minute before midnight.
  const velvet=lit(0x72362d,leatherMap,{side:T.DoubleSide})
  rod(brass,[-1.54,2.734,-.85],[1.54,2.734,-.85],.019)
  for(const side of [-1,1]){
    const g=new T.PlaneGeometry(.56,2.01,60,23)
    const v=g.attributes.position
    for(let i=0;i<v.count;i++){
      const u=v.getX(i),y=v.getY(i)
      v.setXYZ(i,u*(.72+.6*y*y)+side*(.09-.16*y*y),y+.027*sin(u*32),.066*cos(u*67)+.032*sin(y*6+u*11))
    }
    g.computeVertexNormals()
    mesh(g,velvet,side*1.132,1.728,-.82)
  }
  const clock=flat(0x796751,canvasMap(384,384,(c,w,h)=>{
    c.fillStyle='#bbb29c';c.fillRect(0,0,w,h)
    c.translate(192,192);c.fillStyle='#1c160d';c.font='bold 37px serif';c.textAlign='center'
    for(let i=0;i<60;i++){
      const a=i*PI/30;c.save();c.rotate(a);c.fillRect(-2,-181,4,i%5===0?20:9);c.restore()
      if(i%5===0)c.fillText(String(i/5||12),sin(a)*134,12-cos(a)*134)
    }
    c.rotate(-.115);c.fillRect(-4,-148,8,166);c.rotate(.11);c.fillRect(-6,-111,12,110)
    c.setTransform(1,0,0,1,0,0);distress(c,w,h,6400)
  }))
  rod(iron,[-1.777,2.162,-1.01],[-1.777,2.162,-.934],.268)
  mesh(new T.CircleGeometry(.235,44),clock,-1.777,2.162,-.93)
  const sheen=flat(0x77b2b6,reflection(),{transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.29})
  floor(sheen,.31,.019,1.1,1.61,2.11)
  const dust=new T.BufferGeometry()
  dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1110},(_,i)=>i%3===0?rng()*4-2:i%3===1?rng()*3:rng()*4-.6),3))
  const motes=new T.Points(dust,new T.PointsMaterial({size:.008,color:0xe7c28d,transparent:true,opacity:.37}))
  scene.add(motes)
  const rim=new T.PointLight(0x68bdc9,.881,3.11)
  rim.position.set(.346,1.716,2.28);scene.add(rim)
  const legs=createLegs(scene)
  return (t:number,sit:number,passing:number)=>{
    legs(sit)
    light.intensity=(1.6+.046*sin(9*t))*(1-passing*.78)
    silk.emissiveIntensity=.41*(1-passing*.82)
    glow.material.opacity=.68*(1-passing*.76)
    motes.position.set(.07*sin(t*.62),.15*cos(t*.43),.14*sin(t*.51))
  }
}

function createLegs(scene:T.Scene){
  const pants=lit(0x6f7374,textile(),{specular:0x151620}),sock=lit(0xb0a48c)
  const {group,rod,ball}=kit(scene)
  const feet=[-1,1].map(s=>{
    const hip=group(1.412+s*.105,.6,2.989)
    rod(pants,[0,-.073,.442],[0,.047,-.472],.139,.098,hip)
    ball(pants,0,.047,-.47,.092,.102,.095,hip)
    const knee=group(0,.047,-.47,hip)
    rod(pants,[0,0,0],[0,-.109,-.457],.09,.061,knee)
    for(let i=1;i<=8;i++){
      const p=i*.02
      ball(pants,0,-.23*p,-p,.093-i*.001,.094-i*.001,.041,knee).rotation.x=-.26
    }
    const foot=group(0,-.108,-.45,knee)
    ball(sock,0,.054,-.031,.057,.125,.062,foot)
    ball(sock,0,.158,-.045,.052,.063,.067,foot)
    foot.rotation.z=-s*.24
    batch(foot)
    return {hip,knee,s}
  })
  return (sit:number)=>{
    for(const {hip,knee,s} of feet){
      const bend=step(sit,.05,.63)
      hip.visible=sit<.78
      hip.rotation.y=1.45*bend
      hip.rotation.x=-.254*bend
      hip.position.set(1.408+.1*s-.49*bend,.609+.227*step(sit,.56,.84),2.994-.29*bend)
      knee.rotation.x=-1.021*step(sit,.32,.8)
    }
  }
}
