import * as T from 'three'
import {canvasMap} from '../graphics/textures.ts'
import {kit,rand,flat,step} from '../graphics/craft.ts'
import {breach,windows,breaksAt,panePosition} from './direction.ts'

const {PI,sin,cos}=Math

// Run the fractures outwards in polar coordinates. Adjacent radial fractures
// share nodes so the shorter joining cracks bound real slivers of safety glass.
export function fracture(w:number,h:number,u:number,v:number,seed:number,pierced=false){
  const rng=rand(seed)
  return canvasMap(w,h,c=>{
    const scale=h/560,x0=w*u,y0=h*v
    c.translate(x0,y0);c.scale(scale,scale)
    function cut(points:[number,number][],width:number,shine:number){
      c.beginPath();c.moveTo(...points[0])
      for(const p of points.slice(1))c.lineTo(...p)
      c.strokeStyle='rgba(3,12,16,.82)';c.lineWidth=width+.96;c.stroke()
      c.save();c.translate(.7,-.91)
      c.strokeStyle='rgba(199,244,244,'+shine+')';c.lineWidth=width;c.stroke()
      c.restore()
    }
    const n=pierced?24:16
    const spokes=[]
    for(let i=0;i<n;i++){
      const a=(i+rng()*.69)*2*PI/n
      const line:[number,number][]=[[0,0]]
      for(const r of [13,29,49,75,108,146,199,260,361,474,615,770,982,1219]){
        const d=a+(rng()-.5)*.109,rr=r*(.86+.24*rng())
        line.push([cos(d)*rr,sin(d)*rr])
      }
      spokes.push(line)
    }
    for(let i=0;i<n;i++){
      const a=spokes[i],b=spokes[(i+1)%n]
      const extent=rng()<.65?15:7+Math.floor(rng()*6)
      cut(a.slice(0,extent),rng()*1.68+.72,.75+rng()*.25)
      for(let j=1;j<extent;j++){
        const [x,y]=a[j],[dx,dy]=b[j]
        if(rng()<.69-j*.047){
          cut([[x,y],[(x+dx)*.507+rng()*4,(y+dy)*.507],[dx,dy]],rng()+.51,.42+rng()*.46)
          c.beginPath();c.moveTo(x,y);c.lineTo(dx,dy);c.lineTo(...a[j-1]);c.closePath()
          c.fillStyle='rgba(137,220,232,'+rng()*.17+')';c.fill()
        }
        if(rng()<.43)cut([[x,y],[x+(dx-x)*.51,y+(dy-y)*.37],[(x+dx)*.593,(y+dy)*.566]],.82,.7)
      }
    }
    for(let i=0;i<95;i++){
      c.save();c.rotate(2*PI*rng())
      const y=18+rng()**2*126
      c.fillStyle='#d2f6ebaf';c.fillRect(rng()*37,y,.8+rng()*2,3+rng()*15)
      c.restore()
    }
    if(pierced){
      c.beginPath()
      for(const [i,a] of spokes.entries()){
        const vertex=a[i%2?4:5]
        if(i)c.lineTo(...vertex)
        else c.moveTo(...vertex)
        c.lineTo(...spokes[(i+1)%n][3])
      }
      c.closePath();c.globalCompositeOperation='destination-out';c.fill()
      c.globalCompositeOperation='source-over'
      c.strokeStyle='#07151b';c.lineWidth=8;c.stroke()
      c.strokeStyle='#ecffff';c.lineWidth=3.2;c.stroke()
      for(let i=0;i<n;i++){
        const [x,y]=spokes[i][i%2?4:5]
        const [tx,ty]=spokes[(i+1)%n][3]
        c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty)
        c.lineTo(...spokes[i][6]);c.closePath()
        c.fillStyle=i%3?'#85c5c561':'#dafaff90';c.fill()
      }
      c.fillStyle='#710c0c99'
      for(let i=0;i<24;i++){
        const x=rng()*129-65,y=65+rng()*37
        const trail=rng()**3*106
        c.fillRect(x,y,.71+rng()*3.31,trail)
      }
    }
  })
}

export function glassShower(scene:T.Scene,origin=breach){
  const rng=rand(606)
  const g=new T.TetrahedronGeometry(.048)
  const m=new T.MeshPhongMaterial({color:0xadf0ed,specular:0xffffff,shininess:9,side:T.DoubleSide,transparent:true,opacity:.77})
  const mesh=new T.InstancedMesh(g,m,78)
  const parts=Array.from({length:mesh.count},()=>({
    x:rng()*.32-.16,y:rng()*.32-.16,vx:rng()*4-2,vy:rng()*4.15-1,vz:1.32+rng()*3.94,
    delay:.15*rng(),length:.49+rng()*1.64,width:.27+rng()*.59
  }))
  mesh.frustumCulled=false;scene.add(mesh)
  const temp=new T.Object3D()
  return (elapsed:number)=>{
    mesh.visible=elapsed>=0&&elapsed<1.46
    if(!mesh.visible)return
    for(const [i,p] of parts.entries()){
      const t=Math.max(0,elapsed-p.delay)
      temp.position.set(origin.x+p.x+p.vx*t,origin.y+p.y+p.vy*t-4.92*t*t,origin.z+p.vz*t)
      temp.rotation.set(i+7*t,i*5+t*17,i*13-t*8)
      temp.scale.set(p.width,p.length,.077)
      temp.updateMatrix()
      mesh.setMatrixAt(i,temp.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}

export function createFractures(scene:T.Scene,windshield:T.MeshBasicMaterial){
  const {panel}=kit(scene)
  const maps=new Map()
  function pane(at:number,x:number,y:number,z:number,width:number,height:number,angle:number,u:number,v:number,seed:number,through=false){
    if(!maps.has(seed))maps.set(seed,fracture(angle?512:1536,angle?512:720,u,v,seed,through))
    const m=flat(0xffffff,maps.get(seed),{transparent:true,depthWrite:false})
    const obj=panel(m,x,y,z,width,height)
    obj.rotation.y=angle
    obj.renderOrder=2
    return (t:number)=>{
      obj.visible=t>=at
      if(obj.visible)m.opacity=.69+(.29-.28*step(t,at,at+.34))
    }
  }
  const plates=windows.map(([at,side,i,u,v],j)=>{
    const {x,z}=panePosition(side,i)
    return pane(at,x,1.416,z,1.049,1.092,-side*PI/2,u,v,514+j%5)
  })
  plates.push(pane(8.94,0,1.47,-2.098,2.53,1.123,0,.275,.39,61))
  plates.push(pane(9.8,0,1.47,-2.094,2.53,1.123,0,.739,.58,17))
  plates.push(pane(breaksAt,0,1.47,breach.z,2.53,1.123,0,.5+breach.x/2.53,.5+(1.47-breach.y)/1.123,319,true))
  const scatter=glassShower(scene)
  let broken=false
  return (t:number)=>{
    for(const update of plates)update(t)
    if(!broken&&t>=breaksAt&&windshield.map){
      broken=true
      const map=windshield.map
      const c=map.image.getContext('2d')
      c.globalCompositeOperation='destination-out'
      c.beginPath();c.arc(595,265,71,0,2*PI);c.fill()
      map.needsUpdate=true
    }
    scatter(t-breaksAt)
  }
}
