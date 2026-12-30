import * as T from 'three'
import {flat,lit,rand} from '../graphics/craft.ts'
import {canvasMap,radial} from '../graphics/textures.ts'

export function lettering(label:string,paper='#433328',ink='#f4d297'){
  return canvasMap(256,128,(c,w,h)=>{
    c.fillStyle=paper;c.fillRect(0,0,w,h)
    c.lineWidth=4;c.strokeStyle=ink;c.strokeRect(5,5,w-10,h-10)
    c.font='bold 84px Georgia';c.textAlign='center';c.fillStyle=ink
    c.fillText(label,w/2,94,231)
  })
}
function surface(kind:'wall'|'wood'|'tiles'|'carpet'|'paper'|'stain'){
  const rng=rand(3128)
  const map=canvasMap(512,512,(c,w,h)=>{
    const rect=(color:string,x:number,y:number,a:number,b:number)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
    if(kind==='wall'){
      rect('#978f71',0,0,w,h)
      for(let i=0;i<=8;i++)for(let j=-1;j<=8;j++){
        c.save();c.translate(64*i,64*j+(i%2)*32)
        c.fillStyle='#5143254b';c.strokeStyle='#efe8b356'
        for(let a=0;a<4;a++){
          c.rotate(Math.PI/2);c.beginPath()
          c.moveTo(0,29);c.bezierCurveTo(9,14,1,11,0,3)
          c.bezierCurveTo(-4,11,-7,15,0,29);c.fill();c.stroke()
          c.beginPath();c.arc(10,10,4,0,6.29);c.fill()
        }
        c.restore()
      }
    }else if(kind==='wood'){
      rect('#714737',0,0,w,h)
      for(let i=0;i<8;i++){
        const y=64*i
        rect(i%2?'#25120e38':'#ffd6940e',0,y,w,63)
        rect('#190e0b',0,y,w,2);rect('#b98557',0,y+2,w,1)
        rect('#241711',i%2?100:365,y,2,64)
        for(let n=0;n<370;n++){
          c.beginPath();c.strokeStyle=n%2?'#ffcb7a11':'#210d0624'
          const u=rng()*512,v=y+rng()*64
          c.moveTo(u,v);c.quadraticCurveTo(u+50,v+rng()*8-4,u+180*rng(),v);c.stroke()
        }
      }
    }else if(kind==='tiles'){
      for(let i=0;i<8;i++)for(let j=0;j<8;j++){
        rect('#423c32',i*64,j*64,64,64)
        rect((i+j)%2?'#afaa97':'#4e5751',i*64,j*64,62,62)
        rect('#fff7c855',i*64,j*64,62,1)
      }
    }else if(kind==='carpet'){
      rect('#73282a',0,0,w,h)
      for(let i=0;i<2;i++){
        c.save()
        if(i){c.translate(w,h);c.rotate(Math.PI)}
        for(const x of [5,11,41,44,62])rect('#bd8c59',x,0,3,h)
        for(let j=0;j<16;j++){
          c.save();c.translate(26,16+j*32);c.rotate(.7854);rect('#d5a46b',-7,-7,14,14);rect('#4a2224',-4,-4,8,8);c.restore()
        }
        for(let j=0;j<4;j++){
          c.save();c.translate(256,j*128+64);c.scale(1,.48);c.rotate(.7854)
          c.strokeStyle='#daac6473';c.lineWidth=6
          for(const n of [36,47,86])c.strokeRect(-n,-n,n*2,n*2)
          c.restore()
        }
        c.restore()
      }
    }else if(kind==='paper')rect('#c4b49a',0,0,w,h)
    else{
      for(let j=0;j<340;j++){
        const a=rng()*6.28,r=170*rng()**1.5
        c.beginPath();c.fillStyle='#3d0b06b8'
        c.arc(256+Math.sin(a)*r,256+Math.cos(a)*r,rng()**3*42+1,0,6.3);c.fill()
      }
      return
    }
    for(let n=0;n<27000;n++){
      const v=rng()
      rect(n%2?'#26191228':'#f7ebc719',rng()*w,rng()*h,1+v*3,kind==='wall'?rng()**7*47+2:2+v)
    }
    for(let j=0;j<32;j++){
      const x=rng()*w,y=rng()*h,r=50+rng()*140
      const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,'#1e160f31');g.addColorStop(1,'#1e160f00')
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
    }
    if(kind==='wall'){
      const g=c.createLinearGradient(0,0,0,h)
      for(const [p,v] of [[0,.88],[.14,.14],[.65,.04],[.73,.46],[1,.93]])g.addColorStop(p,'rgba(23,14,8,'+v+')')
      c.fillStyle=g;c.fillRect(0,0,w,h)
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  return map
}

export function palette(){
  const layer={transparent:true,depthWrite:false}
  const glow=radial([[0,'#fff'],[.14,'#ffddaa92'],[.53,'#ffbe6d24'],[1,'#ffd09800']])
  return {
    wall:lit(0xffffff,surface('wall')),boards:lit(0xffffff,surface('wood')),
    tile:lit(0xffffff,surface('tiles'),{shininess:59,specular:0x595453}),
    rug:lit(0xffffff,surface('carpet')),plaster:lit(0xd5cfbe,surface('paper')),
    ink:lit(0x161719),walnut:lit(0x45291e),edge:lit(0x84583b),red:lit(0x7c2420),
    iron:lit(0x373935,null,{specular:0x6e6554,shininess:48}),
    gilt:lit(0xc89d58,null,{specular:0xffdfa6,shininess:34}),
    linen:lit(0xc9c4ab,surface('paper')),white:lit(0xece5d5),green:lit(0x425947),
    stain:lit(0x801f12,surface('stain'),layer),
    contact:flat(0x080604,radial([[0,'#ffff'],[.42,'#fffc'],[.75,'#fff4'],[1,'#fff0']]),layer),
    pane:flat(0xafd6da,canvasMap(256,512,(c,w,h)=>{
      const r=rand(18),g=c.createLinearGradient(0,0,0,h)
      g.addColorStop(0,'#cdddde');g.addColorStop(.49,'#e7e2ca');g.addColorStop(1,'#415851')
      c.fillStyle=g;c.fillRect(0,0,w,h)
      for(let i=0;i<35;i++){
        const x=w*r(),y=h*(.38+r()*.6)
        c.fillStyle='#213b3647';c.fillRect(x,y,4,h-y)
        for(let j=0;j<9;j++){
          c.beginPath();c.arc(x+r()*30-15,y+r()*45,r()*46,0,6.3);c.fill()
        }
      }
      for(let i=0;i<590;i++){
        c.fillStyle='#eef7ff49';c.fillRect(r()*w,r()*h,1,r()**6*83+1)
      }
    })),
    bulb:flat(0xffd39a),pool:flat(0xffba6d,glow,{...layer,blending:T.AdditiveBlending,opacity:.43}),
    haze:flat(0xffdf93,glow,{...layer,blending:T.AdditiveBlending,opacity:.29,side:T.DoubleSide,forceSinglePass:true}),
    glow
  }
}
export type Palette=ReturnType<typeof palette>

