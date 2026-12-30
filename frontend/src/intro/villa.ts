import {villaPlan} from './layout.ts'
import {createParty} from '../graphics/party.ts'
import {animateGuest} from '../graphics/companions.ts'
import {fallingLines,step} from '../graphics/craft.ts'
import type {Stage} from './stage.ts'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {canvasMap,distress,radial,reflection,paintedWood,charm} from '../graphics/textures.ts'

const {cos,sin,PI}=Math
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)

// Periodic multi-scale noise for chipped stone, asphalt and cloud banks.
function weathering(rand:()=>number){
  const table=Float32Array.from({length:65536},rand)
  const sample=(x:number,y:number,n:number)=>table[(x&(n-1))+256*(y&(n-1))]
  function noise(x:number,y:number,n:number) {
    x*=n;y*=n
    const i=x|0,j=y|0
    let f=x-i,g=y-j
    f=f*f*(3-2*f);g=g*g*(3-2*g)
    return (1-g)*(sample(i,j,n)*(1-f)+sample(i+1,j,n)*f)+g*(sample(i,j+1,n)*(1-f)+sample(i+1,j+1,n)*f)
  }
  const map=canvasMap(512,512,(c,w,h)=>{
    const img=c.createImageData(w,h)
    for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
      const x=i/w,y=j/h
      let g=85*noise(x,y,4)+52*noise(x,y,8)+37*noise(x,y,16)+34*noise(x,y,32)
        +23*noise(x,y,64)+16*noise(x,y,128)+12*noise(x,y,256)+12*rand()
      let k=(j*w+i)*4
      img.data[k]=img.data[k+1]=img.data[k+2]=g
      img.data[k+3]=255
    }
    c.putImageData(img,0,0)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

function skyShell(scene:T.Scene,map:T.Texture) {
  // Keep the night sky at optical infinity regardless of the camera's far plane.
  const sky=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({
    uniforms:{clouds:{value:map},time:{value:0}},
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:`
      uniform sampler2D clouds;
      uniform float time;
      varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        vec2 uv=d.xz/(max(0.,d.y)+.62);
        float a=texture2D(clouds,uv*1.34+time*.003).r;
        float b=texture2D(clouds,uv*3.1-time*.002).r;
        float n=.44+1.3*a+.43*b;
        vec3 moon=normalize(vec3(-.83,.69,-1.));
        float r=distance(moon,d);
        vec3 col=vec3(.004,.016,.019)*n/(.74+max(d.y,0.));
        col+=vec3(.05,.145,.145)*n*exp(-5.6*r);
        col+=vec3(.17,.4,.36)*exp(-18.*r);
        col=mix(vec3(.019,.059,.063),col,smoothstep(.018,.36,d.y));
        col+=vec3(.61,.91,.83)*(1.-smoothstep(.042,.044,r))*(.54+.41*n);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    fog:false,depthWrite:false,side:T.BackSide
  }))
  sky.frustumCulled=false
  // The sky sits on the far plane, so opaque scenery can depth-cull its pixels.
  sky.renderOrder=1
  scene.add(sky)
  return sky.material.uniforms.time
}

export function createVilla(_name:string,camera:T.PerspectiveCamera,software=false):Stage {
  const scene=new T.Scene()
  scene.fog=new T.FogExp2(0x30575c,.022)
  let seed=79232
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const map=weathering(rand), sky=skyShell(scene,map)
  const phong=(color:T.ColorRepresentation,extra:T.MeshPhongMaterialParameters={})=>new T.MeshPhongMaterial({color,shininess:10,specular:0x1a1e1e,...extra})
  const unlit=(color:T.ColorRepresentation,extra:T.MeshBasicMaterialParameters={})=>new T.MeshBasicMaterial({color,...extra})
  const masonry=phong(0xadad9d,{map,bumpMap:map,bumpScale:.05})
  const slate=phong(0x232f32),metal=phong(0x131b1d),wood=phong(0x231910)
  const glass=phong(0x3f5f63,{map,emissive:0x0c1b20,shininess:64})
  const dark=unlit(0x070c0e),tree=unlit(0x040b0e),treesFar=unlit(0x0c1a1a)
  const red=unlit(0xff250c),ember=unlit(0x7b1206),brass=phong(0xb7894b,{specular:0x895727})
  const batch=new Map<string,{geo:T.BufferGeometry;mat:T.Material;list:T.Matrix4[]}>(),object=new T.Object3D()
  let region=''
  const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,8)
  const taper=new T.CylinderGeometry(.52,1,1,4,1,true),spike=new T.ConeGeometry(1,1,6)
  const sphere=new T.SphereGeometry(1,12,9),plane=new T.PlaneGeometry()
  const up=v(0,1,0)
  function add(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,angle?:number,axis?:T.Vector3){
    object.position.set(x,y,z)
    object.scale.set(w,h,d)
    if(axis)object.quaternion.setFromUnitVectors(up,axis)
    else object.rotation.set(0,angle||0,0)
    object.updateMatrix()
    const key=geo.id+'/'+mat.uuid+'/'+region
    if(!batch.has(key))batch.set(key,{geo,mat,list:[]})
    batch.get(key)!.list.push(object.matrix.clone())
  }
  const box=(mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,angle?:number)=>add(cube,mat,x,y,z,w,h,d,angle)
  const ball=(mat:T.Material,x:number,y:number,z:number,w:number,h=w,d=w)=>add(sphere,mat,x,y,z,w,h,d)
  const column=(mat:T.Material,x:number,y:number,z:number,r:number,h:number)=>add(rod,mat,x,y,z,r,h,r)
  function beam(mat:T.Material,a:T.Vector3,b:T.Vector3,r:number,geo:T.BufferGeometry=rod,r2=r){
    const mid=a.clone().lerp(b,.5),dir=b.clone().sub(a)
    add(geo,mat,mid.x,mid.y,mid.z,r,dir.length(),r2,0,dir.normalize())
  }
  function arch(mat:T.Material,x:number,y:number,z:number,r:number,h:number,size:number,depth:number){
    let p=v(x-r,y,z)
    for(let i=1;i<=14;i++){
      const t=i*PI/14
      const q=v(x-r*cos(t),y+h*sin(t),z)
      beam(mat,p,q,size,cube,depth)
      p=q
    }
  }
  const halo=radial([[0,'#fffffffe'],[.12,'#ffffff94'],[.42,'#ffffff28'],[1,'#ffffff00']])
  function glow(x:number,y:number,z:number,w:number,h:number,color:T.ColorRepresentation,opacity:number) {
    const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    s.scale.set(w,h,1);s.position.set(x,y,z);scene.add(s)
    return s
  }
  function light(x:number,y:number,z:number,color:T.ColorRepresentation,intensity:number,range:number) {
    const l=new T.PointLight(color,intensity,range)
    l.position.set(x,y,z);scene.add(l)
    return l
  }
  const moon=new T.DirectionalLight(0x9debf3,1.72)
  moon.position.set(-9,13,2)
  scene.add(moon,new T.HemisphereLight(0x96d8e2,0x293437,.54))
  light(-6,4,5,0x6edede,9,12)
  light(0,2.9,1.22,0xff1906,13,7)
  light(0,3.5,8.2,0xff3407,3.4,5)

  // Slick flagstone walk, road markings, interrupted reflections.
  const road=map.clone();road.repeat.set(10,9);road.needsUpdate=true
  const asphalt=canvasMap(512,512,(c,w,h)=>{
    const img=c.createImageData(w,h)
    for(let i=0;i<w*h*4;i+=4){
      const grain=Math.random()*208
      img.data[i]=img.data[i+1]=img.data[i+2]=grain
      img.data[i+3]=255
    }
    c.putImageData(img,0,0)
  })
  asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping
  asphalt.repeat.set(15,14)
  const wet=phong(0x36474a,{map:road,bumpMap:asphalt,bumpScale:.022,specular:0x555f66,shininess:42})
  box(wet,0,-.098,9,65,.18,56)
  const track=phong(0x908771,{map})
  for(let x=-21;x<=21;x+=3.44)box(track,x,.001,12.46,1.8,.009,.103)
  box(track,0,.001,9.32,50,.009,.054)
  const pavers=phong(0x64797a,{map,bumpMap:map,bumpScale:.09,shininess:28,specular:0x535f60})
  for(let i=0;i<14;i++){
    for(let j=-2;j<=2;j++)box(pavers,j*.96+(i%2)*.32-.16,0,.32+i*.634,.948,.069,.619)
  }
  for(let s of [-1,1])box(slate,13*s,.031,9,21.5,.09,.34)
  const ripples=reflection()
  function reflect(x:number,z:number,w:number,h:number,color:T.ColorRepresentation,strength:number){
    const patch=new T.Mesh(plane,new T.MeshBasicMaterial({
      map:ripples,color,transparent:true,blending:T.AdditiveBlending,opacity:strength,depthWrite:false
    }))
    patch.position.set(x,.049,z);patch.rotation.x=-PI/2;patch.scale.set(w,h,1)
    scene.add(patch)
  }
  reflect(0,3.3,1.88,7,0xff2308,.72)
  reflect(.15,10.2,1.33,9.4,0xf3280b,.54)
  reflect(-3.6,11.9,3.3,8,0x69babe,.4)
  reflect(2,12.25,1.96,5.9,0xff2308,.63)
  reflect(2.35,5.12,.8,6.5,0x8ce8ff,.26)

  // Pointed roofs and ornamented, two-level verandas.
  function rooftop(x:number,y:number,z:number,w:number,d:number,h:number){
    const apex=v(x,y+h,z)
    add(new T.ConeGeometry(1,1,4,1,false,PI/4),slate,x,y+h/2,z,w*.708,h,d*.708)
    for(let s of [-1,1])for(let k of [-1,1]){
      const end=v(x+s*w*.5,y,z+k*d*.5)
      beam(metal,apex,end,.075)
      beam(metal,end,end.clone().add(v(.18*s,.31,.18*k)),.068)
      add(spike,metal,end.x,y+.34,end.z,.1,.72,.1)
    }
    column(metal,x,y+h+.17,z,.05,1.08)
    ball(slate,x,y+h+.4,z,.1,.17,.1)
    add(spike,metal,x,y+h+.83,z,.094,.7,.094)
  }
  function windowAt(x:number,y:number,z:number) {
    box(dark,x,y,z,1.55,2.58,.13)
    box(glass,x,y,z+.066,1.26,2.31,.022)
    for(let s of [-1,1]){
      box(slate,x+s*.778,y,z+.09,.127,2.86,.21)
      box(slate,x,y+s*1.36,z+.09,1.93,.16,.31)
      box(metal,x+s*.313,y,z+.11,.041,2.33,.05)
    }
    box(metal,x,y,z+.11,.074,2.4,.074)
    for(let j=-2;j<=2;j++)box(metal,x,y+j*.408,z+.11,1.38,.04,.058)
    arch(slate,x,y+1.1,z+.16,.77,.67,.123,.18)
  }
  function veranda(y:number,z:number,w:number) {
    box(slate,0,y,z-.65,w,.217,1.54)
    box(metal,0,y+.91,z,w,.097,.11)
    for(let x=-w/2+.12;x<w/2;x+=.22){
      column(metal,x,y+.5,z,.025,.83)
      add(taper,slate,x,y+.47,z,.069,.55,.069)
    }
  }
  box(masonry,0,5.43,-5.86,23,10.86,8.5)
  for(let j=0;j<3;j++){
    box(slate,0,3.69*j+.05,-1.51,23.18,.24,.42)
    for(let s of [-1,1])for(let x of [4.08,6.61,9.45])windowAt(s*x,2.01+3.66*j,-1.565)
  }
  for(let s of [-1,1]){
    box(masonry,s*9.42,5.8,-4.88,4.46,11.6,7.91)
    for(let j=0;j<3;j++){
      windowAt(s*9.42,2.16+3.73*j,-.88)
      box(slate,s*9.42,3.78*j+.07,-.86,4.76,.22,.36)
    }
    rooftop(s*9.42,11.61,-4.86,5.22,8.95,3.27)
    rooftop(s*5.13,10.76,-5.36,6.03,8.17,1.72)
    for(let x of [2.79,7.36,11.36]) {
      box(slate,s*x,5.76,-.84,.31,11.52,.29)
      column(masonry,s*x,5.76,-.75,.166,11.5)
    }
  }
  box(metal,0,5.69,-1.79,5.63,11.41,1.94)
  rooftop(0,11.76,-3.48,6.78,9.61,3.36)
  for(let j=0;j<=2;j++) {
    const y=4.01+j*3.77
    if(j<2) {
      veranda(y,1.06,5.8)
      for(let s of [-1,1])windowAt(s*1.24,y+1.98,-.795)
    }
    box(slate,0,y+.035,.427,6.26,.24,1.77)
    box(metal,0,y-.112,1.18,6.1,.126,.25)
    arch(slate,0,y-1.12,1.181,2.64,.912,.22,.29)
    for(let s of [-1,1]) {
      const x=2.65*s
      column(masonry,x,y-1.96,1.1,.208,3.83)
      for(let h of [.25,.37,3.44,3.62])box(slate,x,y-h,1.1,.64,.146,.62)
    }
  }
  // Red double doors behind an iron grille.
  const lacquer=phong(0xb66658,{map:paintedWood()})
  const charmMat=phong(0xffd175,{map:charm()})
  box(dark,0,1.89,-.043,4.48,3.78,1.73)
  box(red,0,1.69,.866,2.91,3.28,.052)
  for(const s of [-1,1]){
    const x=s*.74
    box(lacquer,x,1.69,.922,1.439,3.22,.12)
    box(ember,x,2.305,.992,1.19,1.67,.047)
    for(let i=-2;i<=2;i++)box(wood,x+i*.217,2.3,1.024,.047,1.70,.048)
    for(let i=-3;i<=3;i++)box(wood,x,2.3+i*.24,1.024,1.22,.054,.04)
    for(let k of [-1,1]){
      box(brass,x+k*.61,2.32,1.036,.022,1.76,.022)
      box(brass,x,2.32+k*.87,1.036,1.242,.022,.022)
    }
    ball(brass,s*.259,1.27,1.053,.104,.131,.062)
    add(new T.TorusGeometry(.113,.02,6,18),brass,s*.259,1.167,1.106,1,1,1)
    add(plane,charmMat,s*.74,2.25,1.059,.233,.802,1)
    box(wood,s*1.609,1.77,.891,.21,3.54,.31)
    for(let y of [.573,1.228,2.97])box(brass,s*1.366,y,1.017,.31,.071,.042)
    const lx=s*2.012
    column(metal,lx,3.33,1.304,.022,1.26)
    ball(red,lx,2.96,1.304,.249,.295,.249)
    for(let y of [2.68,2.8,3.12,3.24])column(wood,lx,y,1.304,y===2.8||y===3.12?.214:.121,.026)
    column(brass,lx,2.52,1.304,.026,.29)
    glow(lx,2.96,1.59,2.69,2.69,0xff1602,.95)
  }
  glow(0,1.91,1.18,4.15,5.22,0xff0b04,.29)

  // Wrought iron entrance, masonry piers and the weathered sign.
  function pier(x:number) {
    box(masonry,x,1.59,7.27,.68,3.18,.67)
    for(let [y,w,h] of [[.19,.92,.38],[.47,.78,.116],[2.88,.79,.133],[3.125,.93,.175],[3.28,.66,.14]]) {
      box(slate,x,y,7.27,w,h,w)
    }
    ball(slate,x,3.48,7.27,.178,.254,.178)
    add(spike,metal,x,3.79,7.27,.077,.41,.077)
  }
  for(const s of [-1,1]){
    for(let j=0;j<=4;j++)pier(s*(2.79+j*4.57))
    box(masonry,s*11.8,.26,7.27,18.5,.52,.53)
    for(let y of [.56,1.87,2.3])box(metal,s*11.8,y,7.27,18.5,.076,.132)
    for(let i=0;i<83;i++){
      const x=s*(3.16+i*.222)
      const ht=2.49+.2*cos((x-2.79)*1.369)
      column(metal,x,ht*.5,7.27,.027,ht)
      add(spike,metal,x,ht+.071,7.27,.081,.233,.081)
      if(i%2===0)beam(metal,v(x,1.87,7.27),v(x+s*.214,2.3,7.27),.024)
      else beam(metal,v(x,2.3,7.27),v(x+s*.214,1.87,7.27),.024)
    }
    for(let i=0;i<=10;i++){
      const z=7.25-.209*i,x=s*(2.367-.021*i),y=2.81-i*.071
      column(metal,x,y/2,z,.027,y)
      add(spike,metal,x,y+.066,z,.073,.231,.073)
    }
    for(let y of [.19,.48,1.871,2.31])beam(metal,v(2.365*s,y,7.25),v(2.15*s,y*(y>1?.836:1),5.16),.045)
  }
  for(let y of [3.05,3.31])arch(metal,0,y,7.31,2.52,1.48,.082,.143)
  for(let i=0;i<=18;i++){
    const t=i*PI/18,x=2.52*cos(t),y=3.17+1.48*sin(t)
    column(metal,x,y+.11,7.31,.031,.57)
    add(spike,metal,x,y+.42,7.31,.077,.21,.077)
  }
  const plaque=unlit(0xffffff,{map:canvasMap(768,229,(c,w,h)=>{
    c.fillStyle='#1c0905';c.fillRect(0,0,w,h)
    c.strokeStyle='#985030';c.lineWidth=6;c.strokeRect(8,8,w-16,h-16)
    c.strokeStyle='#5d2415';c.lineWidth=3;c.strokeRect(20,20,w-40,h-40)
    c.shadowBlur=22;c.shadowColor='#fa1909'
    c.fillStyle='#f6b889';c.font='bold 146px serif';c.textAlign='center';c.textBaseline='middle'
    c.fillText('QUỶ  XÁ',w/2,136,646)
    c.shadowBlur=0;distress(c,w,h,12800)
  })})
  box(wood,0,3.94,7.34,2.943,.92,.224)
  add(plane,plaque,0,3.94,7.466,2.82,.835,1)
  add(plane,plaque,0,3.535,1.362,1.655,.481,1)

  // Bare trees and trailing vines, all instanced.
  const twig=new T.CylinderGeometry(.49,1,1,3,1,true)
  function branch(mat:T.Material,base:T.Vector3,len:number,radius:number,angle:number,depth:number) {
    const top=base.clone().add(v(sin(angle)*len,len*cos(angle),len*(rand()-.5)))
    if(top.z<18&&Math.abs(top.x)<3.35&&top.y<5.8)top.x=base.x+.04*len
    beam(mat,base,top,radius,twig)
    if(depth===0)return
    branch(mat,top,len*(.68+rand()*.19),radius*.7,angle+rand()*.92-.46,depth-1)
    branch(mat,top,len*(.55+rand()*.24),radius*.54,angle+(rand()<.5?-1:1)*(.43+rand()*.65),depth-1)
  }
  for(let s of [-1,1]){
    for(let z of [4.22,8.19,13,18]) {
      // Keep each roadside tree in its own culling volume.
      region=`verge/${s}/${z}`
      const base=v(s*(7.25+rand()*2),0,z)
      for(let i=-1;i<=1;i++)branch(tree,base,2.84,.178,i*.214,6)
    }
    for(let i=0;i<28;i++){
      const base=v(s*(10+rand()*15),0,rand()*44-15)
      region=`forest/${s}/${Math.floor(base.z/10)}`
      branch(treesFar,base,2.74,.21,rand()-.5,3)
    }
    region=`garden/${s}`
    for(let i=0;i<61;i++){
      let p=v((2.86+rand()*8.86)*s,3.7+3.59*(i%3),-.394)
      for(let j=0;j<7;j++){
        const q=p.clone().add(v((rand()-.5)*.266,-rand()*.46,rand()*.103))
        beam(dark,p,q,.016,taper)
        if(rand()<.73)beam(tree,q,q.clone().add(v(rand()-.5,rand()*.19-.15,.06)),.077,taper,.038)
        p=q
      }
    }
    for(let j=0;j<242;j++){
      const p=v(s*(2.32+rand()*6),.06,1.6+rand()*6.89)
      beam(tree,p,p.clone().add(v(rand()-.5,.14+rand()*.48,rand()-.5)),.077,spike,.029)
    }
  }
  region=''
  // The bus has vanished. The opposite embankment disappears into the mist.
  box(track,0,.001,17.92,50,.009,.054)
  box(slate,0,.097,19.54,57,.22,.4)
  box(masonry,0,.482,21.13,57,.976,1.55)
  box(slate,0,.998,21.13,57,.109,1.77)
  for(let i=0;i<57;i++){
    const x=i-28
    region=`ridge/${Math.floor(i/10)}`
    branch(i%3===0?tree:treesFar,v(x,0,22+rand()*10),2.9+rand(),.22,rand()*.7-.35,i%3===0?5:4)
    box(treesFar,x,.46,33,1.1,2+rand()*4,.84)
    if(i%7===0){
      column(metal,x,3.05,20,.1,6.1)
      for(let j of [0,1]){
        const c=5.66-.37*j
        beam(dark,v(x,c,20),v(x+3.5,c-.48,20.04),.021)
        beam(dark,v(x+3.5,c-.48,20.04),v(x+7,c,20),.021)
      }
      glow(x,1.03,20.63,13.27,3.8,0x7bb9ba,.36)
    }
  }
  region=''
  // Rain hangs above a pool of backlight under a rusted signal.
  const rust=phong(0x9c5744,{map})
  const signal=unlit(0xff2907)
  column(rust,4.02,2.465,10.83,.099,4.93)
  for(const [y,h,r] of [[.16,.32,.245],[.43,.28,.152],[3.021,.105,.142],[4.62,.117,.143]])column(metal,4.02,y,10.83,r,h)
  box(metal,3.31,3.665,10.83,.614,1.763,.412)
  box(rust,3.31,3.665,11.047,.56,1.698,.05)
  box(metal,3.06,4.628,10.83,2.03,.094,.118)
  box(metal,3.71,3.02,10.83,.636,.086,.092)
  for(let i=0;i<3;i++){
    const y=4.192-.54*i
    ball(metal,3.31,y,11.114,.239,.239,.106)
    ball(i===0?signal:dark,3.31,y,11.181,.187,.187,.079)
    box(metal,3.31,y+.221,11.192,.424,.044,.393)
  }
  const blare=glow(3.31,4.192,11.294,2.78,2.78,0xff1705,1)
  const backlight=glow(2.125,2.091,10.501,2.6,3.78,0x89d8d7,.57)
  const flare=light(3.257,3.957,11.649,0xf5240a,8,5)
  const victim=new T.Group()
  victim.position.set(2.22,4.59,10.83)
  const cloth=unlit(0x050809)
  const body=(geo:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0)=>{
    const obj=new T.Mesh(geo,cloth)
    obj.position.set(x,y,z);obj.scale.set(w,h,d)
    obj.rotation.set(rx,0,rz);victim.add(obj)
  }
  body(rod,0,-.761,0,.012,1.522,.012)
  body(sphere,-.057,-1.581,.071,.132,.183,.148,-.37)
  body(taper,0,-1.763,0,.105,.25,.107)
  body(sphere,0,-1.878,0,.256,.118,.139)
  body(rod,0,-2.12,0,.196,.511,.141)
  body(sphere,0,-2.398,0,.207,.155,.158)
  for(let s of [-1,1]){
    body(rod,s*.239,-2.026,0,.079,.368,.073,s*.122)
    body(taper,s*.264,-2.349,.015,.064,.328,.063,s*.058,.082)
    body(sphere,s*.27,-2.559,.025,.044,.102,.047)
    body(rod,s*.097,-2.645,.021,.103,.502,.099,s*.031,s*.107)
    body(rod,s*.119,-3.061,-.043,.077,.425,.082,s*.03,.182)
    body(sphere,s*.121,-3.309,-.028,.071,.063,.154,s*.1,.62)
  }
  scene.add(victim)
  const haze:[T.Object3D,number][]=[]
  for(let i=0;i<15;i++){
    const x=(i%2===0?1:-1)*(3.5+rand()*12)
    const obj=glow(x,.57+rand()*.83,rand()*12-1,8+rand()*10,1.981+rand()*3.22,0x7bb9ba,.22)
    haze.push([obj,x])
  }
  const coords=new Float32Array(1250*6)
  for(let i=0;i<coords.length;i+=6){
    const x=rand()*24-12,y=rand()*12,z=rand()*26-3
    coords[i]=x;coords[i+1]=y;coords[i+2]=z
    coords[i+3]=x+.031;coords[i+4]=y-.09-rand()*.19;coords[i+5]=z-.012
  }
  const rain=fallingLines(scene,coords,0,12,()=>1,{color:0x88cacc,transparent:true,opacity:.109,depthWrite:false})
  for(const {geo,mat,list} of batch.values()){
    // Bake static transforms for software rasterizers, which run instance
    // transforms for every vertex without a GPU.
    if(software){
      const pieces=list.map(matrix=>geo.clone().applyMatrix4(matrix))
      const geometry=pieces.length===1?pieces[0]:mergeGeometries(pieces)!
      if(pieces.length>1)for(const piece of pieces)piece.dispose()
      const mesh=new T.Mesh(geometry,mat)
      mesh.matrixAutoUpdate=false
      scene.add(mesh)
      continue
    }
    const inst=new T.InstancedMesh(geo,mat,list.length)
    list.forEach((m,i)=>inst.setMatrixAt(i,m))
    inst.matrixAutoUpdate=false
    scene.add(inst)
  }
  batch.clear()
  const guests=createParty(scene,.041,software)
  // The entrance is still shut until the player knocks. Let the first
  // arrivals wait closest to the door, leaving a lane down the middle.
  const waiting=[[-1.42,4.13],[1.36,4.01],[1.55,2.93],[-1.47,2.87],[-1.24,1.88],[1.16,1.87]]
  let revealAt=1.53
  function update(t:number,dt:number,reduced:boolean) {
    for(const [i,{body,rig}] of guests.entries()){
      const pace=2.4+i*.19
      const distance=13.76-i*1.33-t*pace
      const [x,z]=waiting[i],side=Math.sign(x)
      const remaining=distance-z,walking=step(remaining,-.25,1.03)
      const settle=1-step(remaining,-.23,2.36)
      const lane=side*(.44+.17*(i%3)+.17*sin(i+t))
      body.position.z=z+Math.max(0,remaining)
      body.position.x=lane+(x-lane)*settle
      body.visible=Math.hypot(camera.position.x-body.position.x,camera.position.z-body.position.z)>=.56
      if(!body.visible)continue
      body.rotation.y=side*.19*walking+Math.atan2(x,z-1.1)*(1-walking)
      animateGuest(rig,t+i*1.69,t*pace*3.73+i,walking)
      rig.neck.rotation.x=-.041
    }
    if(t>0&&camera?.position.z<14.3)revealAt=Math.min(t,revealAt)
    victim.visible=t>=revealAt
    const flicker=!reduced&&t>revealAt-.24&&t<revealAt+.05&&sin(42*t)<.12
    const on=!flicker
    signal.color.set(on?0xff2805:0x301007)
    flare.intensity=on?8:0
    blare.visible=on
    victim.rotation.z=reduced?-.026:.062*sin(t*1.284)
    backlight.material.opacity=.56+.19*sin(t*.572)
    sky.value=reduced?0:t
    for(let [obj,x] of haze)obj.position.x=x+(reduced?0:1.68*sin(.196*t+x))
    rain(dt*(reduced?3:8))
  }
  update(0,0,false)
  const yaw=innerWidth<innerHeight?-.255:.04
  return {scene,update,spawn:[0,1.62,16,yaw,.15],plan:villaPlan,target:[0,1.1]}
}
