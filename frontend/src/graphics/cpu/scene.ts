import * as T from 'three'

/** Vertices contain homogeneous clip x/y/z/w, map u/v and sRGB tint r/g/b. */
export interface CpuDrawTarget {
  clear(color:T.Color):void
  triangles(vertices:Float32Array,indices:Uint16Array|Uint32Array|null,start:number,count:number,material:T.Material,indexVersion?:number):void
  lines(vertices:Float32Array,start:number,count:number,material:T.Material):void
}

const stride=9
const colorTable=Float32Array.from({length:4097},(_,i)=>encodeSRGB(i/1024))
function encodeSRGB(v:number){return v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055}
const srgb=(v:number)=>colorTable[Math.min(4096,(Math.max(0,v)*1024+.5)|0)]
const fogTable=Float32Array.from({length:1025},(_,i)=>1-Math.exp(-((i/128)**2)))
const black=new T.Color(0)
const white=new T.Color(0xffffff)
const quad=new Uint16Array([0,1,2,0,2,3])
const corners=[0,0,1,0,1,1,0,1]
const viewProjection=new T.Matrix4(),model=new T.Matrix4(),instance=new T.Matrix4(),clip=new T.Matrix4()
const skinMatrix=new T.Matrix4()
const normals=new T.Matrix3(),frustum=new T.Frustum()
const direction=new T.Vector3(),lightPosition=new T.Vector3(),center=new T.Vector3()
const instanceColor=new T.Color()
const spritePosition=new T.Vector3()
const instanceBounds=new T.Sphere()
const activeMorphs:(T.BufferAttribute|T.InterleavedBufferAttribute)[]=[]
const activeInfluences:number[]=[]

type Material = T.Material & {map?:T.Texture|null;color?:T.Color;emissive?:T.Color;emissiveIntensity?:number;fog?:boolean;vertexColors?:boolean}
type Drawable=T.Mesh|T.Line|T.Sprite
interface Draw {object:Drawable; material:Material; start:number; count:number; instanceId:number; depth:number; group:number; sequence:number}
interface Sun {x:number;y:number;z:number;r:number;g:number;b:number}
interface Bulb extends Sun {range:number;decay:number}
const opaque:Draw[]=[],transparent:Draw[]=[],reusable:Draw[]=[]
const suns:Sun[]=[],bulbs:Bulb[]=[]
let drawsUsed=0,sunCount=0,bulbCount=0
let focalPixels=0,frame=0
let vertexData=new Float32Array(0),lineData=new Float32Array(0)
const vertexViews=new Map<number,Float32Array>()
let seen=new Uint32Array(0),seenVersion=0
let uniqueScratch=new Uint32Array(0)
let ambientR=0,ambientG=0,ambientB=0,skyR=0,skyG=0,skyB=0,groundR=0,groundG=0,groundB=0
let fog:T.Fog|T.FogExp2|null=null

function absoluteDepth(matrix:T.Matrix4,camera:T.Camera){
  const m=matrix.elements,v=camera.matrixWorldInverse.elements
  return -(v[2]*m[12]+v[6]*m[13]+v[10]*m[14]+v[14])
}
function append(object:Drawable,material:Material,start:number,count:number,instanceId:number,depth:number,group:number){
  // Sky and cloud shaders are replaced by the scene's clear colour here.
  if(count<=0||!material.visible||material.opacity<=0||material instanceof T.ShaderMaterial)return
  const sequence=drawsUsed++
  const item=reusable[sequence]??={object,material,start,count,instanceId,depth,group,sequence}
  item.object=object;item.material=material;item.start=start;item.count=count
  item.instanceId=instanceId;item.depth=depth;item.group=group
  ;(material.transparent?transparent:opaque).push(item)
}
function gatherMesh(object:T.Mesh|T.Line,matrix:T.Matrix4,group:number,camera:T.Camera,instanceId=-1){
  const {geometry,material}=object
  const position=geometry.getAttribute('position')
  if(!position)return
  const length=geometry.index?.count??position.count
  let start=geometry.drawRange.start,end=Math.min(length,start+geometry.drawRange.count)
  const sphere=object instanceof T.SkinnedMesh?object.boundingSphere:geometry.boundingSphere
  let depth=absoluteDepth(matrix,camera)
  if(sphere){
    center.copy(sphere.center).applyMatrix4(matrix).applyMatrix4(camera.matrixWorldInverse)
    depth=-center.z
  }
  const detail=geometry.userData.projectedDetail as {detailed:number;reduced:number}|undefined
  if(detail&&start===0&&depth>0&&.27*matrix.getMaxScaleOnAxis()*focalPixels/depth<24){
    start=detail.detailed
    end=Math.min(length,start+detail.reduced)
  }
  if(Array.isArray(material)){
    for(const section of geometry.groups){
      const entry=material[section.materialIndex??0]
      const first=Math.max(start,section.start),last=Math.min(end,section.start+section.count)
      if(entry)append(object,entry,first,last-first,instanceId,depth,group)
    }
  }else append(object,material,start,end-start,instanceId,depth,group)
}

function readLight(light:T.Light){
  if(light.intensity<=0)return
  const {r,g,b}=light.color
  const power=light.intensity
  if(light instanceof T.HemisphereLight){
    skyR+=r*power;skyG+=g*power;skyB+=b*power
    groundR+=light.groundColor.r*power;groundG+=light.groundColor.g*power;groundB+=light.groundColor.b*power
  }else if(light instanceof T.AmbientLight){
    ambientR+=r*power;ambientG+=g*power;ambientB+=b*power
  }else if(light instanceof T.DirectionalLight){
    light.target.updateWorldMatrix(true,false)
    direction.setFromMatrixPosition(light.matrixWorld).sub(lightPosition.setFromMatrixPosition(light.target.matrixWorld)).normalize()
    const s=suns[sunCount++]??={x:0,y:0,z:0,r:0,g:0,b:0}
    s.x=direction.x;s.y=direction.y;s.z=direction.z;s.r=r*power;s.g=g*power;s.b=b*power
  }else if(light instanceof T.PointLight||light instanceof T.SpotLight){
    lightPosition.setFromMatrixPosition(light.matrixWorld)
    const p=bulbs[bulbCount++]??={x:0,y:0,z:0,r:0,g:0,b:0,range:0,decay:0}
    p.x=lightPosition.x;p.y=lightPosition.y;p.z=lightPosition.z
    p.r=r*power;p.g=g*power;p.b=b*power;p.range=light.distance;p.decay=light.decay
  }
}

function collect(object:T.Object3D,camera:T.Camera,group:number){
  if(!object.visible)return
  if(object.layers.test(camera.layers)){
    if(object instanceof T.Group)group=object.renderOrder
    if(object instanceof T.Light)readLight(object)
    else if(object instanceof T.InstancedMesh){
      const {geometry}=object
      if(!geometry.boundingSphere)geometry.computeBoundingSphere()
      for(let i=0;i<object.count;i++){
        object.getMatrixAt(i,instance)
        model.multiplyMatrices(object.matrixWorld,instance)
        if(object.frustumCulled&&geometry.boundingSphere){
          instanceBounds.copy(geometry.boundingSphere).applyMatrix4(model)
          if(!frustum.intersectsSphere(instanceBounds))continue
        }
        gatherMesh(object,model,group,camera,i)
      }
    }else if(object instanceof T.Mesh||object instanceof T.Line){
      if(!object.frustumCulled||frustum.intersectsObject(object))gatherMesh(object,object.matrixWorld,group,camera)
    }else if(object instanceof T.Sprite&&(!object.frustumCulled||frustum.intersectsSprite(object))){
      append(object,object.material,0,6,-1,absoluteDepth(object.matrixWorld,camera),group)
    }
  }
  for(const child of object.children)collect(child,camera,group)
}
const sortGroups=(a:Draw,b:Draw)=>a.group-b.group||a.object.renderOrder-b.object.renderOrder
const sortOpaque=(a:Draw,b:Draw)=>sortGroups(a,b)||a.depth-b.depth||a.sequence-b.sequence
const sortTransparent=(a:Draw,b:Draw)=>sortGroups(a,b)||b.depth-a.depth||a.sequence-b.sequence

function ensureVertices(count:number){
  if(vertexData.length>=count*stride)return
  const capacity=Math.max(count,Math.ceil(vertexData.length/stride*1.6),64)
  vertexData=new Float32Array(capacity*stride)
  seen=new Uint32Array(capacity)
  vertexViews.clear()
}
function viewVertices(count:number){
  let view=vertexViews.get(count)
  if(!view){
    view=vertexData.subarray(0,count*stride)
    vertexViews.set(count,view)
  }
  return view
}
interface VertexRange {count:number;vertices:Uint32Array}
const vertexRanges=new WeakMap<T.BufferAttribute,{version:number;ranges:Map<number,VertexRange>}>()
function verticesInRange(index:T.BufferAttribute,start:number,count:number){
  let cache=vertexRanges.get(index)
  if(!cache||cache.version!==index.version){
    cache={version:index.version,ranges:new Map()}
    vertexRanges.set(index,cache)
  }
  const saved=cache.ranges.get(start)
  if(saved?.count===count)return saved.vertices

  if(uniqueScratch.length<count)uniqueScratch=new Uint32Array(count)
  if(++seenVersion>0xffffffff){seen.fill(0);seenVersion=1}
  let used=0
  const {array}=index
  for(let i=start;i<start+count;i++){
    const id=array[i]
    if(seen[id]===seenVersion)continue
    seen[id]=seenVersion
    uniqueScratch[used++]=id
  }
  const vertices=uniqueScratch.slice(0,used)
  cache.ranges.set(start,{count,vertices})
  return vertices
}
function packedAttribute(attribute:T.BufferAttribute|T.InterleavedBufferAttribute|undefined,size:number){
  return attribute instanceof T.BufferAttribute&&!attribute.normalized&&attribute.itemSize===size?attribute.array:undefined
}
function mapMatrix(material:Material){
  const map=material.map
  if(map?.matrixAutoUpdate)map.updateMatrix()
  return map?.matrix.elements
}
function fogAmount(depth:number){
  if(fog instanceof T.FogExp2)return fogTable[Math.min(1024,(Math.max(0,depth)*fog.density*128)|0)]
  if(fog instanceof T.Fog){
    const t=Math.max(0,Math.min(1,(depth-fog.near)/(fog.far-fog.near)))
    return t*t*(3-2*t)
  }
  return 0
}
function strongestBulb(matrix:T.Matrix4,geometry:T.BufferGeometry){
  center.copy(geometry.boundingSphere?.center??direction.set(0,0,0)).applyMatrix4(matrix)
  // Large batches can cover the camera even when their centre is far away.
  const meshRadius=(geometry.boundingSphere?.radius??0)*matrix.getMaxScaleOnAxis()
  let best=-1,brightness=0
  for(let i=0;i<bulbCount;i++){
    const b=bulbs[i]
    const distance=Math.max(0,Math.hypot(center.x-b.x,center.y-b.y,center.z-b.z)-meshRadius)
    if(b.range&&distance>b.range)continue
    const score=(b.r+b.g+b.b)/(1+distance*distance)
    if(score>brightness){brightness=score;best=i}
  }
  return best<0?undefined:bulbs[best]
}
const bonesFor=new WeakMap<T.SkinnedMesh,{frame:number;data:Float32Array}>()
function boneTransforms(object:T.SkinnedMesh){
  const {bones,boneInverses}=object.skeleton
  let cache=bonesFor.get(object)
  if(!cache||cache.data.length!==bones.length*16){
    cache={frame:-1,data:new Float32Array(bones.length*16)}
    bonesFor.set(object,cache)
  }
  const {data}=cache
  if(cache.frame===frame)return data
  cache.frame=frame
  for(let i=0;i<bones.length;i++){
    skinMatrix.multiplyMatrices(bones[i].matrixWorld,boneInverses[i])
      .multiply(object.bindMatrix).premultiply(object.bindMatrixInverse)
    data.set(skinMatrix.elements,i*16)
  }
  return data
}

function writeVertices(draw:Draw,camera:T.Camera){
  const {object,material,instanceId}=draw
  if(object instanceof T.Sprite)return
  const {geometry}=object
  const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal')
  const uv=geometry.getAttribute(material.map?.channel?'uv'+material.map.channel:'uv')
  const color=material.vertexColors?geometry.getAttribute('color'):undefined
  const positions=packedAttribute(p,3),normalData=packedAttribute(n,3)
  const uvs=packedAttribute(uv,2),colors=packedAttribute(color,3)
  const morphPositions=geometry.morphAttributes.position
  const influences=object instanceof T.Mesh?object.morphTargetInfluences:undefined
  let baseWeight=1,morphCount=0
  if(morphPositions&&influences){
    for(let i=0;i<morphPositions.length;i++){
      const influence=influences[i]
      if(!influence)continue
      activeMorphs[morphCount]=morphPositions[i]
      activeInfluences[morphCount++]=influence
      if(!geometry.morphTargetsRelative)baseWeight-=influence
    }
  }
  activeMorphs.length=morphCount
  const drops=geometry.getAttribute('rainDrop')
  const rain=geometry.userData.rain as {elapsed:{value:number};bottom:number;height:number}|undefined
  const skin=object instanceof T.SkinnedMesh&&geometry.getAttribute('skinIndex')&&geometry.getAttribute('skinWeight')
  const boneId=skin?geometry.getAttribute('skinIndex'):undefined,weight=skin?geometry.getAttribute('skinWeight'):undefined
  const skinned=object instanceof T.SkinnedMesh&&skin?boneTransforms(object):undefined
  const ids=packedAttribute(boneId,4),weights=packedAttribute(weight,4)
  if(object instanceof T.InstancedMesh){
    object.getMatrixAt(instanceId,instance)
    model.multiplyMatrices(object.matrixWorld,instance)
    if(object.instanceColor)object.getColorAt(instanceId,instanceColor)
    else instanceColor.setRGB(1,1,1)
  }else{
    model.copy(object.matrixWorld)
    instanceColor.setRGB(1,1,1)
  }
  clip.multiplyMatrices(viewProjection,model)
  normals.getNormalMatrix(model)
  const c=clip.elements,m=model.elements,nm=normals.elements
  const tex=mapMatrix(material)
  const tint=material.color??white,emissive=material.emissive??black
  const er=emissive.r*(material.emissiveIntensity??1),eg=emissive.g*(material.emissiveIntensity??1),eb=emissive.b*(material.emissiveIntensity??1)
  const r=tint.r*instanceColor.r,g=tint.g*instanceColor.g,b=tint.b*instanceColor.b
  const unlit=object instanceof T.Line||material instanceof T.MeshBasicMaterial||!n
  const bulb=unlit?undefined:strongestBulb(model,geometry)
  const bulbRange=bulb?.range?1/(bulb.range*bulb.range):0
  const view=camera.matrixWorldInverse.elements
  const fogged=material.fog!==false&&fog!==null
  const linearDepth=clip.elements[15]===1&&clip.elements[11]===0&&clip.elements[7]===0&&clip.elements[3]===0
  const zr=-(view[2]*m[0]+view[6]*m[1]+view[10]*m[2])
  const zg=-(view[2]*m[4]+view[6]*m[5]+view[10]*m[6])
  const zb=-(view[2]*m[8]+view[6]*m[9]+view[10]*m[10])
  const za=absoluteDepth(model,camera)
  ensureVertices(p.count)
  const vertices=geometry.index?verticesInRange(geometry.index,draw.start,draw.count):undefined
  const vertexCount=vertices?.length??draw.count
  for(let j=0;j<vertexCount;j++){
    const i=vertices?vertices[j]:draw.start+j,offset=i*3
    let x=positions?positions[offset]:p.getX(i)
    let y=positions?positions[offset+1]:p.getY(i)
    let z=positions?positions[offset+2]:p.getZ(i)
    if(morphCount){
      x*=baseWeight;y*=baseWeight;z*=baseWeight
      for(let k=0;k<morphCount;k++){
        const morph=activeMorphs[k],amount=activeInfluences[k]
        x+=morph.getX(i)*amount;y+=morph.getY(i)*amount;z+=morph.getZ(i)*amount
      }
    }
    if(rain&&drops){
      const fall=rain.elapsed.value*drops.getY(i)
      y+=Math.ceil((rain.bottom+drops.getX(i)-fall)/rain.height)*rain.height-fall
    }
    let nx=unlit?0:normalData?normalData[offset]:n.getX(i)
    let ny=unlit?1:normalData?normalData[offset+1]:n.getY(i)
    let nz=unlit?0:normalData?normalData[offset+2]:n.getZ(i)
    if(skinned&&ids&&weights){
      let px=0,py=0,pz=0,sx=0,sy=0,sz=0
      for(let k=i*4;k<i*4+4;k++){
        const w=weights[k]
        if(!w)continue
        const h=ids[k]*16
        px+=w*(skinned[h]*x+skinned[h+4]*y+skinned[h+8]*z+skinned[h+12])
        py+=w*(skinned[h+1]*x+skinned[h+5]*y+skinned[h+9]*z+skinned[h+13])
        pz+=w*(skinned[h+2]*x+skinned[h+6]*y+skinned[h+10]*z+skinned[h+14])
        if(unlit)continue
        sx+=w*(skinned[h]*nx+skinned[h+4]*ny+skinned[h+8]*nz)
        sy+=w*(skinned[h+1]*nx+skinned[h+5]*ny+skinned[h+9]*nz)
        sz+=w*(skinned[h+2]*nx+skinned[h+6]*ny+skinned[h+10]*nz)
      }
      x=px;y=py;z=pz;nx=sx;ny=sy;nz=sz
    }
    const at=i*stride
    vertexData[at]=c[0]*x+c[4]*y+c[8]*z+c[12]
    vertexData[at+1]=c[1]*x+c[5]*y+c[9]*z+c[13]
    vertexData[at+2]=c[2]*x+c[6]*y+c[10]*z+c[14]
    const w=c[3]*x+c[7]*y+c[11]*z+c[15]
    vertexData[at+3]=w
    if(tex&&uv){
      const u=uvs?uvs[2*i]:uv.getX(i),v=uvs?uvs[2*i+1]:uv.getY(i)
      vertexData[at+4]=tex[0]*u+tex[3]*v+tex[6]
      vertexData[at+5]=tex[1]*u+tex[4]*v+tex[7]
    }else{
      vertexData[at+4]=0;vertexData[at+5]=0
    }
    let ir=1,ig=1,ib=1
    if(!unlit){
      const wx=nm[0]*nx+nm[3]*ny+nm[6]*nz,wy=nm[1]*nx+nm[4]*ny+nm[7]*nz,wz=nm[2]*nx+nm[5]*ny+nm[8]*nz
      const inv=1/(Math.sqrt(wx*wx+wy*wy+wz*wz)||1)
      nx=wx*inv;ny=wy*inv;nz=wz*inv
      const hemi=.5+.5*ny,undertone=1-hemi
      ir=ambientR+skyR*hemi+groundR*undertone
      ig=ambientG+skyG*hemi+groundG*undertone
      ib=ambientB+skyB*hemi+groundB*undertone
      for(let k=0;k<sunCount;k++){
        const s=suns[k],f=Math.max(0,nx*s.x+ny*s.y+nz*s.z)
        ir+=s.r*f;ig+=s.g*f;ib+=s.b*f
      }
      if(bulb){
        const dx=bulb.x-(m[0]*x+m[4]*y+m[8]*z+m[12])
        const dy=bulb.y-(m[1]*x+m[5]*y+m[9]*z+m[13])
        const dz=bulb.z-(m[2]*x+m[6]*y+m[10]*z+m[14])
        const ds=Math.max(.025,dx*dx+dy*dy+dz*dz)
        const lambert=nx*dx+ny*dy+nz*dz
        if(lambert>0&&(!bulbRange||ds*bulbRange<1)){
          const edge=1-(ds*bulbRange)**2
          const f=lambert/Math.sqrt(ds)*edge*edge/(bulb.decay===0?1:ds)
          ir+=bulb.r*f;ig+=bulb.g*f;ib+=bulb.b*f
        }
      }
      const scale=1/Math.PI
      ir=ir*scale+.09;ig=ig*scale+.09;ib=ib*scale+.09
    }
    let cr=r*ir,cg=g*ig,cb=b*ib
    if(color){
      cr*=colors?colors[offset]:color.getX(i)
      cg*=colors?colors[offset+1]:color.getY(i)
      cb*=colors?colors[offset+2]:color.getZ(i)
    }
    cr+=er;cg+=eg;cb+=eb
    if(fogged&&fog){
      const f=fogAmount(linearDepth?x*zr+y*zg+z*zb+za:w)
      cr+=(fog.color.r-cr)*f;cg+=(fog.color.g-cg)*f;cb+=(fog.color.b-cb)*f
    }
    vertexData[at+6]=srgb(cr);vertexData[at+7]=srgb(cg);vertexData[at+8]=srgb(cb)
  }
  activeMorphs.length=0
}
function sprite(draw:Draw,camera:T.Camera,target:CpuDrawTarget){
  if(!(draw.object instanceof T.Sprite))return
  const {object}=draw,{material}=object
  const world=object.matrixWorld.elements,p=camera.projectionMatrix.elements,tex=mapMatrix(material)
  const scale=material.sizeAttenuation||camera instanceof T.OrthographicCamera?1:draw.depth
  const sx=Math.hypot(world[0],world[1],world[2])*scale,sy=Math.hypot(world[4],world[5],world[6])*scale
  spritePosition.set(world[12],world[13],world[14]).applyMatrix4(camera.matrixWorldInverse)
  const cos=Math.cos(material.rotation),sin=Math.sin(material.rotation)
  const f=material.fog?fogAmount(draw.depth):0,bg=fog?.color??black
  const r=srgb(material.color.r+(bg.r-material.color.r)*f)
  const g=srgb(material.color.g+(bg.g-material.color.g)*f)
  const b=srgb(material.color.b+(bg.b-material.color.b)*f)
  ensureVertices(4)
  for(let i=0;i<4;i++){
    const u=corners[2*i],v=corners[2*i+1]
    const dx=(u-object.center.x)*sx,dy=(v-object.center.y)*sy
    const x=spritePosition.x+cos*dx-sin*dy,y=spritePosition.y+sin*dx+cos*dy,z=spritePosition.z
    const at=i*stride
    vertexData[at]=p[0]*x+p[4]*y+p[8]*z+p[12]
    vertexData[at+1]=p[1]*x+p[5]*y+p[9]*z+p[13]
    vertexData[at+2]=p[2]*x+p[6]*y+p[10]*z+p[14]
    vertexData[at+3]=p[3]*x+p[7]*y+p[11]*z+p[15]
    vertexData[at+4]=tex?tex[0]*u+tex[3]*v+tex[6]:u
    vertexData[at+5]=tex?tex[1]*u+tex[4]*v+tex[7]:v
    vertexData[at+6]=r;vertexData[at+7]=g;vertexData[at+8]=b
  }
  target.triangles(viewVertices(4),quad,0,6,material)
}
function submit(draw:Draw,camera:T.Camera,target:CpuDrawTarget){
  const {object,material,start,count}=draw
  if(object instanceof T.Sprite){sprite(draw,camera,target);return}
  writeVertices(draw,camera)
  const indices=object.geometry.index?.array as Uint16Array|Uint32Array|undefined
  const vertices=viewVertices(indices?object.geometry.attributes.position.count:start+count)
  if(!(object instanceof T.Line)){
    target.triangles(vertices,indices??null,start,count,material,object.geometry.index?.version)
    return
  }
  const segments=object instanceof T.LineSegments
  if(segments&&!indices){target.lines(vertices,start,count,material);return}
  const pairs=segments?count/2|0:object instanceof T.LineLoop?count:count-1
  const size=pairs*2*stride
  if(lineData.length<size)lineData=new Float32Array(Math.max(size,lineData.length*2))
  for(let j=0;j<pairs;j++){
    const first=segments?j*2:j,second=segments?j*2+1:(j+1)%count
    const a=(indices?indices[start+first]:start+first)*stride,b=(indices?indices[start+second]:start+second)*stride
    for(let k=0;k<stride;k++){
      lineData[(j*2)*stride+k]=vertexData[a+k]
      lineData[(j*2+1)*stride+k]=vertexData[b+k]
    }
  }
  target.lines(lineData.subarray(0,size),0,pairs*2,material)
}

export function renderCpuScene(scene:T.Scene,camera:T.Camera,width:number,height:number,target:CpuDrawTarget):void{
  if(width<1||height<1)return
  frame++
  target.clear(scene.background instanceof T.Color?scene.background:black)
  scene.updateMatrixWorld()
  camera.updateWorldMatrix(true,false)
  viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(viewProjection,camera.coordinateSystem,camera.reversedDepth)
  focalPixels=height*.5*Math.abs(camera.projectionMatrix.elements[5])
  fog=scene.fog
  ambientR=ambientG=ambientB=0
  skyR=skyG=skyB=groundR=groundG=groundB=0
  opaque.length=transparent.length=drawsUsed=sunCount=bulbCount=0
  collect(scene,camera,0)
  opaque.sort(sortOpaque)
  transparent.sort(sortTransparent)
  for(const draw of opaque)submit(draw,camera,target)
  for(const draw of transparent)submit(draw,camera,target)
  // Pooled records should never keep disposed scenes alive.
  for(let i=0;i<drawsUsed;i++){
    reusable[i].object=null!
    reusable[i].material=null!
  }
  opaque.length=transparent.length=0
}
