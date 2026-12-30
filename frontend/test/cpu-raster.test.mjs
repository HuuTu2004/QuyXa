import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'

const width=32,height=24
const depthFlags=1|4|8

async function createFrame(){
  const {instance}=await WebAssembly.instantiate(await readFile(new URL('../src/graphics/cpu/raster.wasm',import.meta.url)))
  const raster=instance.exports
  const color=Number(raster.__heap_base.value)
  const depth=color+width*height*4
  const vertices=depth+width*height*4
  const texture=vertices+3*9*4
  const missing=texture+4-raster.memory.buffer.byteLength
  if(missing>0)raster.memory.grow(Math.ceil(missing/65536))
  const pixels=new Uint8Array(raster.memory.buffer,color,width*height*4)
  const triangle=new Float32Array(raster.memory.buffer,vertices,27)
  return {
    clear(){raster.clear(width,height,color,depth,0xff040302)},
    triangle(points,tint,flags=depthFlags,texels=undefined,alphaTest=0){
      for(let i=0;i<3;i++)triangle.set([...points[i],1,.5,.5,...tint],i*9)
      if(texels)new Uint8Array(raster.memory.buffer,texture,4).set(texels)
      raster.triangles(width,height,color,depth,vertices,0,0,3,texels?texture:0,
        texels?1:0,texels?1:0,flags,1,alphaTest)
    },
    pixel(x,y){const start=4*(y*width+x);return [...pixels.subarray(start,start+4)]},
  }
}

const triangleAt=z=>[[-.7,-.7,z],[.7,-.7,z],[0,.7,z]]

test('CPU renderer clips near triangles and keeps the closest visible sample',async()=>{
  const frame=await createFrame()
  frame.clear()
  assert.deepEqual(frame.pixel(0,0),[2,3,4,255])
  frame.triangle(triangleAt(.7),[0,0,1])
  frame.triangle([[-.7,-.7,-.3],[.7,-.7,-.3],[0,.7,-1.35]],[1,0,0])
  frame.triangle(triangleAt(.9),[0,1,0])
  assert.deepEqual(frame.pixel(15,13),[255,0,0,255])
  frame.triangle(triangleAt(-1.5),[1,1,1])
  assert.deepEqual(frame.pixel(15,13),[255,0,0,255])
})

test('CPU texture cutouts leave the depth buffer open',async()=>{
  const frame=await createFrame()
  frame.clear()
  frame.triangle(triangleAt(-.4),[1,1,1],depthFlags,[200,20,0,0],.5)
  frame.triangle(triangleAt(.8),[1,1,1],depthFlags,[19,96,140,255],.5)
  assert.deepEqual(frame.pixel(15,13),[19,96,140,255])
})
