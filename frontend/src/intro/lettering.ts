import * as T from 'three'
import {canvasMap,distress} from '../graphics/textures.ts'
import {kit,rand,batch,flat,step} from '../graphics/craft.ts'

const {sin,cos,PI}=Math
// Cache the stained paper and glyph outlines separately. Each drop starts on an
// actual inked pixel, even when the recipient has a long Vietnamese name.
export function bleedingLetter(camera:T.PerspectiveCamera,name:string,message:string){
  const w=1024,h=1080,rng=rand(117)
  const stock=canvasMap(w,h,(c)=>{
    const g=c.createRadialGradient(506,490,22,500,510,706)
    g.addColorStop(0,'#ede0c2');g.addColorStop(.61,'#d5c19a');g.addColorStop(1,'#73512c')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let j=0;j<350;j++){
      c.fillStyle='#5422080b'
      c.beginPath();c.arc(rng()*w,rng()*h,rng()**4*89,0,2*PI);c.fill()
    }
    for(const y of [351,706]){
      const fold=c.createLinearGradient(0,y-20,0,y+20)
      for(const [a,b] of [[0,'#522c0f00'],[.45,'#472b1541'],[.5,'#fff7e898'],[1,'#fff7e800']] as const)fold.addColorStop(a,b)
      c.fillStyle=fold;c.fillRect(0,y-20,w,40)
    }
    c.strokeStyle='#752c1c';c.lineWidth=3
    c.strokeRect(24,24,w-48,h-48);c.strokeRect(32,32,w-64,h-64)
    c.fillStyle='#411005';c.textAlign='center';c.font='bold 36px Georgia,serif'
    c.fillText('Q U Ỷ   X Á',512,117)
    for(let side of [-1,1]){
      c.fillRect(side<0?194:642,103,189,2)
      c.beginPath();c.arc(512+side*318,104,5,0,7);c.fill()
    }
    c.save();c.translate(512,940);c.rotate(-.146)
    c.strokeStyle='#781305';c.fillStyle='#76170b';c.lineWidth=6
    c.strokeRect(-65,-65,130,130);c.lineWidth=2;c.strokeRect(-58,-58,116,116)
    c.font='bold 63px serif';c.fillText('VII',0,20);c.restore()
    for(let i=0;i<107;i++){
      const x=91+rng()*79,y=885+rng()*118
      c.fillStyle=i%3?'#640702d6':'#480100a9'
      c.beginPath();c.ellipse(x,y,rng()**4*19,rng()**3*13,.45,0,7);c.fill()
    }
    distress(c,w,h,41000)
  }).image
  const [summons,condition,threat]=message.split(/(?<=[.,])\s+/)
  const words=threat.split(' '),mid=Math.floor(words.length/2)
  const finalRow=772
  const lines:[number,number,string,string][]=[
    [252,.52,'Gửi '+name,'italic bold 67px'],
    [415,1.18,summons,'bold 62px'],
    [544,2.28,condition,'bold 59px'],
    [657,3.12,words.slice(0,mid).join(' '),'bold 57px'],
    [finalRow,4.08,words.slice(mid).join(' '),'bold 64px']
  ]
  const drops:{x:number;y:number;length:number;delay:number;r:number;tilt:number}[]=[]
  const ink=canvasMap(w,h,c=>{
    c.textAlign='center'
    for(const [y,,line,font] of lines){
      c.font=font+' Georgia,serif'
      const g=c.createLinearGradient(0,y-53,0,y+7)
      g.addColorStop(0,'#320404');g.addColorStop(.75,'#8c0003');g.addColorStop(1,'#5b0004')
      c.fillStyle=g;c.fillText(line,512,y,868)
    }
    const pixels=c.getImageData(0,0,w,h).data
    for(const [y,start] of lines){
      for(let i=0;i<24;i++){
        const x=Math.floor(90+rng()*840)
        for(let k=31;k>=0;k--){
          if(pixels[((k+y-15)*w+x)*4+3]<180)continue
          const length=10+rng()**2*(y===finalRow?153:95)
          drops.push({x,y:y+k-18,length,delay:start+.11+x*.0012+rng()*.44,r:.7+2.9*rng(),tilt:rng()*8-2})
          break
        }
      }
    }
  }).image
  let last=-1
  const map=canvasMap(w,h,()=>{})
  map.generateMipmaps=false;map.minFilter=T.LinearFilter
  const c=map.image.getContext('2d')
  function draw(t:number){
    const frame=Math.floor(Math.min(t,11)*24)
    if(last===frame)return
    last=frame
    c.drawImage(stock,0,0)
    for(const [y,start] of lines){
      const n=step(t,start,start+1.09)
      if(!n)continue
      const x=Math.ceil(70+n*(w-70))
      c.shadowColor='#8c0404';c.shadowBlur=3
      c.drawImage(ink,0,y-82,x,101,0,y-82,x,101)
      c.shadowBlur=0
    }
    for(const {x,y,length,delay,r,tilt} of drops){
      const f=step(t,delay,delay+1+length*.014)
      if(!f)continue
      const end=x+tilt*f,dy=length*f
      c.strokeStyle='#680202d9';c.lineWidth=r
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-2,y+dy*.24,end+3,y+dy*.43,end,y+dy);c.stroke()
      c.fillStyle='#770104';c.beginPath();c.ellipse(end,y+dy,r*1.17,r*1.78,.03,0,7);c.fill()
      c.fillStyle='#f18c7299';c.fillRect(end-.45*r,y+dy-r,.82,r)
    }
    map.needsUpdate=true
  }
  const {group,mesh,ball}=kit(camera)
  const hold=group(0,0,-1)
  const geometry=new T.PlaneGeometry(.63,.665,40,40)
  const xyz=geometry.attributes.position
  for(let i=0;i<xyz.count;i++){
    const x=xyz.getX(i),y=xyz.getY(i)
    xyz.setZ(i,.173*x*x+.025*Math.abs(y)+.003*sin(26*y+x*8)+.0016*sin(42*x+7*y))
  }
  const sheet=mesh(geometry,flat(0xfbf3e1,map),0,0,0,hold)
  sheet.material.transparent=true;sheet.material.fog=false
  sheet.material.depthTest=false;sheet.renderOrder=800
  // Fingers wrap the raised sheet, leaving the bottom line clear.
  const skin=canvasMap(192,192,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0)
    for(let [k,l] of [[0,'#271311'],[.28,'#4f291f'],[.45,'#a6654c'],[.57,'#ca856a'],[.74,'#66372c'],[1,'#20110c']] as const)g.addColorStop(k,l)
    c.fillStyle=g;c.fillRect(0,0,w,h);distress(c,w,h,1700)
  })
  for(const s of [-1,1]){
    const palm=group(s*.35,-.299,-.023,hold)
    const hand=flat(s<0?0xae9380:0xffe4ca,skin)
    const nail=flat(s<0?0xbc806a:0xe29d79,skin)
    ball(hand,0,-.146,-.03,.075,.23,.066,palm).rotation.z=s*.23
    ball(hand,0,0,0,.06,.092,.055,palm)
    const thumb=group(-s*.024,.004,.056,palm)
    thumb.rotation.z=s*.58
    ball(hand,0,.035,0,.032,.078,.031,thumb)
    ball(hand,0,.102,0,.028,.049,.026,thumb)
    ball(nail,0,.115,.021,.022,.027,.006,thumb)
    ball(hand,s*.007,.092,-.007,.024,.035,.033,palm)
    batch(palm)
    for(const part of palm.children){
      if(!(part instanceof T.Mesh))continue
      part.material.transparent=true;part.material.depthTest=false;part.material.fog=false
      part.renderOrder=part.material===nail?802:801
    }
  }
  hold.visible=false
  return (seconds:number,lower:number,reduced:boolean)=>{
    hold.visible=seconds>=0&&lower<1
    if(!hold.visible)return
    draw(seconds)
    const up=step(seconds,0,.53)-lower
    hold.position.y=.023-1.23*(1-up)
    hold.scale.setScalar(Math.min(1.35,camera.aspect*2.32))
    hold.rotation.set(-.018-.72*(1-up),-.02+.22*(1-up),.016+(reduced?0:.011*sin(2*seconds)+.004*cos(seconds*7)))
  }
}
