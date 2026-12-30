import * as T from 'three'
import type {Settings} from '../ui/preferences.ts'
import {createRenderScale,selectWebGLContext} from './renderQuality.ts'

export type Screen=ReturnType<typeof createScreen>

export function createScreen(canvas:HTMLCanvasElement,settings:Settings) {
  const {gl,software}=selectWebGLContext(canvas)
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false})
  renderer.shadowMap.enabled=!software
  renderer.shadowMap.type=T.PCFShadowMap
  return {renderer,software,settings}
}

// One persistent WebGL context. Each active scene owns its camera and quality
// history. Resize on demand so inactive maps never touch the drawing buffer.
export function createViewport({renderer,software,settings}:Screen,camera:T.PerspectiveCamera,landscape=66,portrait=83){
  // Keep software rasterization on a smaller pixel budget from its first frame.
  const coarse=matchMedia('(pointer:coarse)').matches
  const budget=software?518400:coarse?2359296:3686400
  const resolution=createRenderScale(software)
  let density=0,quality=0,adaptive=false
  let w=0,h=0
  function resetQuality(){
    // Start close to the software frame budget, then recover sharpness as cadence allows.
    resolution.reset(software && settings.adaptive ? .34 : 1)
  }
  function resize(){
    w=innerWidth
    h=innerHeight
    const width=Math.max(1,w),height=Math.max(1,h)
    const aspect=width/height,fov=w<h?portrait:landscape
    if(camera.aspect!==aspect||camera.fov!==fov){
      camera.aspect=aspect
      camera.fov=fov
      camera.updateProjectionMatrix()
    }
    quality=settings.resolution
    adaptive=settings.adaptive
    density=devicePixelRatio
    const native=Math.min(Math.max(1,density),coarse?2:1.75,Math.sqrt(budget/(width*height)))
    const ratio=Math.min(native*quality/100,Math.sqrt(2.25*budget/(width*height)),renderer.capabilities.maxTextureSize/Math.max(width,height))
    renderer.setDrawingBufferSize(width,height,ratio*resolution.scale)
  }
  function adapt(dt:number){
    if(quality!==settings.resolution||adaptive!==settings.adaptive||density!==devicePixelRatio||w!==innerWidth||h!==innerHeight){
      resetQuality()
      resize()
      return
    }
    if(!adaptive)return
    const before=resolution.scale
    if(resolution.sample(dt*1000)!==before)resize()
  }
  resetQuality()
  resize()
  return {adapt,resize,get detailReduced(){return resolution.detailReduced}}
}

export function disposeTree(root:T.Object3D){
  const resources=new Set<{dispose():void}>()
  root.traverse(o=>{
    if(o instanceof T.InstancedMesh)resources.add(o)
    if(o instanceof T.SkinnedMesh)resources.add(o.skeleton)
    if(o instanceof T.SpotLight || o instanceof T.PointLight || o instanceof T.DirectionalLight)resources.add(o.shadow)
    if(o instanceof T.SpotLight && o.map)resources.add(o.map)
    if(!(o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line || o instanceof T.Sprite))return
    resources.add(o.geometry)
    for(const material of Array.isArray(o.material)?o.material:[o.material]){
      resources.add(material)
      for(const prop of Object.values(material))if(prop instanceof T.Texture)resources.add(prop)
    }
  })
  for(const resource of resources)resource.dispose()
}
