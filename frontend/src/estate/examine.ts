import * as T from 'three'
import {kit,clamp,flat} from '../graphics/craft.ts'
import {disposeTree,type SceneRenderer} from '../core/screen.ts'
import {radial} from '../graphics/textures.ts'
import type {Props} from './objects.ts'
import type {Story,Target} from './story.ts'

// Inspection reuses the meshes in the level. A separate camera keeps a
// turning object clear of walls, near-plane clipping and first-person hands.
export function examination(props:Props){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.01,6)
  const {put,group,panel}=kit(scene)
  const backdrop=flat(0xffffff,radial([[0,'#383633'],[.56,'#121719'],[1,'#040607']]))
  panel(backdrop,0,0,-1,6,3)
  const rotation=group(0,0,0)
  const rim=put(new T.DirectionalLight(0xffd498,2.81),-.5,.91,1.34)
  put(new T.DirectionalLight(0xb9d6e5,1.67),1,.49,-.41)
  scene.add(new T.HemisphereLight(0xffffef,0xd4c7bb,1.69))
  function item(model:T.Group,pitch:number,title:string){
    const copy=model.clone()
    copy.position.set(0,0,0);copy.rotation.set(0,0,0);copy.visible=false
    const box=new T.Box3().setFromObject(copy)
    const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
    const ratio=.445/Math.max(size.x,size.y,size.z)
    copy.position.copy(center).multiplyScalar(-ratio)
    copy.scale.multiplyScalar(ratio)
    rotation.add(copy)
    return {copy,pitch,title}
  }
  const book=item(props.diary,1.38,'Nhật ký　·　2037')
  const pair=item(props.pair,1.24,'Dao và nĩa ăn bò')
  const jewel=item(props.jewel,-.098,'Huyết ngọc')
  const packageA=item(props.tray,-.21,'Thịt bò có nhãn')
  const packageB=item(props.bag,-.21,'Túi đông lạnh')
  const beef=item(props.beef,.62,'Cháo bò'),rice=item(props.plain,.62,'Cháo trắng')
  let active:typeof book|undefined
  function available(s:Story,target?:Target){
    if(!target||s.fatal||s.danger||s.carrying||s.escaped)return
    switch(target.id){
      case 'table':return s.day===1?pair:undefined
      case 'fork':return pair
      case 'pendant':return jewel
      case 'book':return book
      case 'beef':return beef
      case 'rice':return rice
      case 'tray':return packageA
      case 'bag':return s.found.has('tray')||s.found.has('bag')?packageB:undefined
    }
  }
  function close(){
    if(active)active.copy.visible=false
    active=undefined
  }
  return {
    available,close,
    get opened(){return active},
    toggle(s:Story,focus?:Target){
      if(active)return close()
      active=available(s,focus)
      if(!active)return
      rotation.rotation.set(active.pitch,0,0,'XYZ')
      active.copy.visible=true
    },
    turn(dx:number,dy:number){
      rotation.rotation.y-=1.37*dx
      rotation.rotation.x=clamp(rotation.rotation.x-1.37*dy,-Math.PI,Math.PI)
    },
    draw(renderer:SceneRenderer,t:number){
      const ratio=innerWidth/innerHeight
      if(ratio!==camera.aspect){camera.aspect=ratio;camera.updateProjectionMatrix()}
      camera.position.z=1.08
      rotation.scale.setScalar(Math.min(1,ratio*1.28))
      rim.position.x=-.54+.2*Math.sin(t*.69)
      renderer.render(scene,camera)
    },
    dispose(){disposeTree(scene)}
  }
}

