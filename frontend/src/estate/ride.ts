import * as T from 'three'
import {step} from '../graphics/craft.ts'
import {disposeTree} from '../core/screen.ts'
import {cabin} from '../intro/bus/cabin.ts'
import {cockpit} from '../intro/bus/cockpit.ts'
import {highway} from '../intro/bus/road.ts'
import {busMaterials} from '../intro/bus/materials.ts'
import type {Story} from './story.ts'

// One last look up the aisle of the bus from the prologue. On the wrong
// coach even those who died in the house are sitting in their old seats.
export function ride(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(61,1,.034,54)
  const materials=busMaterials()
  const passengers=cabin(scene,materials)
  const {charm,wheel}=cockpit(scene,materials)
  const travel=highway(scene,materials)
  scene.fog=new T.Fog(0x163739,4.6,17)
  scene.background=new T.Color(0x1f3942)
  const light=new T.PointLight(0xffd5ab,3.45,7)
  const ceiling=new T.PointLight(0x77cec3,2.41,5)
  ceiling.position.set(0,2,.02)
  scene.add(new T.HemisphereLight(0xa6dee3,0x624139,.8),light,ceiling)
  return {
    draw(s:Story,renderer:T.WebGLRenderer,reduced:boolean){
      const {age}=s,fake=s.ending==='false',rescued=s.ending==='hidden',t=reduced?0:age
      const glance=step(age,1.15,2.6)
      camera.aspect=innerWidth/innerHeight
      camera.fov=camera.aspect<.8?91:62
      camera.updateProjectionMatrix()
      camera.position.set(0,1.43+.015*Math.sin(t*4),
        (fake?4.89:rescued?3.98:3.34)+(camera.aspect<.8?.44:0)-.42*step(t,0,5))
      camera.rotation.set(-.092,fake?0:rescued?.08:-.13,.009*Math.sin(t*2))
      light.position.set(0,1.84,fake?3.71:1.62)
      light.color.set(fake?0xa3dfff:0xffcf95)
      light.intensity=fake?4.24:3.67
      if(fake&&age>3.46)light.color.lerp(new T.Color(0xfb4329),step(age,3.46,4.9))
      for(const [i,passenger] of passengers.entries()){
        const {model,chest,neck,face}=passenger
        model.visible=fake||i===1||rescued&&i===0
        if(!model.visible)continue
        if(i===0&&!fake){
          model.position.z=2.281
          model.position.x=-.84
        }
        const turn=Math.atan2(model.position.x,model.position.z-camera.position.z)
        const amount=glance*(fake?1:.57)
        chest.rotation.set(-.104+.034*Math.cos(t*2+i),turn*amount*.33,0)
        neck.rotation.set(-.173+.22*glance,turn*amount*.67,(i%2?.18:-.15)*amount)
        face.animate(fake?0:t,s.voice?.speaker===['Nghiêm Ấu Bình','Lưu Thừa Phong','','Vương Vũ Ngưng'][i]?s.mouth:0)
      }
      wheel.rotation.z=.25*Math.sin(t*1.77)
      charm.rotation.z=.117*Math.sin(t*3.1)
      travel(t*.81)
      renderer.render(scene,camera)
    },
    dispose(){disposeTree(scene)}
  }
}
