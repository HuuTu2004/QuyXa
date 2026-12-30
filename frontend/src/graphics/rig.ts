import * as T from 'three'
import coatURL from './coats.webp'
import kitURL from './travel.webp'

const {sin,cos,PI}=Math
function cloth(url:string){
  const atlas=new T.TextureLoader().load(url)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=4
  return new T.MeshPhongMaterial({
    map:atlas,vertexColors:true,specular:0x0c0b09,shininess:13,
    emissive:0x393b3c,emissiveMap:atlas
})
}
const textile=cloth(coatURL),travel=cloth(kitURL)
export type Joint = T.Bone & {number:number;bindPoint:T.Vector3}

function twoJointMaterial(material:T.MeshPhongMaterial){
  // Puppet vertices only use x and y weights, including blended joints.
  // Avoid fetching bone matrices for the two weights that are always zero.
  material.onBeforeCompile=shader=>{
    for(const chunk of ['skinbase_vertex','skinnormal_vertex','skinning_vertex'] as const){
      const source=T.ShaderChunk[chunk].split('\n').filter(line=>!/boneMat[ZW]/.test(line)).join('\n')
      shader.vertexShader=shader.vertexShader.replace('#include <'+chunk+'>',source)
    }
  }
  material.customProgramCacheKey=()=>'two-joint-rig'
  return material
}
let softwareFabrics:T.MeshPhongMaterial[]|undefined

// Construct a single skinned mesh for the body and all its clothing. Each
// section has its own joint. Bind positions use the same upright rest pose.
export function puppet(simple:boolean) {
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[],joints:number[]=[],weights:number[]=[],bones:Joint[]=[]
  const uv:number[]=[],tailoring:number[]=[],gear:number[]=[]
  const matrix=new T.Matrix4(),point=new T.Vector3()
  function bone(parent:Joint|null,x=0,y=0,z=0) {
    const b=Object.assign(new T.Bone(),{bindPoint:new T.Vector3(),number:bones.length})
    b.position.set(x,y,z)
    if(parent)parent.add(b)
    b.bindPoint.copy(b.position)
    if(parent)b.bindPoint.add(parent.bindPoint)
    bones.push(b)
    return b
  }
  const root=bone(null)
  function patch(joint:Joint,tint:number,columns:number,rows:number,at:(angle:number,t:number,row:number,column:number)=>number[],x=0,y=0,z=0,rx=0,ry=0,rz=0,blendWith?:Joint,travelFabric=false,closedEnds=false) {
    if(simple)columns=Math.min(columns,columns>=16?12:7)
    const base=vertices.length/3,shade=new T.Color(tint)
    matrix.makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z)
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const [a,b,c,dye=1,u=0,v=0,weight=0,second=blendWith?.number??0]=at(i*PI*2/columns,j/rows,j,i)
      point.set(a,b,c).applyMatrix4(matrix).add(joint.bindPoint)
      vertices.push(point.x,point.y,point.z)
      const variation=dye*(.945+.11*sin(vertices.length*9.4275))
      colors.push(shade.r*variation,shade.g*variation,shade.b*variation)
      uv.push(u,v)
      joints.push(joint.number,second,0,0)
      weights.push(1-weight,weight,0,0)
      if(i&&j){
        const k=base+j*(columns+1)+i
        const surface=travelFabric?gear:u?tailoring:indices
        if(!closedEnds||j>1)surface.push(k-columns-2,k-columns-1,k)
        if(!closedEnds||j<rows)surface.push(k,k-1,k-columns-2)
      }
    }
  }
  function oval(joint:Joint,tint:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,n=8) {
    patch(joint,tint,n,simple?3:6,(a:number,t:number)=>{
      const r=sin(t*PI)
      return [w*r*sin(a),-h*cos(t*PI),d*r*cos(a)]
    },x,y,z,rx,ry,rz,undefined,false,simple)
  }
  // Profile rows run from low to high: y, x radius, z radius, z offset, shade.
  function loft(joint:Joint,tint:number,profile:number[][],n=12,x=0,y=0,z=0,rx=0) {
    patch(joint,tint,n,profile.length-1,(a:number,_t:number,j:number)=>{
      const [h,w,d=w,offset=0,dye=1]=profile[j]
      return [w*sin(a),h,d*cos(a)+offset,dye]
    },x,y,z,rx)
  }
  function box(joint:Joint,tint:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0) {
    patch(joint,tint,4,3,(a:number,_t:number,j:number)=>{
      const radius=j===0||j===3?0:1
      return [Math.sign(sin(a+PI/4))*w*radius/2,(j<2?-.5:.5)*h,Math.sign(cos(a+PI/4))*d*radius/2]
    },x,y,z,rx,ry,rz,undefined,false,simple)
  }
  function finish() {
    const geo=new T.BufferGeometry()
    geo.setIndex(indices.concat(tailoring,gear))
    geo.addGroup(0,indices.length,0)
    geo.addGroup(indices.length,tailoring.length,1)
    geo.addGroup(indices.length+tailoring.length,gear.length,2)
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    geo.computeVertexNormals()
    const skin=new T.MeshPhongMaterial({
      vertexColors:true,specular:0x101212,shininess:16,emissive:0x0a1011
    })
    const fabrics=simple?(softwareFabrics??=[twoJointMaterial(textile.clone()),twoJointMaterial(travel.clone())]):[textile,travel]
    const model=new T.SkinnedMesh(geo,[simple?twoJointMaterial(skin):skin,...fabrics])
    model.add(root)
    model.bind(new T.Skeleton(bones))
    model.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.14)
    return model
  }
  return {root,bone,box,oval,loft,patch,finish}
}
