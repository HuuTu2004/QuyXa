const motes=Array.from({length:104},()=>[Math.random(),Math.random(),Math.random()*2.4+.35,Math.random()*6])
const c=document.querySelector<HTMLCanvasElement>('#cinders')!,ctx=c.getContext('2d')!
export function embers(now:number,reduced:boolean){
  if(now-lastEmbers<1000/30)return
  if(reduced&&c.width===innerWidth&&c.height===innerHeight&&lastEmbers>=0)return
  lastEmbers=now
  const w=innerWidth,h=innerHeight
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  ctx.clearRect(0,0,w,h)
  let t=reduced?340:now*.0001
  for(let [x,y,r,k] of motes){
    const px=x*w+Math.sin(t*3+k)*r*8,py=h*((y+100-t*r*.067)%1)
    ctx.fillStyle=k>4?'#caddd6':'#ee4930'
    ctx.globalAlpha=(.27+.19*Math.sin(now*.0018+k*6))*(px>w*.5?.46:1)
    ctx.fillRect(px,py,r*.84,r*.54)
  }
}
let lastEmbers=-Infinity
