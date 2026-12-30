import * as T from 'three'
import type {createCpuRenderer} from '../graphics/cpu/renderer.ts'
import type {Settings} from '../ui/preferences.ts'
import {createRenderScale,type selectWebGLContext,WebGLUnavailableError} from './renderQuality.ts'

export interface SceneRenderer {
  readonly domElement:HTMLCanvasElement
  readonly capabilities:{maxTextureSize:number}
  render(scene:T.Scene,camera:T.Camera):void
  getDrawingBufferSize(size:T.Vector2):T.Vector2
  setDrawingBufferSize(width:number,height:number,ratio:number):void
}

type CpuRenderer=Awaited<ReturnType<typeof createCpuRenderer>>
export type Screen={settings:Settings}&(
  | {backend:'webgl';renderer:T.WebGLRenderer;software:boolean}
  | {backend:'cpu';renderer:CpuRenderer;software:true}
)

export async function createScreen(canvas:HTMLCanvasElement,settings:Settings,context?:ReturnType<typeof selectWebGLContext>):Promise<Screen> {
  if(!context){
    try{
      const {createCpuRenderer}=await import('../graphics/cpu/renderer.ts')
      return {backend:'cpu',renderer:await createCpuRenderer(canvas),software:true,settings}
    }catch(cause){
      throw new WebGLUnavailableError({cause})
    }
  }
  const {gl,software}=context
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false})
  renderer.shadowMap.enabled=!software
  renderer.shadowMap.type=T.PCFShadowMap
  return {backend:'webgl',renderer,software,settings}
}

interface ViewportOptions {
  landscape?:number
  portrait?:number
  cpuInitialScale?:number
  detailFirst?:boolean
}

// One persistent WebGL context. Each active scene owns its camera and quality
// history. Resize on demand so inactive maps never touch the drawing buffer.
export function createViewport({renderer,software,settings,backend}:Screen,camera:T.PerspectiveCamera,
  {landscape=66,portrait=83,cpuInitialScale=.5,detailFirst=true}:ViewportOptions={}){
  // Keep software rasterization on a smaller pixel budget from its first frame.
  const coarse=matchMedia('(pointer:coarse)').matches
  const budget=backend==='cpu'?230400:software?518400:coarse?2359296:3686400
  const resolution=createRenderScale(software,detailFirst)
  let density=0,quality=0,adaptive=false
  let w=0,h=0
  function resetQuality(){
    // Start close to the software frame budget, then recover sharpness as cadence allows.
    resolution.reset(software&&settings.adaptive?(backend==='cpu' ? cpuInitialScale : .34):1)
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
    const work=backend==='cpu'?renderer.frameWorkMilliseconds:undefined
    if(resolution.sample(dt*1000,work)!==before)resize()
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
