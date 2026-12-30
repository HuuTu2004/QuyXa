import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'

const width=32,height=24
const depthFlags=1|4|8

async function createRaster(){
  const {instance}=await WebAssembly.instantiate(await readFile(new URL('../src/graphics/cpu/raster.wasm',import.meta.url)))
  return instance.exports
}

async function createFrame(){
  const raster=await createRaster()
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

test('wide SIMD spans blend shared triangle edges once, including scalar tails',async()=>{
  const frame=await createFrame()
  frame.clear()
  const a=[-1,-1,0],b=[1,-1,0],c=[1,1,0],d=[-1,1,0]
  const red=[255,0,0,128]
  frame.triangle([a,b,c],[1,1,1],1|16,red)
  frame.triangle([a,c,d],[1,1,1],1|16,red)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    assert.deepEqual(frame.pixel(x,y),[129,1,2,255])
  }
})

test('source sharpening agrees for SIMD and scalar samples, preserves alpha and limits contrast',async()=>{
  const raster=await createRaster()
  const width=7,height=6,bytes=width*height*4
  const input=Number(raster.__heap_base.value),output=input+bytes
  const pixels=new Uint8Array(raster.memory.buffer,input,bytes)
  const index=(x,y,channel)=>(y*width+x)*4+channel
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    pixels.set([(35*x+y*17)%256,(75*y+x*19)%256,(x*5+y*7)%30,1+x*19+y*6],index(x,y,0))
  }
  for(const [x,y,value] of [[1,1,20],[2,1,100],[3,1,140],[2,0,20],[2,2,20]]){
    pixels[index(x,y,0)]=value
  }
  const original=pixels.slice(),expected=original.slice()
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++)for(let c=0;c<3;c++){
    const offset=index(x,y,c),center=pixels[offset]
    const neighbors=[pixels[index(x,y-1,c)],pixels[index(x,y+1,c)],
      pixels[index(x-1,y,c)],pixels[index(x+1,y,c)]]
    const low=Math.min(center,...neighbors),high=Math.max(center,...neighbors)
    const limit=Math.min(11,Math.floor(Math.max(0,high-low-(center<36?12:4))/2))
    const detail=(4*center-neighbors.reduce((sum,value)=>sum+value,0))/8
    const delta=Math.sign(detail)*Math.min(limit,Math.round(Math.abs(detail)))
    expected[offset]=Math.max(low,Math.min(high,center+delta))
  }
  raster.sharpen(width,height,input,output)
  const result=new Uint8Array(raster.memory.buffer,output,bytes)
  assert.equal(result[index(2,1,0)],111)
  assert.deepEqual(result,expected)
  assert.deepEqual(pixels,original)

  raster.sharpen(2,height,input,output)
  assert.deepEqual(result.subarray(0,2*height*4),original.subarray(0,2*height*4))
})
