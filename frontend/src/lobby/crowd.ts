import {floorHeight,hall,manorPlan} from './movement.ts'
import * as T from 'three'
import {animateGuest,companionFactory} from '../graphics/companions.ts'
import {radial} from '../graphics/textures.ts'

const {sin,cos,hypot,abs,min,max,atan2}=Math
export interface Member {slot:number; id:number; name:string}

function stairsBlockLabel(a:T.Vector3,b:T.Vector3){
  const near=min(a.z,b.z),far=max(a.z,b.z)
  for(const {from,to} of hall.flights){
    if(far<=from||near>=to)continue
    const slope=(b.x-a.x)/(b.z-a.z)
    if(near<from&&from<far&&abs(a.x+(from-a.z)*slope)>1.55)return true
    if(near<to&&to<far&&abs(a.x+(to-a.z)*slope)>1.55)return true
  }
  return false
}

// Retain at most one avatar per server slot. A new occupant gets fresh motion
// state even when a reconnect reuses an existing skeleton.
export function createCrowd(scene:T.Scene,container:HTMLElement,simple:boolean,onStep:(position:T.Vector3,stride:number)=>void){
  const build=companionFactory(simple)
  type Guest=ReturnType<typeof add>
  const guests=new Map<number,Guest>()
  const point=new T.Vector3()
  const shadow=new T.MeshBasicMaterial({map:radial([[0,'#000e'],[.45,'#0009'],[1,'#0000']]),
    transparent:true,depthWrite:false})
  const footprint=new T.PlaneGeometry(1.1,.79).rotateX(-Math.PI/2)

  function add(slot:number){
    const rig=build(slot)
    const label=document.createElement('span')
    const text=document.createElement('bdi')
    label.append(text)
    label.hidden=true
    container.append(label)
    const shade=new T.Mesh(footprint,shadow)
    shade.position.y=.013
    rig.model.add(shade)
    rig.model.visible=false
    scene.add(rig.model)
    const guest={rig,label,text,slot,active:false,id:null as number|null,placed:false,x:0,z:0,yaw:0,phase:0,stride:0,depth:0,px:NaN,py:NaN}
    guests.set(slot,guest)
    return guest
  }
  function sync(entries:Member[]){
    for(const g of guests.values())g.active=false
    for(const {slot,name,id} of entries){
      const g=guests.get(slot)||add(slot)
      if(g.id!==id){
        Object.assign(g,{id,phase:0,stride:0,placed:false})
        g.text.textContent=name
      }
      g.active=true
    }
    for(const g of guests.values())if(!g.active){
      g.rig.model.visible=false
      g.label.hidden=true
      g.id=null
      g.text.textContent=''
    }
  }
  function target(slot:number,x:number,z:number,yaw:number){
    const g=guests.get(slot)
    if(!g?.active)return
    if(!g.placed){
      g.rig.model.position.set(x,0,z)
      g.rig.model.rotation.y=yaw
      g.placed=true
    }
    g.x=x
    g.z=z
    g.yaw=yaw
  }
  const visible:Guest[]=[],labels:Guest[]=[]
  function update(camera:T.Camera,t:number,dt:number){
    camera.updateMatrixWorld()
    visible.length=labels.length=0
    const mix=1-Math.exp(-dt*15)
    const strideScale=1/max(.001,dt*1.9)
    const eye=camera.position,width=innerWidth,height=innerHeight
    for(const g of guests.values()){
      if(!g.active||!g.placed)continue
      const body=g.rig.model
      // A delayed snapshot can span a turn around a banister or a table.
      const {x,z}=body.position
      if(g.x!==x||g.z!==z){
        const next=manorPlan.waypoint(body.position,g)
        manorPlan.move(body.position,(next.x-x)*mix,(next.z-z)*mix)
      }
      body.position.y=floorHeight(body.position.z)
      const angle=g.yaw-body.rotation.y
      if(angle)body.rotation.y+=atan2(sin(angle),cos(angle))*mix
      const traveled=hypot(body.position.x-x,body.position.z-z)
      const previousPhase=g.phase
      g.phase+=traveled*3.9
      g.stride+=(min(1,traveled*strideScale)-g.stride)*mix
      point.copy(body.position).applyMatrix4(camera.matrixWorldInverse)
      g.depth=-point.z
      const distanceSquared=(eye.x-body.position.x)**2+(eye.z-body.position.z)**2
      // Footfalls still reach a listener facing away from the guest.
      if(distanceSquared<6**2&&g.stride>.13&&Math.floor(previousPhase/Math.PI)!==Math.floor(g.phase/Math.PI)){
        onStep?.(body.position,g.stride)
      }
      body.visible=g.depth>-.45&&distanceSquared>.49**2
      if(!body.visible){
        if(!g.label.hidden)g.label.hidden=true
        continue
      }
      const dzStep=.21*cos(body.rotation.y)
      const slope=(floorHeight(body.position.z-dzStep)-floorHeight(body.position.z+dzStep))/.42
      animateGuest(g.rig,t+g.slot,g.phase,g.stride,slope)
      if(g.depth>=.3)visible.push(g)
      else if(!g.label.hidden)g.label.hidden=true
    }
    visible.sort((a,b)=>a.depth-b.depth)
    for(const g of visible){
      point.copy(g.rig.model.position)
      point.y+=1.91
      point.project(camera)
      const x=(1+point.x)*width*.5,y=(1-point.y)*height*.5
      const hide=y<60||y>height-55||x<55||x>width-55||
        labels.some(other=>abs(other.px-x)<150&&abs(other.py-y)<33)||stairsBlockLabel(eye,g.rig.model.position)
      if(g.label.hidden!==hide)g.label.hidden=hide
      if(hide)continue
      labels.push(g)
      if(g.px!==x||g.py!==y){
        g.px=x
        g.py=y
        g.label.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-100%)'
      }
    }
  }
  return {sync,target,update}
}
