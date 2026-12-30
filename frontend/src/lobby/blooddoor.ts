import {hall} from './movement.ts'
import {kit,batch,lit,flat} from '../graphics/craft.ts'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {canvasMap, radial, charm, distress, glass, reflection} from '../graphics/textures.ts'

import {gallery} from './gallery.ts'
import {threshold} from './threshold.ts'

const pi = Math.PI

function randomRange(){
  let seed=7417
  return (a:number,b:number)=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return a+(b-a)*seed/4294967296
  }
}

function grain(rand:ReturnType<typeof randomRange>,floor = false) {
  return canvasMap(512, 1024, (c,w,h) => {
    c.fillStyle = '#b6b1a9'
    c.fillRect(0,0,w,h)
    for (let i=0; i<6400; i++) {
      c.fillStyle = rand(0,1)<.52 ? '#311e1333' : '#fff0de14'
      c.fillRect(rand(0,w),rand(-120,h),rand(.5,4),rand(1,310))
    }
    if (floor) {
      for (let x=0; x<w; x+=64) {
        c.fillStyle = 'rgba(6,4,3,'+rand(.05,.45)+')'
        c.fillRect(x,0,64,h)
        c.fillStyle='#231814'
        c.fillRect(x,0,2,h)
        c.fillRect(x,rand(0,h),64,3)
        c.fillStyle='#ede2ce'
        c.fillRect(x+2,0,1,h)
      }
    }
    distress(c,w,h,19500)
  })
}

function wallpaper(rand:ReturnType<typeof randomRange>) {
  return canvasMap(384,768,(c,w,h)=>{
    c.fillStyle='#8b8576'
    c.fillRect(0,0,w,h)
    for(let y=0; y<=h; y+=96) for(let x=(y%192?96:0); x<=w; x+=192) {
      c.save()
      c.translate(x,y)
      c.strokeStyle='#261e1559'
      c.lineWidth=3
      for(let i=0;i<8;i++){
        c.rotate(pi/4)
        c.beginPath()
        c.ellipse(0,26,9,23,0,0,pi*2)
        c.stroke()
        c.beginPath()
        c.moveTo(0,37)
        c.bezierCurveTo(37,97,-48,58,-21,50)
        c.stroke()
      }
      c.restore()
    }
    for(let i=0;i<520;i++){
      c.fillStyle='#150e080e'
      c.fillRect(rand(0,w),rand(-220,h),rand(0,23),rand(0,320))
    }
    distress(c,w,h,37500)
  })
}

function blood(rand:ReturnType<typeof randomRange>) {
  return canvasMap(512,768,(c,w,h)=>{
    for(let i=0;i<76;i++){
      const x=rand(6,w-6),y=rand(0,80)
      const length=rand(0,1)**2*(h-110)+25
      const thick=rand(1,7)
      c.fillStyle=rand(0,1)<.6?'#6a0001':'#310003'
      c.beginPath()
      c.moveTo(x-2*thick,y)
      c.lineTo(x+2*thick,y)
      c.lineTo(x+thick*.36,y+length)
      c.lineTo(x-thick*.7,y+length)
      c.fill()
      c.beginPath()
      c.ellipse(x,y+length,thick,thick*1.8,0,0,2*pi)
      c.fill()
      c.fillStyle='#fb605744'
      c.fillRect(x-thick*.45,y,1,length)
    }
    for(let i=0;i<1700;i++){
      c.fillStyle=rand(0,1)<.5?'#550003':'#390000'
      c.beginPath()
      c.ellipse(rand(0,w),rand(0,1)**3*h,rand(1,3),rand(2,7),0,0,pi*2)
      c.fill()
    }
  })
}

function inscription(rand:ReturnType<typeof randomRange>) {
  return canvasMap(1536,384,(c,w,h)=>{
    const lines=['CHĂM SÓC NGƯỜI GIÀ LIỆT GIƯỜNG','TRONG NĂM NGÀY']
    c.textAlign='center'
    c.font='bold 85px Georgia, "Times New Roman", serif'
    const gradient=c.createLinearGradient(0,85,0,258)
    gradient.addColorStop(0,'#ff3325')
    gradient.addColorStop(.5,'#fff2c1')
    gradient.addColorStop(1,'#ff4833')
    c.shadowColor='#ec0800'
    c.shadowBlur=13
    c.fillStyle=gradient
    for(let n=0;n<2;n++)lines.forEach((line,j)=>c.fillText(line,w/2,148+j*117,1464))
    c.shadowBlur=0
    c.fillStyle='#ffe4c0'
    lines.forEach((line,j)=>c.fillText(line,w/2,148+j*117,1464))
    const pixels=c.getImageData(0,0,w,h).data
    for(let i=0;i<260;i++){
      let x=Math.floor(rand(65,w-65))
      for(let y=260;y>150;y--){
        if(pixels[(y*w+x)*4+1]<44)continue
        c.fillStyle='#ff372587'
        c.fillRect(x,y,rand(.5,3),rand(0,1)**4*97)
        break
      }
    }
    c.globalCompositeOperation='source-atop'
    distress(c,w,h,25000)
  })
}

export function createBloodDoor(software=false) {
  const rand=randomRange()
  const hinges:T.Group[]=[]
  const scene=new T.Scene()
  scene.background=new T.Color(0x09090c)
  scene.fog=new T.FogExp2(0x071014,.068)
  const wood=grain(rand), parquet=grain(rand,true), wall=wallpaper(rand)
  parquet.wrapS=parquet.wrapT=wall.wrapS=wall.wrapT=T.RepeatWrapping
  parquet.repeat.set(5,3)
  wall.repeat.set(3,2)
  parquet.anisotropy=4

  const finish=(color:T.ColorRepresentation,map:T.Texture|null=wood,gloss=0x272222,shine=22,bump=.008)=>
    new T.MeshPhongMaterial({color,map,specular:gloss,shininess:shine,bumpMap:software?null:map,bumpScale:bump})
  const black=finish(0x373030), panel=finish(0x641116), lacquer=finish(0xd22318)
  const iron=finish(0x252727,null,0x867d73,50)
  const brass=finish(0xc19556,null,0xd5a577,38)
  const patina=finish(0x65503d,null,0xa38664,39)
  const silk=finish(0xbcc2ba,wall,0x090909)
  const floor=finish(0x5d5554,parquet,0x867878,42,.025)
  const wax=finish(0xffcf8f,null,0x050505)
  wax.emissive.setHex(0x462007)
  const fire=new T.MeshBasicMaterial({color:0xffedac,fog:false})
  const seal=finish(0xffdb93,charm(),0x050505)
  seal.emissiveMap=seal.map
  seal.emissive.setHex(0x724832)
  const stain=finish(0xe0b4b4,blood(rand),0x9e5b4d,65,.003)
  stain.alphaTest=.46
  const moon=new T.MeshBasicMaterial({map:glass(),color:0x8bd6ec})

  // Merge repeated ornament, trim and masonry into one draw per material
  // in each rigid assembly. The two moving leaves have their own pivots.
  const batches=new Map<T.Material,T.BufferGeometry[]>()
  const add=(m:T.Material,g:T.BufferGeometry,x:number,y:number,z:number,rx=0,ry=0,rz=0)=>{
    if(rx)g.rotateX(rx)
    if(ry)g.rotateY(ry)
    if(rz)g.rotateZ(rz)
    g.translate(x,y,z)
    if(!batches.has(m))batches.set(m,[])
    batches.get(m)!.push(g)
  }
  const flush=(parent:T.Object3D,dx=0)=>{
    for(const [material,geos] of batches){
      const geo=mergeGeometries(geos)
      if(dx)geo.translate(dx,0,0)
      parent.add(new T.Mesh(geo,material))
    }
    batches.clear()
  }
  const box=(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0)=>add(m,new T.BoxGeometry(w,h,d),x,y,z,rx,0,rz)
  const plane=(m:T.Material,x:number,y:number,z:number,w:number,h:number,rz=0,rx=0)=>add(m,new T.PlaneGeometry(w,h),x,y,z,rx,0,rz)
  const ball=(m:T.Material,x:number,y:number,z:number,w:number,h=w,d=w,rz=0)=>{
    const small=w<=.12
    const columns=software?(small?6:9):(small?7:12),rows=software?(small?3:5):(small?4:7)
    add(m,new T.SphereGeometry(1,columns,rows).scale(w,h,d),x,y,z,0,0,rz)
  }
  const post=(m:T.Material,x:number,y:number,z:number,r:number,h:number,rb=r,rz=0)=>{
    const segments=software?(r>.1?12:5):(r>.1?16:7)
    add(m,new T.CylinderGeometry(r,rb,h,segments),x,y,z,0,0,rz)
  }
  const ring=(m:T.Material,x:number,y:number,z:number,r:number,t:number)=>{
    const segments=software?(r>1?44:18):(r>1?64:24)
    add(m,new T.TorusGeometry(r,t,5,segments),x,y,z)
  }
  function frame(m:T.Material,x:number,y:number,z:number,w:number,h:number,t:number,d=t){
    for(const s of [-1,1]){
      box(m,x+s*(w-t)/2,y,z,t,h,d)
      box(m,x,y+s*(h-t)/2,z,w-2*t,t,d)
    }
  }
  function stem(m:T.Material,coords:number[][],r:number) {
    const path=new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v)))
    add(m,new T.TubeGeometry(path,software?7:10,r,software?4:5,false),0,0,0)
  }
  function rosette(x:number,y:number,z:number,r:number,mat:T.Material) {
    ring(mat,x,y,z,r,.014)
    for(let k=0;k<12;k++){
      const a=k*pi/6
      ball(mat,x+r*.52*Math.sin(a),y+r*.52*Math.cos(a),z,r*.11,r*.47,.032,-a)
    }
    ball(brass,x,y,z+.03,r*.21,r*.21,.04)
  }
  const halo=radial([[0,'#fff'],[.1,'#ffffff96'],[.35,'#ffffff29'],[1,'#ffffff00']])
  const shadow=new T.MeshBasicMaterial({color:0x050001,transparent:true,depthWrite:false,
    map:radial([[0,'#fff'],[.39,'#ffffffce'],[.74,'#ffffff4c'],[1,'#ffffff00']])})
  const glow=(color:T.ColorRepresentation,x:number,y:number,z:number,width:number,height:number,opacity:number)=>{
    const material=new T.SpriteMaterial({map:halo,color,opacity,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending,fog:false})
    const sp=new T.Sprite(material)
    sp.scale.set(width,height,1)
    sp.position.set(x,y,z)
    scene.add(sp)
    return sp
  }
  const point=(color:T.ColorRepresentation,power:number,range:number,x:number,y:number,z:number)=>{
    const l=new T.PointLight(color,power,range)
    l.position.set(x,y,z)
    scene.add(l)
    return l
  }
  const reflector=reflection()
  function streak(color:T.ColorRepresentation,x:number,z:number,w:number,h:number,opacity:number) {
    const material=new T.MeshBasicMaterial({map:reflector,color,transparent:true,
      opacity,depthWrite:false,blending:T.AdditiveBlending})
    const p=new T.Mesh(new T.PlaneGeometry(w,h),material)
    p.rotation.x=-pi/2
    p.position.set(x,.009,z)
    scene.add(p)
    return p
  }
  const candleGlow:T.Sprite[]=[]
  function candles(x:number,y:number,z:number,count:number) {
    plane(shadow,x,y+.001,z,count*.19,.53,0,-pi/2)
    for(let i=0;i<count;i++){
      const xx=x+(i-(count-1)/2)*.103, zz=z+rand(-.11,.11),h=rand(.095,.32)
      post(wax,xx,y+h/2,zz,.04,h,.048)
      ball(wax,xx,y+.009,zz,.072,.013,.057)
      for(let j=0;j<4;j++){
        const a=j*pi*.5, length=rand(.025,h*.9)
        ball(wax,xx+.041*Math.sin(a),y+h-length*.5,zz+.041*Math.cos(a),.009,length*.56,.008)
      }
      post(black,xx,y+h+.009,zz,.005,.033)
      ball(fire,xx,y+h+.045,zz,.018,.043,.019,rand(-.29,.29))
      post(fire,xx+.005,y+h+.081,zz,.001,.059,.016,-.22)
      plane(haloMat,xx,y+h+.058,zz+.037,.38,.43)
    }
    candleGlow.push(glow(0xff772d,x,y+.265,z+.12,1.19,.93,.69))
  }

  // A single threshold at the end of the otherwise vacant top landing.
  const haloMat=new T.MeshBasicMaterial({map:halo,color:0xff8626,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending})
  plane(floor,0,0,5.6,13,12.2,0,-pi/2)
  box(black,0,7.1,5.6,13,.24,12.2)
  box(silk,0,5.05,11.53,13,3.9,.25)
  for(const s of [-1,1])box(silk,s*4.05,1.55,11.53,4.9,3.1,.25)
  box(silk,0,5.76,-.21,3.24,2.64,.36)
  for(const s of [-1,1]){
    box(silk,4.03*s,3.5,-.21,4.86,7,.36)
    box(silk,6.36*s,3.5,5.6,.26,7,11.75)
    for(let i=0;i<6;i++){
      const z=i*1.95+.21
      box(black,s*6.15,3.46,z,.25,7,.27)
      box(black,s*5.79,6.74,z,1.24,.62,.4)
      box(black,s*5.78,6.19,z,.29,1.75,.36,s*-.74)
    }
    for(const y of [.14,1.27,3.34,6.67]){
      box(black,s*6.1,y,5.6,.22,.16,11.52)
      box(black,s*4.11,y,0,4.23,.16,.14)
      box(black,s*3.91,y,11.36,4.65,.16,.14)
    }
    for(const x of [1.71,3.27,4.82,6.05])box(black,s*x,3.44,11.33,.15,7,.13)
    for(const x of [2.56,3.33,5.86])box(black,s*x,3.41,0,.15,7,.18)
    for(let j=0;j<3;j++){
      const x=s*(3.88+.71*j)
      plane(moon,x,4.78,.011,.65,2.45)
      frame(black,x,4.78,.053,.74,2.53,.076)
      frame(black,x,4.78,.062,.45,2.22,.024)
      for(let y=3.82;y<5.9;y+=.36)box(black,x,y,.074,.68,.022,.026)
      box(black,x,4.78,.078,.038,2.4,.04)
    }
    glow(0x58c9ee,s*4.58,4.88,.21,4.73,5.1,.21)
    // Fluted jambs, layered capitals and a folding devotional table.
    box(black,s*1.887,2.44,.013,.6,4.88,.55)
    for(let i=-3;i<=3;i++)post(i%3===0?patina:black,s*1.89+i*.069,2.42,.282,.044,4.05)
    for(const y of [.051,.21,.46,4.27,4.39,4.64]){
      box(black,s*1.89,y,.055,.71,.141,.7)
      box(patina,s*1.89,y+.069,.055,.73,.034,.73)
    }
    for(const x of [2.22,2.88])for(const z of [.35,.91]){
      post(black,s*x,.399,z,.072,.8,.045)
      ball(patina,s*x,.62,z,.088,.118,.088)
      plane(shadow,s*x,.001,z,.38,.42,0,-pi/2)
    }
    plane(shadow,s*2.55,.001,.53,2.06,1.89,0,-pi/2)
    plane(shadow,s*3.39,.001,2.07,.85,6.4,0,-pi/2)
    plane(shadow,s*1.91,.001,.37,1.68,.87,0,-pi/2)
    const altar=hall.fixtures.altarGate
    box(black,s*altar.x,.84,altar.z,altar.width-.03,.13,altar.depth-.02)
    box(patina,s*altar.x,.907,altar.z,altar.width,.031,altar.depth)
    candles(s*altar.x,.925,altar.z+.04,8)
    candles(s*1.89,0,.59,5)
    streak(0xff8539,s*2.14,1.32,.88,2.67,.54)
  }
  gallery({add,box,post,ball,ring,frame,plane,glow,streak,black,patina,brass,iron,moon,panel,seal})
  box(black,0,4.796,.013,4.23,.59,.59)
  for(const y of [4.475,4.568,5.038,5.156])box(patina,0,y,.048,4.51,.069,.687)
  for(let i=-5;i<=5;i++)rosette(i*.353,4.79,.357,i?.151:.221,patina)
  for(let i=-4;i<=4;i++)box(black,i*1.44,6.77,5.6,.29,.43,11.37)
  // Blood from the threshold follows the grain of the floorboards.
  const pool=canvasMap(512,1024,(c,w,h)=>{
    for(let i=0;i<1700;i++){
      const y=rand(0,h), x=w*.5+Math.sin(y*.015)*39
      const r=(1-y/h)*.86+.14
      c.fillStyle=rand(0,1)<.75?'#580000':'#890002'
      c.beginPath()
      c.ellipse(x+rand(-94,94)*r,y,rand(1,43)*r,rand(1,8),0,0,pi*2)
      c.fill()
      c.beginPath()
      c.ellipse(x+rand(-226,226),y,rand(.2,4)*r,rand(.1,2),0,0,pi*2)
      c.fill()
    }
  })
  const puddle=finish(0xff8e87,pool,0xa74639,35,.005)
  puddle.alphaTest=.45
  plane(puddle,0,.003,3.11,3.48,6.3,0,-pi/2)
  for(let i=0;i<32;i++){
    const x=rand(.54,2.97)*(i%2?1:-1)
    add(seal,new T.PlaneGeometry(.144,.387),x,.006+i*.00005,rand(.46,7.7),-pi/2,rand(0,2*pi))
  }
  flush(scene)

  // Raised lacquer panels, pointed tracery, bronze guardian masks and knockers.
  for(const s of [-1,1]){
    const x=s*.812
    box(panel,x,2.227,-.068,1.579,4.408,.19)
    frame(lacquer,x,2.227,.051,1.58,4.41,.135,.11)
    frame(patina,x,2.227,.105,1.527,4.355,.017)
    for(const [y,h] of [[1.006,1.68],[3.37,1.754]]){
      box(lacquer,x,y,.029,1.365,h,.038)
      frame(panel,x,y,.071,1.356,h,.085,.064)
      frame(lacquer,x,y,.102,1.265,h-.094,.035,.03)
      frame(patina,x,y,.089,1.202,h-.154,.015)
      for(const d of [-1,1]){
        const pos=(v:number)=>x+v*d
        const bottom=y-h*.5+.115, top=y+h*.5-.128
        stem(panel,[[pos(.53),bottom,.085],[pos(.53),y,.085],[pos(.415),top-.4,.085],[x,top,.085]],.049)
        stem(patina,[[pos(.5),bottom,.12],[pos(.5),y,.12],[pos(.388),top-.413,.12],[x,top-.045,.12]],.011)
        for(let j=0;j<3;j++){
          const q=bottom+.136+.221*j
          stem(panel,[[x,q-.11,.063],[pos(.325),q,.068],[pos(.376),q+.133,.07],[pos(.314),q+.155,.07],[pos(.288),q+.102,.07]],.024)
          ball(lacquer,pos(.419),q+.095,.088,.042,.103,.018,d*-.54)
        }
      }
      rosette(x,y+.166,.108,.273,patina)
      for(let j=0;j<7;j++){
        ball(brass,x+.21*(j-3),y-h*.5+.045,.105,.022)
      }
    }
    box(panel,x,2.181,.08,1.436,.618,.123)
    frame(lacquer,x,2.181,.152,1.448,.638,.045)
    frame(patina,x,2.181,.171,1.406,.582,.013)
    plane(stain,x,1.061,.15,1.28,1.63)
    plane(stain,x,3.419,.147,1.202,1.395)
    plane(seal,s*1.223,s>0?3.85:3.17,.177,.225,.624,.14*s)
    plane(seal,s*1.187,s>0?.786:1.029,.18,.194,.544,-s*.24)
    for(let i=0;i<9;i++){
      const xx=s*rand(.112,.71),length=rand(.084,.78)
      post(panel,xx,1.825-length/2,.169,.018,length,.007)
      ball(panel,xx,1.831-length,.174,.013,.026,.016)
    }
    const k=.383*s
    ring(patina,k,1.479,.228,.206,.038)
    ball(iron,k,1.479,.237,.21,.223,.088)
    for(const side of [-1,1]){
      stem(patina,[[k+.133*side,1.56,.249],[k+.203*side,1.635,.26],[k+.177*side,1.747,.24]],.039)
      ball(patina,k+side*.076,1.548,.318,.125,.029,.037,side*.45)
      ball(brass,k+side*.072,1.499,.331,.042,.014,.024,side*.36)
      ball(patina,k+side*.066,1.426,.307,.074,.061,.064)
      post(brass,k+side*.073,1.351,.35,.019,.087,.001)
    }
    ball(brass,k,1.461,.355,.047,.039,.041)
    ring(brass,k,1.193,.359,.193,.032)
    ball(patina,k,1.39,.359,.072,.049,.044)
    const pivot=new T.Group()
    pivot.position.x=s*1.61
    flush(pivot,-pivot.position.x)
    scene.add(pivot)
    hinges.push(pivot)
  }

  const writing=new T.MeshBasicMaterial({map:inscription(rand),transparent:true,depthWrite:false,fog:false})
  plane(writing,0,2.185,.196,2.967,.762)
  flush(scene)
  const hands=hinges.map((hinge,i)=>{
    const s=Math.sign(hinge.position.x)
    const {group,ball,rod,pipe}=kit(hinge)
    const wrist=group(-s*1.574,1.66+i*.65,0)
    const palm=lit(0xc0cbba,null,{specular:0x5c5957,emissive:0x38413e})
    const nail=lit(0x554745)
    // A bent forearm recedes through the threshold, leaving the knuckles in the light.
    const sleeve=flat(0xffffff,null,{vertexColors:true,fog:false})
    const cuff=rod(sleeve,[s*.12,-.22,-1.53],[0,-.066,-.36],.173,.106,wrist)
    const y=cuff.geometry.getAttribute('position')
    const shade=[]
    for(let j=0;j<y.count;j++){
      const k=T.MathUtils.smoothstep(y.getY(j),-.44,.51)
      shade.push(.00275+.023*k,.00275+.006*k,.0037+.007*k)
    }
    cuff.geometry.setAttribute('color',new T.Float32BufferAttribute(shade,3))
    rod(lit(0x2e2527),[0,-.079,-.409],[0,-.066,-.344],.112,.108,wrist)
    rod(palm,[0,-.066,-.36],[-s*.142,-.051,-.083],.091,.072,wrist)
    ball(palm,-s*.142,-.051,-.083,.073,.072,.072,wrist)
    pipe(palm,[[-s*.142,-.051,-.083],[-s*.13,-.031,.064],[-s*.097,0,.174],[s*.046,.022,.235]],.068,wrist,9)
    ball(palm,.035*s,.022,.228,.114,.108,.054,wrist)
    for(let j=0;j<4;j++){
      const y=(j-1.5)*.047,len=.249-Math.abs(1.4-j)*.031
      rod(palm,[s*.084,y,.231],[s*len,y*1.39,.205],.029,.021,wrist)
      ball(palm,s*len,y*1.39,.205,.023,.023,.026,wrist)
      rod(palm,[s*len,y*1.39,.21],[s*(len+.062),y*1.54,.156],.023,.014,wrist)
      ball(nail,s*(len+.052),y*1.54,.184,.028,.013,.009,wrist).rotation.y=s*.56
    }
    rod(palm,[s*.028,.079,.213],[s*.086,.169,.183],.029,.018,wrist)
    batch(wrist)
    return wrist
  })
  const redSeam=new T.MeshBasicMaterial({color:0xff5133,fog:false,transparent:true,depthWrite:false})
  box(redSeam,0,.012,-.027,3.265,.023,.115)
  flush(scene)
  const crack=new T.Mesh(new T.PlaneGeometry(.044,4.46),redSeam)
  crack.position.set(0,2.229,.037)
  scene.add(crack)

  const moonlight=new T.DirectionalLight(0x9cddf7,.85)
  moonlight.position.set(-4,6,1)
  scene.add(moonlight,new T.HemisphereLight(0xb2deee,0xbc806c,.87))
  const candlesL=point(0xffae66,5,4.72,-2.42,1.385,1.11)
  const candlesR=point(0xffae66,5,4.72,2.42,1.385,1.11)
  const spill=point(0xff1305,8,6.4,0,1.77,1.25)
  const glowFloor=software?null:point(0xff200c,2.1,3.4,0,.3,.51)
  const haze=glow(0xff1a02,0,2.17,.224,.98,6,.54)
  const mist=glow(0xff2407,0,.18,.48,4.7,1.26,.9)
  streak(0xff1802,0,1.96,2.29,5.65,.89)
  streak(0xff5733,0,1.62,.22,5.62,.91)
  const motes=new Float32Array(3*370)
  for(let i=0;i<motes.length;i+=3){
    motes[i]=rand(-3,3)
    motes[i+1]=rand(0,5)
    motes[i+2]=rand(.2,4.5)
  }
  const particles=new T.BufferGeometry()
  particles.setAttribute('position',new T.BufferAttribute(motes,3))
  const ash=new T.Points(particles,new T.PointsMaterial({map:halo,color:0xff7139,
    size:.044,opacity:.69,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(ash)
  const passage=threshold(scene)
  const upper=new T.Group()
  upper.add(...scene.children.filter(o=>o!==moonlight&&!(o instanceof T.HemisphereLight)))
  scene.add(upper)
  function update(t:number,reduced:boolean,opening=0,closing=0){
    hinges.forEach((pivot,i)=>{
      pivot.rotation.y=Math.sign(pivot.position.x)*opening*(1-closing)*1.22
      const hand=hands[i]
      hand.visible=closing===0&&opening>.1&&opening<.96
      const retreat=T.MathUtils.smoothstep(opening,.61,.96)
      hand.position.z=-.33*(1-T.MathUtils.smoothstep(opening,.1,.28))-1.54*retreat
      hand.position.y=1.66+i*.65-retreat*.39
      hand.rotation.z=Math.sin(i*1.3+opening*2.65)*.2
    })
    writing.opacity=1-Math.min(1,opening*8)
    redSeam.opacity=1-T.MathUtils.smoothstep(opening*(1-closing),.09,.49)
    writing.visible=writing.opacity>0
    redSeam.visible=redSeam.opacity>0
    const time=reduced?0:t
    passage(opening,time)
    writing.color.setRGB(1,.88+.1*Math.sin(time*2),.87)
    haze.scale.x=.69+opening*3.46
    haze.material.opacity=(.33+Math.sin(time*1.79)*.073)*(1-.83*opening)
    mist.material.opacity=.74+opening*.23
    mist.scale.x=4+.46*Math.sin(time*1.52)
    spill.intensity=((software?8.45:7.2)+Math.sin(time*1.82)*.69)*(1-.91*opening)
    if(glowFloor)glowFloor.intensity=2.51+Math.sin(time*2.43)*.23
    candlesL.intensity=4.81+Math.sin(time*14.25)*.29
    candlesR.intensity=5.18+Math.sin(time*16.61)*.33
    candleGlow.forEach((sp,i)=>sp.material.opacity=.62+Math.sin(time*13.1+i*2.31)*.085)
    ash.position.set(.21*Math.sin(time*.68),.34*Math.sin(time*.4),Math.cos(time*.23)*.27)
  }
  return {scene,update,upper,materials:{brass,patina,iron,panel,black,silk,floor,seal,moon,fire,wax,shadow,haloMat,lacquer}}
}
