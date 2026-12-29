import * as T from 'three'

export function canvasMap(w:number,h:number,draw:(c:CanvasRenderingContext2D,w:number,h:number)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  const c=canvas.getContext('2d')!
  draw(c,w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function radial(stops:[number,string][]) {
  return canvasMap(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128)
    for(let [x,color] of stops)g.addColorStop(x,color)
    c.fillStyle=g;c.fillRect(0,0,256,256)
  })
}

export function distress(c:CanvasRenderingContext2D,w:number,h:number,n=20000) {
  for(let j=0;j<n;j++){
    c.fillStyle=Math.random()<.65?'#160e0844':'#ffedcb25'
    c.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()**8*18)
  }
}
export function paintedWood(){
  return canvasMap(512,1024,(c,w,h)=>{
    c.fillStyle='#604036';c.fillRect(0,0,w,h)
    for(let j=0;j<8000;j++){
      c.fillStyle=Math.random()<.65?'#1f120d1a':'#efd5ad0d'
      c.fillRect(Math.random()*w,Math.random()*h,Math.random()*4,Math.random()*300)
    }
    for(let x of [40,272])for(let [y,l] of [[54,452],[554,410]]) {
      for(let i=0;i<5;i++){
        c.lineWidth=i<3?8:5;c.strokeStyle=['#836153','#31150d','#5a3423','#947662','#281511'][i]
        c.strokeRect(x+i*5,y+i*5,196-i*10,l-i*10)
      }
      c.fillStyle='#21100866';c.fillRect(x+22,y+22,152,l-44)
    }
    distress(c,w,h,65000)
  })
}
export function charm(){
  return canvasMap(128,432,(c,w,h)=>{
    c.fillStyle='#e9af44';c.fillRect(0,0,w,h)
    c.strokeStyle='#9e0d04';c.lineWidth=4;c.strokeRect(8,9,112,414)
    c.lineWidth=7
    c.beginPath()
    for(let j=0;j<3;j++){
      c.moveTo(18+j*30,66);c.lineTo(34+j*30,22);c.lineTo(52+j*30,69)
    }
    c.moveTo(64,38);c.lineTo(67,361)
    for(let i=0;i<14;i++){
      c.moveTo(18+Math.random()*22,76+i*20)
      c.lineTo(86+Math.random()*23,65+i*20)
      c.lineTo(24+Math.random()*73,100+i*20)
    }
    c.stroke()
    c.strokeRect(37,354,55,50)
    distress(c,w,h,5400)
  })
}
export function glass(){
  return canvasMap(256,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#123031');g.addColorStop(.52,'#83bfb3');g.addColorStop(1,'#334443')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<620;i++){
      c.fillStyle='#030f1160';c.fillRect(Math.random()*w,Math.random()*10,Math.random()*4,Math.random()**3*h)
    }
    for(let i=0;i<1300;i++){
      c.fillStyle='#aaffff46';c.fillRect(Math.random()*w,Math.random()*h,1,Math.random()**4*60)
    }
    distress(c,w,h)
  })
}
export function reflection(){
  return canvasMap(384,512,(c,w,h)=>{
    const g=c.createRadialGradient(192,256,0,192,256,192)
    g.addColorStop(0,'#ffffffda');g.addColorStop(.48,'#ffffff60');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<11000;i++){
      c.fillStyle='rgba(0,0,0,'+Math.random()*.71+')'
      c.fillRect(Math.random()*w,Math.random()*h,2+Math.random()**2*70,Math.random()*3+.5)
    }
  })
}
