import * as T from 'three'
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js'
import {canvasMap} from '../graphics/textures.ts'
import {clamp,lerp,lit,rand,step} from '../graphics/craft.ts'

type Point=readonly [number,number,number]
type Joint=readonly [number,number,number,number]

// Palm-up right hand. Each finger's last joint curls around the rim of the jade.
const fingers:Joint[][]=[
  [[.026,.028,-.012,.0125],[.033,.062,-.017,.0095],[.037,.079,-.008,.0085],[.034,.082,.008,.007]],
  [[.006,.035,-.016,.0115],[.012,.071,-.022,.0101],[.016,.090,-.014,.0088],[.014,.095,.004,.0075]],
  [[-.015,.033,-.016,.0112],[-.013,.067,-.024,.0095],[-.010,.085,-.017,.0084],[-.009,.091,-.002,.0072]],
  [[-.034,.024,-.013,.0103],[-.035,.051,-.02,.008],[-.032,.066,-.014,.0073],[-.03,.073,-.004,.0063]],
  [[.026,-.034,-.005,.018],[.047,-.018,.004,.0138],[.052,.007,.024,.011],[.026,.024,.033,.0094]]
]
const palm:readonly [Point,Point][]=[
  [[-.002,-.012,-.016],[.042,.052,.020]],
  [[-.013,-.031,-.014],[.031,.037,.021]],
  [[.021,-.026,-.004],[.021,.033,.0215]],
  [[-.023,-.017,-.007],[.016,.038,.0158]],
  [[.006,-.063,-.016],[.027,.027,.0165]]
]
const lengths=fingers.flatMap((finger,digit)=>finger.slice(1).map(([x,y,z,r],i)=>{
  const [ax,ay,az,ra]=finger[i]
  const dx=x-ax,dy=y-ay,dz=z-az
  return {digit,joint:i,ax,ay,az,ra,dx,dy,dz,dr:r-ra,projection:1/(dx*dx+dy*dy+dz*dz)}
}))

function union(a:number,b:number,seam:number){
  const overlap=Math.max(0,seam-Math.abs(a-b))
  return Math.min(a,b)-overlap*overlap/(4*seam)
}

function palmDistance(x:number,y:number,z:number){
  let distance=1
  for(const [[px,py,pz],[sx,sy,sz]] of palm){
    const dx=(x-px)/sx,dy=(y-py)/sy,dz=(z-pz)/sz
    distance=union(distance,(Math.sqrt(dx*dx+dy*dy+dz*dz)-1)*sz,.012)
  }
  return distance
}

function skinSurface(x:number,y:number,z:number){
  let distance=palmDistance(x,y,z)
  for(const {ax,ay,az,ra,dx,dy,dz,dr,projection} of lengths){
    const px=x-ax,py=y-ay,pz=z-az
    const t=clamp((px*dx+py*dy+pz*dz)*projection,0,1)
    const ex=px-dx*t,ey=py-dy*t,ez=pz-dz*t
    distance=union(distance,Math.sqrt(ex*ex+ey*ey+ez*ez)-ra-dr*t,.0038)
  }
  return distance
}

const skinCenter=new T.Vector3(.004,.012,-.006)
const skinSize=new T.Vector3(.079,.117,.067)
const wristBase=new T.Vector3(.006,-.063,-.016)
let skinGeometry:T.BufferGeometry|undefined

function skinWeights(geometry:T.BufferGeometry){
  const positions=geometry.getAttribute('position')
  const indices=new Uint16Array(positions.count*4)
  const weights=new Float32Array(positions.count*4)
  for(let v=0;v<positions.count;v++){
    const x=positions.getX(v),y=positions.getY(v),z=positions.getZ(v)
    let nearest=Infinity,digit=0,along=0
    for(const {ax,ay,az,ra,dx,dy,dz,dr,projection,digit:owner,joint} of lengths){
      const px=x-ax,py=y-ay,pz=z-az
      const t=clamp((px*dx+py*dy+pz*dz)*projection,0,1)
      const gap=Math.hypot(px-dx*t,py-dy*t,pz-dz*t)-ra-dr*t
      if(gap<nearest){nearest=gap;digit=owner;along=joint+t}
    }
    // The web of the hand blends into the palm. Overlapping weights at the
    // knuckles let the skin crease instead of exposing separate finger meshes.
    const finger=step(palmDistance(x,y,z)-nearest,-.008,.009)*step(along,0,.39)
    const palm=step(y,-.087,-.045)
    const distal=along>1.66
    const next=distal?step(along,1.73,2.25):step(along,.72,1.28)
    const bone=2+digit*3+Number(distal)
    indices.set([0,1,bone,bone+1],v*4)
    weights.set([(1-palm)*(1-finger),palm*(1-finger),finger*(1-next),finger*next],v*4)
  }
  geometry.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
  geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
}

function buildSkin(material:T.MeshPhongMaterial){
  const surface=new MarchingCubes(64,material,false,false,21000)
  surface.isolation=0
  for(let z=0;z<surface.size;z++)for(let y=0;y<surface.size;y++)for(let x=0;x<surface.size;x++){
    surface.setCell(x,y,z,-skinSurface(
      skinCenter.x+skinSize.x*(x/surface.halfsize-1),
      skinCenter.y+skinSize.y*(y/surface.halfsize-1),
      skinCenter.z+skinSize.z*(z/surface.halfsize-1)
    ))
  }
  surface.update()
  const geometry=new T.BufferGeometry()
  const count=surface.count
  geometry.setAttribute('position',new T.BufferAttribute(surface.positionArray.slice(0,count*3),3))
  geometry.setAttribute('normal',new T.BufferAttribute(surface.normalArray.slice(0,count*3),3))
  geometry.scale(skinSize.x,skinSize.y,skinSize.z).translate(skinCenter.x,skinCenter.y,skinCenter.z)
  const positions=geometry.getAttribute('position')
  const uv=new Float32Array(count*2)
  for(let i=0;i<count;i++){
    uv[i*2]=(positions.getX(i)-skinCenter.x)/skinSize.x*.5+.5
    uv[i*2+1]=(positions.getY(i)-skinCenter.y)/skinSize.y*.5+.5
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  skinWeights(geometry)
  surface.geometry.dispose()
  return geometry
}

function skinTexture(){
  const random=rand(6043)
  return canvasMap(512,768,(c,w,h)=>{
    const px=(x:number)=>((x-skinCenter.x)/skinSize.x*.5+.5)*w
    const py=(y:number)=>(.5-(y-skinCenter.y)/skinSize.y*.5)*h
    c.fillStyle='#b98570';c.fillRect(0,0,w,h)
    function blush(x:number,y:number,r:number,color:string){
      const u=px(x),v=py(y)
      const grad=c.createRadialGradient(u,v,0,u,v,r)
      grad.addColorStop(0,color);grad.addColorStop(1,'#b9857000')
      c.fillStyle=grad;c.fillRect(u-r,v-r,r*2,r*2)
    }
    blush(.021,-.026,105,'#e2b498b0')
    blush(-.021,-.033,80,'#cc9f83a0')
    blush(.015,.028,120,'#bd766496')
    for(const finger of fingers){
      const [x,y]=finger[2]
      blush(x,y,42,'#a767629f')
      blush(finger[3][0],finger[3][1],28,'#cf8d79a8')
    }
    for(let i=0;i<12000;i++){
      c.fillStyle=i%2?'#542e2816':'#f7ccb817'
      c.fillRect(random()*w,random()*h,.3+1.6*random(),.45+1.1*random())
    }
    function crease(a:Point,b:Point,color:string,width:number){
      c.strokeStyle=color;c.lineWidth=width;c.lineCap='round'
      c.beginPath()
      c.moveTo(px(a[0]),py(a[1]))
      c.bezierCurveTo(px(a[0]*.77),py(a[1]+a[2]),px(b[0]*.76),py(b[1]+b[2]),px(b[0]),py(b[1]))
      c.stroke()
    }
    crease([.034,.019,-.004],[-.031,.01,-.023],'#66362858',2)
    crease([.026,.026,.012],[-.032,.031,-.007],'#713d2f53',1.4)
    crease([.033,-.048,-.006],[.028,.01,-.04],'#74413664',2.15)
    crease([.034,-.052,-.008],[-.024,-.052,-.001],'#69443847',1.3)
    for(const finger of fingers){
      const [x,y]=finger[1]
      crease([x-.006,y-.001,.003],[x+.006,y,0],'#75433940',1.2)
      crease([x-.005,y-.004,.002],[x+.005,y-.003,0],'#75433926',.9)
    }
  })
}

function fingernail(finger:Joint[],thumb:boolean,material:T.MeshPhongMaterial){
  const [dx,dy,dz]=finger[2], [tx,ty,tz]=finger[3]
  const distal=new T.Vector3(dx,dy,dz)
  const tip=new T.Vector3(tx,ty,tz)
  const tangent=new T.Vector3().subVectors(tip,distal).normalize()
  const outward=thumb?new T.Vector3(.26,.49,1):new T.Vector3(.07,.89,-.43)
  outward.addScaledVector(tangent,-outward.dot(tangent)).normalize()
  const across=new T.Vector3().crossVectors(tangent,outward).normalize()
  const center=distal.lerp(tip,thumb?.63:.65)
  const point=new T.Vector3(),color=new T.Color()
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
  const segments=24,rings=5
  const width=finger[3][3]*.73,long=thumb?.009:.007
  for(let ring=0;ring<=rings;ring++){
    const radius=ring/rings
    for(let j=0;j<segments;j++){
      const a=j/segments*Math.PI*2
      const tipSide=Math.sin(a)
      const u=Math.cos(a)*width*radius*(.94+.11*tipSide)
      const v=tipSide*long*radius
      point.copy(center).addScaledVector(across,u).addScaledVector(tangent,v)
      let from=0,to=.024
      for(let k=0;k<10;k++){
        const t=(from+to)*.5
        if(skinSurface(point.x+outward.x*t,point.y+outward.y*t,point.z+outward.z*t)>0)to=t
        else from=t
      }
      point.addScaledVector(outward,from+.00047+(1-radius)*.00036)
      vertices.push(point.x,point.y,point.z)
      color.setHex(tipSide>.54&&radius>.74?0xe2bda1:0xc39383)
      color.multiplyScalar(.91+.09*(1-radius))
      colors.push(color.r,color.g,color.b)
      if(ring>0){
        const curr=ring*segments+j,next=ring*segments+(j+1)%segments
        indices.push(curr-segments,next-segments,curr,next-segments,next,curr)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry,material)
}

function jacketSleeve(){
  const random=rand(386)
  const texture=canvasMap(128,384,(c,w,h)=>{
    c.fillStyle='#383b35';c.fillRect(0,0,w,h)
    for(let i=0;i<4400;i++){
      c.fillStyle=i%3?'#b5ab8229':'#05090664'
      c.fillRect(random()*w,random()*h,.25+random()*2,.5+random()*2.6)
    }
    for(const x of [3,113]){
      c.fillStyle='#141917';c.fillRect(x,0,2,h)
      c.fillStyle='#787563';for(let y=0;y<h;y+=8)c.fillRect(x+3,y,.7,3)
    }
  })
  const material=lit(0xffffff,texture,{shininess:6,bumpMap:texture,bumpScale:.0024})
  const curve=new T.CatmullRomCurve3([
    new T.Vector3(.008,-.07,-.017),new T.Vector3(.026,-.126,.001),
    new T.Vector3(.062,-.236,.064),new T.Vector3(.165,-.445,.246),
    new T.Vector3(.238,-.599,.327)
  ])
  const positions:number[]=[],uv:number[]=[],indices:number[]=[]
  const rings=28,sides=32
  const side=new T.Vector3(),depth=new T.Vector3(),reference=new T.Vector3(0,0,1),pos=new T.Vector3()
  for(let i=0;i<=rings;i++){
    const t=i/rings,center=curve.getPoint(t),axis=curve.getTangent(t)
    side.crossVectors(axis,reference).normalize()
    depth.crossVectors(axis,side).normalize()
    for(let j=0;j<=sides;j++){
      const a=j/sides*Math.PI*2
      const seam=.0034*Math.exp(-(((t-.055)/.018)**2))
      const crumple=.0037*Math.sin(10*a+49*t)*Math.exp(-9*t)+.0028*Math.cos(a*5-17*t)
      const radius=lerp(.029,.07,t)+seam+crumple
      pos.copy(center).addScaledVector(side,radius*Math.cos(a)).addScaledVector(depth,.767*radius*Math.sin(a))
      positions.push(pos.x,pos.y,pos.z)
      uv.push(j/sides,1-t)
      if(i>0&&j<sides){
        const index=i*(sides+1)+j,start=index-sides-1
        indices.push(start,start+1,index,index,start+1,index+1)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry,material)
}

export function playerHand(parent:T.Object3D){
  const hand=new T.Group()
  parent.add(hand)
  const texture=skinTexture()
  const skin=lit(0xffffff,texture,{bumpMap:texture,bumpScale:.001,specular:0x42302a,shininess:19,emissive:0x160905})
  skinGeometry??=buildSkin(skin)
  const mesh=new T.SkinnedMesh(skinGeometry.clone(),skin)
  const forearm=new T.Bone(),wrist=new T.Bone()
  wrist.position.copy(wristBase)
  forearm.add(wrist)
  mesh.add(forearm)
  const enamel=lit(0xffffff,null,{vertexColors:true,side:T.DoubleSide,specular:0x594b44,shininess:35})
  const skeleton=[forearm,wrist]
  const digits=fingers.map((finger,digit)=>{
    let parent=wrist,last=wristBase
    const chain=finger.slice(0,3).map(([x,y,z])=>{
      const position=new T.Vector3(x,y,z)
      const joint=new T.Bone()
      joint.position.subVectors(position,last)
      parent.add(joint)
      skeleton.push(joint)
      parent=joint
      last=position
      return joint
    })
    const nail=fingernail(finger,digit===4,enamel)
    nail.position.copy(last).negate()
    chain[2].add(nail)
    return chain
  })
  hand.add(mesh)
  mesh.bind(new T.Skeleton(skeleton))
  hand.add(jacketSleeve())
  return {
    hand,wrist,
    pose(grip:number,pitch:number,roll:number){
      wrist.rotation.set(pitch,roll*.52,roll)
      for(const [i,[knuckle,middle,tip]] of digits.entries()){
        if(i===4){
          knuckle.rotation.set(.06*grip,-.24*grip,-.12*grip)
          middle.rotation.set(.08*grip,-.14*grip,-.08*grip)
          tip.rotation.y=-.15*grip
        }else{
          const strength=.76+i*.085
          knuckle.rotation.set(.16*grip*strength,0,(1.5-i)*.041*grip)
          middle.rotation.x=.29*grip*strength
          tip.rotation.x=.21*grip*strength
        }
      }
    }
  }
}

export function jadeGrip(camera:T.PerspectiveCamera,jewel:T.Group){
  const rig=playerHand(camera)
  rig.hand.position.set(.19,-.264,-.51)
  jewel.scale.setScalar(.49)
  jewel.position.set(-.041,.046,.011).sub(wristBase)
  jewel.rotation.set(-.16,-.19,-.25)
  rig.wrist.add(jewel)
  return {...rig,jewel}
}
