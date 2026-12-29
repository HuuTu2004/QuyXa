import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
// The props share one atlas and one material, including their small decals.
const tiles = { dirt:0, wood:1, paper:2, file:3, carton:4, label:5 }
type Tile = keyof typeof tiles
type XYZ = [number,number,number]
type Box = (dim:XYZ,pos:XYZ,finish:Tile,tint?:number,angles?:XYZ,face?:Tile)=>void

function randomSeries(seed:number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}

function makeAtlas() {
  const rand = randomSeries(380)
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const c = canvas.getContext('2d')!
  const rect = (x:number,y:number,w:number,h:number,col:string|CanvasGradient) => {
    c.fillStyle = col
    c.fillRect(x,y,w,h)
  }
  const ellipse = (x:number,y:number,a:number,b:number,col:string|CanvasGradient,angle = 0) => {
    c.fillStyle = col
    c.beginPath()
    c.ellipse(x,y,a,b,angle,0,Math.PI*2)
    c.fill()
  }
  const stroke = (points:number[],col:string|CanvasGradient,width = 1) => {
    c.strokeStyle = col
    c.lineWidth = width
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i],points[i+1])
    c.stroke()
  }
  function stains(n:number) {
    for (let i=0; i<n; i++) {
      const x = rand()*256, y=rand()*256, s=rand()**2 * 31+1
      for (let j=0; j<32; j++) {
        ellipse(x+(rand()-.5)*s*1.7,y+(rand()-.5)*s,s*rand()*.5,s*rand()*.7,
          i%2 ? '#51351f18' : '#44240f15')
      }
    }
  }

  const noise = document.createElement('canvas')
  noise.width = noise.height = 256
  const n = noise.getContext('2d')!
  const pixels = n.createImageData(256,256)
  for (let i=0; i<pixels.data.length; i+=4) {
    const v = Math.floor(rand()*255)
    pixels.data.set([v,v,v,255],i)
  }
  n.putImageData(pixels,0,0)
  function tile(name:Tile,base:string,paint:()=>void) {
    const index = tiles[name]
    c.save()
    c.translate(index%4 * 256, Math.floor(index/4)*256)
    c.beginPath()
    c.rect(0,0,256,256)
    c.clip()
    rect(0,0,256,256,base)
    paint()
    // Grain, mildew and edge darkening, baked once into the diffuse texture.
    c.globalCompositeOperation = 'overlay'
    for (const size of [8,22,55,256]) {
      c.globalAlpha = size === 256 ? .24 : .32
      c.drawImage(noise, Math.floor(rand()*(256-size)), 0, size, size, 0,0,256,256)
    }
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 1
    for (let i=0; i<450; i++)
      rect(rand()*256,rand()*256,rand()*1.7,rand()*2.2,'#22181262')
    for (let i=0; i<4; i++) {
      const g = c.createLinearGradient(0,0,0,21)
      g.addColorStop(0,'#130c0aab')
      g.addColorStop(.4,'#1c100d33')
      g.addColorStop(1,'#1c100d00')
      rect(0,0,256,21,g)
      c.translate(256,0)
      c.rotate(Math.PI/2)
    }
    c.restore()
  }

  tile('dirt','#ded6ca',()=>stains(25))
  tile('wood','#855d41',()=>{
    for (let i=0; i<700; i++) {
      const x=rand()*320-100, y=rand()*256, w=rand()*210
      stroke([x,y, x+w*.35,y+1, x+w*.7,y, x+w,y+rand()*3-1],
        rand()<.6 ? '#180e0a44' : '#ccae8350', .3+rand()*1.4)
    }
    for (let i=0; i<35; i++) {
      const x = rand()*256, y=rand()*256
      stroke([x,y,x+rand()*32-16,y+rand()*12-6],'#f8cd8980')
    }
    stains(14)
  })
  tile('paper','#e5d6b9',()=>{
    for(let y=31;y<235;y+=9) {
      if(y%5===0) continue
      for(let x=21; x<219; x+=17)
        rect(x,y+rand(),rand()*12+5,rand()+1.5,'#413732bf')
    }
    rect(21,17,85,5,'#3f392e')
    ellipse(167,203,26,24,'#97241e50')
    stains(13)
  })
  tile('file','#c5b898',()=>{
    rect(18,40,220,66,'#f7edd0')
    rect(25,54,180,3,'#4f4538')
    rect(29,66,91,3,'#4f4538')
    rect(25,78,155,2,'#4f4538')
    for(const y of [12,21,222,232]) rect(0,y,256,4,'#3e332d')
    ellipse(128,180,46,10,'#918774')
    ellipse(128,180,39,8,'#161513')
    stains(10)
  })
  tile('carton','#ac8459',()=>{
    for(let i=1;i<256;i+=3) rect(i,0,1,256,'#42291e2a')
    rect(115,0,31,256,'#b8936a')
    rect(128,0,2,256,'#573615aa')
    stains(12)
  })
  tile('label','#a4815b',()=>{
    rect(112,0,28,65,'#c8a777')
    rect(28,85,128,84,'#d3c5a2')
    for(let i=0; i<99; i+=3) rect(40+i,96,rand()*3+1,31,'#362d26')
    for (let i=0; i<4; i++) rect(40,134+i*7,63+rand()*36,3,'#453426')
    rect(172,118,60,3,'#38291f')
    for (const x of [189,214]) {
      stroke([x,112,x,73],'#38291f',5)
      stroke([x-8,84,x,72,x+8,84],'#38291f',5)
    }
    stains(24)
  })
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// Bake mesh transforms, vertex tints and texture offsets into the same buffer.
function buildProp(material:THREE.Material,builder:(box:Box)=>void) {
  const parts:THREE.BufferGeometry[] = []
  const box:Box=(dim,pos,finish,tint=0xffffff,angles=[0,0,0],face)=>{
    const g=new THREE.BoxGeometry(...dim)
    const uv = g.attributes.uv
    const normal = g.attributes.normal
    const colors = new THREE.BufferAttribute(new Float32Array(uv.count*3),3)
    const color = new THREE.Color(tint)
    for(let i=0; i<uv.count; i++) {
      const onFront = normal.getZ(i)>.999
      const tile = tiles[(onFront && face) || finish]
      const x = uv.getX(i), y = uv.getY(i)
      const across = finish === 'wood' && g.parameters.height > g.parameters.width
      uv.setXY(i,(tile%4+.012+(across?y:x)*.976)/4,(1-Math.floor(tile/4)+.012+(across?x:y)*.976)/2)
      colors.setXYZ(i,color.r,color.g,color.b)
    }
    g.setAttribute('color',colors)
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...angles)))
    g.translate(...pos)
    parts.push(g)
  }
  builder(box)
  return new THREE.Mesh(mergeGeometries(parts),material)
}

const sides = [-1,1]

function shelf(box:Box) {
  const rand = randomSeries(549)
  for(const i of sides) box([.059,2,.5],[i*.6205,1,0],'wood',0xb7a697)
  box([1.226,1.931,.035],[0,.992,-.23],'wood',0x605748)
  for(let j=0;j<6;j++) {
    const y=.045+j*.3865
    box([1.19,.044,.496],[0,y,0],'wood',0xbaada2)
    const bottom = y+.022
    if(j===5) break
    if (j===0 || j===3) {
      box([.438,.285,.354],[-.343,bottom+.1425,.009],'carton',0xd6cab9,[0,.049,0],'label')
      box([.462,.049,.374],[-.343,bottom+.299,.009],'carton',0xd6cab9,[0,.049,0])
    }
    let x = j===0 || j===3 ? -.086 : -.579
    if (j===1 || j===3) {
      for(let k=0;k<(j===3?4:7);k++) {
        box([.273,.035,.318],[.389+rand()*.049,bottom+.018+k*.036,.013],
          'paper',0xcfbea3,[0,rand()*.33-.13,0])
      }
    }
    const limit = j===1||j===3 ? .21 : .578
    while(x<limit-.156) {
      const w=.033+rand()*.041, h=.213+rand()*.112
      const tint=[0x994435,0x586a61,0xcda879,0x5e5b56,0x545d69,0xaf8353][Math.floor(rand()*6)]
      box([w,h,.267],[x+w*.5,bottom+h*.5,rand()*.089-.011],'dirt',tint,undefined,'file')
      x+=w+.004
    }
    box([.051,.289,.262],[x+.075,bottom+.145,.027],'dirt',0xa49c87,[0,.034,-.299],'file')
  }
}

function boxes(box:Box) {
  function carton(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,angle:number) {
    box([w,h,d],[x,y+h/2,z],'carton',tint,[0,angle,0],'label')
    box([w+.009,.037,d+.01],[x,y+h-.012,z],'carton',tint,[0,angle,0])
  }
  carton(-.253,0,.008,.456,.39,.621,0xffffff,.028)
  carton(.249,0,-.208,.423,.47,.308,0xcdbea9,-.09)
  carton(.241,0,.194,.432,.358,.349,0xe8e0ce,.101)
  carton(-.081,.396,.119,.334,.317,.376,0xd3ccbf,-.143)
}

export function createFurniture() {
  const material = new THREE.MeshStandardMaterial({
    map: makeAtlas(), vertexColors:true, metalness:.055, roughness:.86
  })
  return {
    shelf:()=>buildProp(material,shelf),
    boxes:()=>buildProp(material,boxes)
  }
}
