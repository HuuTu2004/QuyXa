import * as T from 'three'
import atlasURL from './faces.webp'
import {clamp,lerp,step} from './craft.ts'

const {sin,cos,PI,abs,exp,max,min}=Math

// Frontal albedo scans. Horizontal centre, eye line, lip seam, chin and
// temple radius in pixels. The last three columns fit each skull in 3D.
const faces=[
  [185,167,274,332,102,.95,.92,.91],
  [545,146,255,355,122,1.04,1.1,1.07],
  [905,161,272,332,101,.96,1,.93],
  [1269,161,272,334,103,.95,.98,.93],
  [184,512,623,694,112,1,1.04,1.04],
  [548,534,641,696,96,.92,.96,.93],
  [906,525,634,695,104,.97,.96,.92],
  [1275,523,633,691,103,.97,1,.99],
  [186,878,993,1056,103,.98,1.04,1],
  [548,886,997,1057,101,.95,1,.95],
  [908,883,1002,1064,107,.99,1.02,1.04]
]
const texture=new T.TextureLoader().load(atlasURL)
texture.colorSpace=T.SRGBColorSpace
texture.anisotropy=4
const skin=new T.MeshPhongMaterial({
  map:texture,vertexColors:true,specular:0x151112,shininess:19,
  emissiveMap:texture,emissive:0x524841
})

// Horizontal sections measured in millimetres. The extra rows either
// side of the lip seam and pupils let the jaw and lids move independently.
// Height, half-width, facial plane, centre depth, nasal relief.
const profile=[
  [-90,1,78,77],[-87,23,94,63],[-80,38,103,41],[-71,49,106,25],
  [-60,61,101,11],[-53,66,103,6],[-46,70,106,3],
  [-43,72,106,2],[-42.9,72,106,2],[-42.8,72,106,2],[-39,73,107,2],
  [-35,75,105,1],[-27,78,101,0],[-22,79,100,0,5],[-18,80,100,0,16],
  [-12,81,101,0,25],[-7,82,102,0,27],[0,83,102,0,23],
  [12,84,104,0,15],[22,85,106,0,10],[27,85,106,0,9],[33,85,106,0,8],
  [38,85,107,0,7],[44,85,108,0,5],[50,85,109,0,4],[58,86,111,0,2],
  [66,87,111,0],[81,88,108,0],[103,87,103,-1],[122,85,95,-3],
  [137,81,84,-4],[151,72,70,-6],[163,57,55,-8],[174,35,30,-9],[181,1,-6,-9]
]
const gaussian=(x:number,r:number)=>exp(-((x/r)**2))

// At a small projected size, sample the existing mesh more sparsely. Keep
// the original texture coordinates, normals and expression morph targets.
function projectedDetail(mesh:T.Mesh,indices:number[],columns:number,rows:readonly number[]){
  const detailed=indices.length
  for(let j=1;j<rows.length;j++)for(let i=2;i<=columns;i+=2){
    const a=rows[j-1]*(columns+1)+i-2,b=rows[j]*(columns+1)+i-2
    indices.push(a,a+2,b+2,b+2,b,a)
  }
  const {geometry}=mesh
  const reduced=indices.length-detailed
  geometry.setIndex(indices)
  geometry.setDrawRange(0,detailed)
  geometry.userData.projectedDetail={detailed,reduced}
  const position=new T.Vector3(),buffer=new T.Vector2()
  let near=true
  mesh.onBeforeRender=(renderer,_scene,camera)=>{
    position.setFromMatrixPosition(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    const {elements}=mesh.matrixWorld
    const scale=Math.hypot(elements[4],elements[5],elements[6])
    const height=.27*scale*camera.projectionMatrix.elements[5]*renderer.getDrawingBufferSize(buffer).y*.5
    const next=position.z>=0||height>-position.z*(near?21:27)
    if(next===near)return
    near=next
    geometry.setDrawRange(near?0:detailed,near?detailed:reduced)
  }
}

export function makeFace(parent:T.Object3D,index:number,simple=false){
  const [cx,eyes,lips,chin,radius,width,length,jawWidth]=faces[index]
  const top=Math.floor(index/4)*362+5
  const beard=index===1
  const geometry=new T.BufferGeometry()
  const vertices:number[]=[],indices:number[]=[],tints:number[]=[],uv:number[]=[],jaw:number[]=[],lid:number[]=[]
  // Concentrate vertices around the front quarter of the face.
  const segments=simple?24:56
  for(let j=0;j<profile.length;j++){
    const [y,r,forward,zc,bridge=0]=profile[j]
    const v=y>=38?eyes-(y-38)*1.32:y>=-43?lerp(eyes,lips,(38-y)/81):lerp(lips,chin,(-43-y)/47)
    for(let i=0;i<=segments;i++){
      const span=(i/segments*2-1)*PI
      const a=span-.4*sin(span),f=cos(a),s=sin(a)
      const front=step(f,.03,.64)
      const x=r*s*lerp(jawWidth,1,step(y,-65,7)),side=abs(x)
      const socket=gaussian(side-35,22)*gaussian(y-37,14)
      const cheek=gaussian(side-49,23)*gaussian(y-14,22)
      const mouth=gaussian(side,23)*front
      const gape=(1-step(side,9,29))*front
      const nose=bridge*gaussian(x,10+4*gaussian(y+11,10))
        +9*gaussian(side-14,6)*gaussian(y+13,5)
      let z=zc+(f>0?forward-zc:min(117,(forward-zc)*lerp(.47,1.23,step(y,-60,1))))*f
      z+=front*(nose-6.4*socket+6.1*cheek+2.7*gaussian(side-31,23)*gaussian(y-55,8))
      z+=mouth*(3*gaussian(y+42,11)+3*gaussian(y+73,10))
      if(beard)z+=front*6*(1-step(y,-36,3))
      const yy=y-(beard?18:0)*(1-step(y,-88,-45))
      vertices.push(x*.001*width,yy*.001*length,z*.001)

      const temple=(1-step(f,-.3,.14))*step(y,4,27)
      const u=cx+radius*s*min(1,r/78)*lerp(.52,1,step(f,.12,.57))
      const tx=lerp(u,cx,temple)
      const ty=lerp(lerp(eyes+37,clamp(v,top,chin-2),step(f,-.21,.37)),top+5,temple)
      uv.push(tx/1448,1-ty/1086)
      const inside=j===8?gape:0
      const edge=lerp(1,index===8?.42:.042,temple)*lerp(.64,1,step(f,-.09,.35))
      const occlusion=(1-.21*socket*front)*edge
      tints.push(occlusion*(1-inside*.95),occlusion*(1-inside*.99),occlusion*(1-inside*.987))
      const drop=lerp(1-step(y,-66,-34),j<8?1:j===8?.5:0,gape)
      const lower=drop*(.48*front+.52*gape)
      jaw.push(0,-.008*lower+.001*(1-drop)*gape*gaussian(y+42,7),-.002*lower)
      const closure=clamp(33-y,-5,5)*(1-step(abs(y-35),7,18))*(1-step(abs(side-35),12,23))*front
      lid.push(0,closure*.001,0)
      if(i&&j){
        const k=j*(segments+1)+i
        indices.push(k-segments-2,k-segments-1,k,k,k-1,k-segments-2)
      }
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  geometry.morphTargetsRelative=true
  geometry.morphAttributes.position=[new T.Float32BufferAttribute(jaw,3),new T.Float32BufferAttribute(lid,3)]
  geometry.computeVertexNormals()
  const head=new T.Mesh(geometry,skin)
  if(simple)projectedDetail(head,indices,segments,[0,2,4,6,7,8,9,10,12,14,16,18,20,22,24,26,28,30,32,34])
  parent.add(head)
  head.add(hairCap(index,width,length,simple))
  const expression=head.morphTargetInfluences!
  const period=3.14+(index*1.419)%2.32
  return {head,animate(time:number,speech:number){
    const phase=(time+index*.923+.39)%period
    expression[0]=speech
    expression[1]=step(phase,0,.061)*(1-step(phase,.074,.18))
  }}
}

const hairMaterial=new T.MeshPhongMaterial({vertexColors:true,shininess:22,specular:0x141311,side:T.DoubleSide})
function hairCap(index:number,width:number,length:number,simple:boolean){
  const geo=new T.BufferGeometry()
  const v:number[]=[],rgb:number[]=[],ix:number[]=[]
  const tone=new T.Color(index===8?0x888381:index===3?0x291917:index===7?0x292327:0x171619)
  const columns=simple?32:80,rows=simple?7:13
  const short=index===4,flow=index===2||index===6,sidePart=index===10
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const q=j/rows,a=(i/columns-.5)*2*PI
    const t=cos(a),s=sin(a)
    let hairline=lerp(-.023,.037,step(t,-.84,.07))+.105*step(t,.18,.7)
    if(flow)hairline-=(index===2?.027:.044)*gaussian(a+.52,.44)
    hairline+=.003*sin(13*a)+.002*sin(31*a)
    if(short)hairline+=.007
    const h=lerp(hairline,.18,1-(1-q)**1.5)
    const k=Math.sqrt(max(0,1-((max(h,.062)-.062)/.118)**2))
    const lock=.0018*sin(i*2.36+q*1.6)+.0011*cos(i*1.74+q*3.5)
    const bend=q*(flow?-.57:sidePart?.47:.165)
    const taper=lerp(.8,1,step(h,-.022,.047))
    const x=k*(.101+lock)*sin(a+bend)*taper
    const z=k*(.131+lock)*cos(a+bend)*taper-.008
    v.push(x*width,(h+(short?.002:.009)*q)*length,z)
    const grey=sidePart&&abs(s)>.72&&i%4===0?.082:0
    const glint=.76+.3*sin(i*3.482+q)+.16*cos(i*.936)
    rgb.push(tone.r*glint+grey,tone.g*glint+grey,tone.b*glint+grey)
    if(i&&j){
      const n=j*(columns+1)+i
      ix.push(n-columns-2,n-columns-1,n,n,n-1,n-columns-2)
    }
  }
  geo.setIndex(ix)
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.computeVertexNormals()
  const hair=new T.Mesh(geo,hairMaterial)
  if(simple)projectedDetail(hair,ix,columns,[0,2,4,6,7])
  return hair
}
