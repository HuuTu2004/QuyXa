import * as T from 'three'
import type {Settings} from '../ui/preferences.ts'

export type Screen=ReturnType<typeof createScreen>

export function createScreen(canvas:HTMLCanvasElement,settings:Settings) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
  if(!gl)throw new Error('WebGL 2 unavailable')
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const software=!!debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false})
  renderer.shadowMap.enabled=!software
  renderer.shadowMap.type=T.PCFShadowMap
  return {renderer,software,settings}
}

// One persistent WebGL context. Each active scene owns its camera and quality
// history. Resize on demand so inactive maps never touch the drawing buffer.
export function createViewport({renderer,software,settings}:Screen,camera:T.PerspectiveCamera,landscape=66,portrait=83){
  // Start at native CSS resolution on a standard monitor. Respect HiDPI
  // up to a bounded pixel count. Only reduce quality on explicit opt-in.
  const coarse=matchMedia('(pointer:coarse)').matches
  const budget=software?2073600:coarse?2359296:3686400
  const minScale=.7
  let density=0,quality=0,adaptive=false
  let w=0,h=0,scale=1,frames=0,total=0,fastWindows=0
  function resize(){
    w=innerWidth
    h=innerHeight
    camera.aspect=w/h
    camera.fov=w<h?portrait:landscape
    camera.updateProjectionMatrix()
    quality=settings.resolution
    adaptive=settings.adaptive
    density=devicePixelRatio
    const native=Math.min(Math.max(1,density),coarse?2:1.75,Math.sqrt(budget/(w*h)))
    const ratio=Math.min(native*quality/100,Math.sqrt(2.25*budget/(w*h)),renderer.capabilities.maxTextureSize/Math.max(w,h))
    renderer.setDrawingBufferSize(w,h,ratio*scale)
  }
  function adapt(dt:number){
    if(quality!==settings.resolution||adaptive!==settings.adaptive||density!==devicePixelRatio||w!==innerWidth||h!==innerHeight){
      scale=1
      frames=total=fastWindows=0
      resize()
    }
    if(!adaptive||dt<=0||dt>.2)return
    total+=dt
    frames++
    if(total<1.15||frames<12)return
    const ms=1000*total/frames
    fastWindows=ms<18?fastWindows+1:0
    const before=scale
    if(ms>28)scale=Math.max(minScale,scale*.84)
    else if(fastWindows>=4){scale=Math.min(1,scale+.07);fastWindows=0}
    if(before!==scale)resize()
    frames=total=0
  }
  resize()
  return {adapt,resize}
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
