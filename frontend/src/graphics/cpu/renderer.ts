import * as T from 'three'
import initRaster from './raster.wasm?init'
import {renderCpuScene, type CpuDrawTarget} from './scene.ts'

type Draw = (width:number,height:number,color:number,depth:number,vertices:number,indices:number,
  start:number,count:number,texture:number,textureWidth:number,textureHeight:number,
  flags:number,opacity:number,alphaTest:number)=>void

interface Raster {
  memory:WebAssembly.Memory
  __heap_base:WebAssembly.Global
  clear(width:number,height:number,color:number,depth:number,background:number):void
  sharpen(width:number,height:number,input:number,output:number):void
  triangles:Draw
  lines:Draw
}

interface TextureData {
  pointer:number
  width:number
  height:number
  version:number
}

type Surface = T.Material & {map?:T.Texture|null}
type Index = Uint16Array|Uint32Array

const page=65536
const maxPixels=960*540
const align=(bytes:number)=>Math.ceil(bytes/16)*16
const colorBytes=(color:T.Color)=>{
  const rgb=color.getHex(T.SRGBColorSpace)
  return (0xff000000|((rgb&255)<<16)|(rgb&0xff00)|(rgb>>>16))>>>0
}

export async function createCpuRenderer(domElement:HTMLCanvasElement){
  const instance=await initRaster()
  const raster=instance.exports as unknown as Raster
  const context=domElement.getContext('2d',{alpha:false})
  if(!context)throw new Error('CPU 3D canvas unavailable')
  domElement.dataset.renderer='cpu'

  const color=align(Number(raster.__heap_base.value))
  const depth=color+maxPixels*4
  const vertices=depth+maxPixels*4
  let assetsStart=vertices+8*1024*1024,assetsEnd=assetsStart
  let width=1,height=1,upscaling=false,image:ImageData|undefined,imageBuffer:ArrayBufferLike|undefined
  let frameWork=0
  let previous:WeakRef<T.Scene>|undefined
  let textures=new WeakMap<T.Texture,TextureData>()
  let indices=new WeakMap<Index,{pointer:number;version:number}>()
  let floats:Float32Array|undefined
  const scratch=document.createElement('canvas')
  const scratchContext=scratch.getContext('2d',{willReadFrequently:true})

  function ensureMemory(bytes:number){
    const available=raster.memory.buffer.byteLength
    if(bytes>available)raster.memory.grow(Math.ceil((bytes-available)/page))
  }

  function clearAssets(){
    textures=new WeakMap()
    indices=new WeakMap()
    assetsEnd=assetsStart
  }

  function reserve(bytes:number){
    const pointer=assetsEnd
    assetsEnd=align(pointer+bytes)
    ensureMemory(assetsEnd)
    return pointer
  }

  function uploadIndex(index:Index,version:number){
    const cached=indices.get(index)
    if(cached?.version===version)return cached.pointer
    const pointer=cached?.pointer??reserve(index.length*4)
    new Uint32Array(raster.memory.buffer,pointer,index.length).set(index)
    indices.set(index,{pointer,version})
    return pointer
  }

  function upload(texture:T.Texture|undefined|null){
    if(!texture||!scratchContext)return
    const cached=textures.get(texture)
    if(cached?.version===texture.version)return cached
    const source=texture.image as (CanvasImageSource & {width:number;height:number;naturalWidth?:number;naturalHeight?:number})|undefined
    if(!source)return
    const sourceWidth=source.naturalWidth??source.width,sourceHeight=source.naturalHeight??source.height
    if(!sourceWidth||!sourceHeight)return
    const scale=Math.min(1,512/Math.max(sourceWidth,sourceHeight))
    scratch.width=Math.max(1,Math.round(sourceWidth*scale))
    scratch.height=Math.max(1,Math.round(sourceHeight*scale))
    if(texture.flipY){
      scratchContext.translate(0,scratch.height)
      scratchContext.scale(1,-1)
    }
    let pixels:Uint8ClampedArray
    try{
      scratchContext.drawImage(source,0,0,scratch.width,scratch.height)
      pixels=scratchContext.getImageData(0,0,scratch.width,scratch.height).data
    }catch{
      return
    }
    const reusable=cached&&cached.width===scratch.width&&cached.height===scratch.height
    const pointer=reusable?cached.pointer:reserve(pixels.byteLength)
    new Uint8Array(raster.memory.buffer,pointer,pixels.byteLength).set(pixels)
    const entry={pointer,width:scratch.width,height:scratch.height,version:texture.version}
    textures.set(texture,entry)
    return entry
  }

  function draw(kernel:Draw,data:Float32Array,index:Index|null,start:number,count:number,material:Surface,version=0){
    const end=vertices+data.byteLength
    if(end>assetsStart){
      assetsStart=Math.ceil(end/page)*page+page
      clearAssets()
    }
    const texture=upload(material.map)
    const indexPointer=index?uploadIndex(index,version):0
    ensureMemory(end)
    if(floats?.buffer!==raster.memory.buffer)floats=new Float32Array(raster.memory.buffer)
    floats.set(data,vertices/4)
    const flags=Number(material.side===T.DoubleSide)|
      Number(material.side===T.BackSide)<<1|
      Number(material.depthTest)<<2|Number(material.depthWrite)<<3|
      Number(material.transparent&&material.blending!==T.NoBlending)<<4|
      Number(material.blending===T.AdditiveBlending)<<5|
      Number(material.map?.wrapS===T.RepeatWrapping)<<6|
      Number(material.map?.wrapT===T.RepeatWrapping)<<7
    kernel(width,height,color,depth,vertices,indexPointer,start,count,
      texture?.pointer??0,texture?.width??0,texture?.height??0,flags,material.opacity,material.alphaTest)
  }

  const target:CpuDrawTarget={
    clear(background){raster.clear(width,height,color,depth,colorBytes(background))},
    triangles(data,index,start,count,material,version=0){draw(raster.triangles,data,index,start,count,material,version)},
    lines(data,start,count,material){draw(raster.lines,data,null,start,count,material)}
  }

  function render(scene:T.Scene,camera:T.Camera){
    const started=performance.now()
    if(previous?.deref()!==scene){
      previous=new WeakRef(scene)
      clearAssets()
    }
    renderCpuScene(scene,camera,width,height,target)
    // Sharpen at render resolution. The browser scales the canvas, and the
    // depth allocation can hold the filtered color once drawing is done.
    if(upscaling)raster.sharpen(width,height,color,depth)
    const buffer=raster.memory.buffer
    if(!image||imageBuffer!==buffer){
      image=new ImageData(new Uint8ClampedArray(buffer,upscaling?depth:color,width*height*4),width,height)
      imageBuffer=buffer
    }
    context!.putImageData(image,0,0)
    frameWork=performance.now()-started
  }

  return {
    domElement, render,
    capabilities:{maxTextureSize:4096},
    get frameWorkMilliseconds(){return frameWork},
    getDrawingBufferSize(size:T.Vector2){return size.set(width,height)},
    setDrawingBufferSize(logicalWidth:number,logicalHeight:number,ratio:number){
      const scale=Math.min(ratio,Math.sqrt(maxPixels/(logicalWidth*logicalHeight)))
      const w=Math.max(1,Math.floor(logicalWidth*scale)),h=Math.max(1,Math.floor(logicalHeight*scale))
      const nextUpscaling=w<logicalWidth||h<logicalHeight
      if(nextUpscaling!==upscaling){
        upscaling=nextUpscaling
        image=undefined
      }
      if(w===width&&h===height&&domElement.width===w&&domElement.height===h)return
      width=domElement.width=w
      height=domElement.height=h
      ensureMemory(depth+width*height*4)
      image=undefined
    }
  }
}
