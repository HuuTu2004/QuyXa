import type {FloorPlan,Position} from './collision.ts'

// Optional, north-up inspection view. All dimensions come from the active
// collision plan. No canvas or drawing work is needed during normal play.
export function createPlanView(section:HTMLElement){
  let ctx:CanvasRenderingContext2D|null=null
  function dispose(){
    ctx?.canvas.remove()
    ctx=null
  }
  function toggle(){
    if(ctx)return dispose()
    const canvas=document.createElement('canvas')
    canvas.width=480;canvas.height=464
    canvas.className='collision-view'
    ctx=canvas.getContext('2d')
    if(ctx)section.append(canvas)
  }
  function draw(plan:FloorPlan,p:Position,yaw:number){
    if(!ctx)return
    const c=ctx,[l,r,f,b]=plan.bounds
    const scale=Math.max(23,Math.min(46,208/(r-l)))
    const offset=(v:number,a:number,b:number,size:number)=>
      size*2>b-a?(a+b)/2:Math.max(a+size,Math.min(b-size,v))
    const x=offset(p.x,l,r,101/scale),z=offset(p.z,f,b,72/scale)
    const coords='X '+p.x.toFixed(2)+'    Z '+p.z.toFixed(2)
    c.canvas.setAttribute('aria-label','Vùng va chạm, '+coords)
    c.setTransform(2,0,0,2,0,0)
    c.clearRect(0,0,240,232)
    c.fillStyle='#081012ed';c.fillRect(0,0,240,232)
    c.fillStyle='#f2d6ac';c.font='600 15px "Barlow Condensed",sans-serif'
    c.fillText('VÙNG VA CHẠM',13,23)
    c.fillStyle='#bbaf99';c.font='12px monospace'
    c.fillText('F3',211,22)
    c.fillText(coords,13,218)
    c.fillText('1 m',204,218)
    c.fillRect(218-scale/2,199,scale,1)
    c.save()
    c.beginPath();c.rect(10,33,220,160);c.clip()
    c.translate(120-x*scale,113-z*scale)
    c.scale(scale,scale)
    c.fillStyle='#172628';c.fillRect(l,f,r-l,b-f)
    c.strokeStyle='#cec5a8';c.lineWidth=1/scale;c.strokeRect(l,f,r-l,b-f)
    c.beginPath();c.rect(l,f,r-l,b-f);c.clip()
    c.fillStyle='#d9efed20'
    for(let i=Math.ceil(l);i<r;i++)c.fillRect(i,f,.6/scale,b-f)
    for(let i=Math.ceil(f);i<b;i++)c.fillRect(l,i,r-l,.6/scale)
    const d=plan.radius
    for(const [u,v,a,b] of plan.zones){
      c.fillStyle='#e24e3f4f';c.fillRect(u,a,v-u,b-a)
      c.strokeStyle='#f5826faa';c.strokeRect(u,a,v-u,b-a)
      c.fillStyle='#8b3b32';c.fillRect(u+d,a+d,v-u-2*d,b-a-2*d)
    }
    c.restore()
    c.save()
    c.translate(120+(p.x-x)*scale,113+(p.z-z)*scale)
    c.rotate(-yaw)
    c.fillStyle='#a4f7e437'
    c.beginPath();c.moveTo(0,0);c.arc(0,0,scale*1.57,-2.17,-.97);c.fill()
    c.fillStyle='#8eebd7'
    c.beginPath();c.moveTo(0,-10);c.lineTo(6,6);c.lineTo(0,3);c.lineTo(-6,6);c.fill()
    c.restore()
  }
  return {toggle,draw,dispose}
}
