import * as T from 'three'
import {kit,lit,rand} from '../graphics/craft.ts'
import {canvasMap} from '../graphics/textures.ts'
import type {Palette} from './materials.ts'
const {PI,sin,cos}=Math

// Render branches and individual leaves into cutout clusters at load time.
// Several planes oriented around each twig preserve depth from the path.
function spray(flower=false){
  return canvasMap(512,512,c=>{
    const r=rand(flower?131:766)
    function twig(x:number,y:number,a:number,len:number,depth:number){
      const u=x+len*sin(a),v=y-len*cos(a)
      c.strokeStyle=depth>1?'#544639':'#5e6432'
      c.lineCap='round';c.lineWidth=.82+depth*1.13
      c.beginPath();c.moveTo(x,y)
      c.quadraticCurveTo((x+u)/2+r()*21-10,(y+v)/2,u,v);c.stroke()
      if(depth){
        for(let i=-1;i<=1;i++)twig(u,v,a+i*1.04+r()*.67-.35,len*(.46+r()*.43),depth-1)
      }
      if(depth<=1){
        for(let i=0;i<22;i++){
          const k=r(),px=u+(x-u)*k+(r()-.5)*55,py=v+(y-v)*k+(r()-.5)*51
          c.save();c.translate(px,py);c.rotate(a+(r()-.5)*3.9)
          const size=7+14*r()
          const tone=18+Math.floor(r()*23)+Math.floor(14*(1-py/512))
          c.fillStyle='hsl('+(76+r()*35)+',30%,'+tone+'%)'
          c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-size*.55,-size*.51,-size*.25,-size*.86,0,-size)
          c.bezierCurveTo(size*.45,-size*.72,size*.39,-size*.31,0,0);c.fill()
          c.strokeStyle='#f9ef9559';c.lineWidth=1;c.beginPath();c.moveTo(0,0);c.lineTo(0,-size*.84);c.stroke()
          c.restore()
        }
        if(flower&&r()>.68){
          for(let j=0;j<4;j++){
            const xx=u+r()*50-25,yy=v+r()*39-19
            for(let i=0;i<7;i++){
              c.fillStyle=['#981b20','#d34536','#ee7862','#ac302c'][Math.floor(r()*4)]
              c.beginPath();c.arc(xx+cos(i)*7,yy+sin(i)*7,r()*5+4,0,2*PI);c.fill()
            }
            c.fillStyle='#f2ad55';c.fillRect(xx-2,yy-2,5,5)
          }
        }
      }
    }
    for(const a of [-.86,-.13,.69])twig(251,481,a,142,4)
    // Taper the outermost leaves to break up straight cutout edges.
    const border=c.createRadialGradient(256,253,172,256,253,251)
    border.addColorStop(0,'#fff');border.addColorStop(1,'#fff0')
    c.globalCompositeOperation='destination-in'
    c.fillStyle=border;c.fillRect(0,0,512,512)
    c.globalCompositeOperation='source-over'
  })
}

export function landscape(){
  const r=rand(1258)
  const grass=canvasMap(512,512,(c,w,h)=>{
    c.fillStyle='#536143';c.fillRect(0,0,w,h)
    for(let i=0;i<75000;i++){
      c.fillStyle=['#1c341986','#a7af586b','#43442a8c','#bdcc729d'][i%4]
      c.fillRect(r()*w,r()*h,.7+2*r(),r()*8+.25)
    }
  })
  const stone=canvasMap(768,768,(c,w,h)=>{
    c.fillStyle='#484538';c.fillRect(0,0,w,h)
    for(let i=0;i<6;i++)for(let j=0;j<8;j++){
      const x=128*i,y=96*j
      c.fillStyle='#6d6354';c.fillRect(x+2,y+2,125,93)
      c.fillStyle='hsl('+(32+12*r())+',12%,'+(50+15*r())+'%)';c.fillRect(x+4,y+3,122,90)
      c.fillStyle='#e5dbc8';c.fillRect(x+4,y+3,122,1)
      for(let n=0;n<23;n++){
        const a=x+6+r()*115,b=y+5+r()*86,q=3+r()*29
        const g=c.createRadialGradient(a,b,0,a,b,q)
        g.addColorStop(0,n%2?'#2f220e39':'#ece9d42f')
        g.addColorStop(1,'#c3ae7500');c.fillStyle=g;c.fillRect(a-q,b-q,2*q,2*q)
      }
    }
    for(let i=0;i<87000;i++){
      c.fillStyle=i%2?'#f1dbb13d':'#0a0a0855'
      c.fillRect(r()*w,r()*h,1+r()*2,.7+r()*3)
    }
  })
  for(const texture of [stone,grass]){
    texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4
  }
  grass.repeat.set(19,22)
  stone.repeat.set(1,4.9)
  return {lawn:lit(0xb3c188,grass),stone:lit(0xffffff,stone,{specular:0x5a5650,shininess:28})}
}

export function greenery(yard:T.Group,groves:T.Group[],m:Palette,simple:boolean){
  const r=rand(781162)
  const {mesh,group,rod,floor,panel,pipe}=kit(yard,simple)
  const bark=lit(0x4a3b2f,m.boards.map)
  const opts={side:T.DoubleSide,alphaTest:.43,shininess:1}
  const cluster=spray(),bloom=spray(true)
  const leaves=lit(0x869667,cluster,opts),rose=lit(0xe9cbbc,bloom,opts),ivy=lit(0x718653,cluster,opts)
  const eclipse=lit(0x182519,cluster,opts)
  const shade=new T.MeshBasicMaterial({color:0x10130b,map:cluster,transparent:true,opacity:.32,depthWrite:false})
  const trees=group(0,0,0)
  // Spray masks fade to zero before the corners. Skip those fragments while
  // leaving a margin for filtering the original texture at a distance.
  let trimmed:T.ShapeGeometry|undefined
  if(simple){
    const tip=.5,edge=.23
    const outline=new T.Shape([
      new T.Vector2(-tip,-edge),new T.Vector2(-edge,-tip),new T.Vector2(edge,-tip),new T.Vector2(tip,-edge),
      new T.Vector2(tip,edge),new T.Vector2(edge,tip),new T.Vector2(-edge,tip),new T.Vector2(-tip,edge)
    ])
    trimmed=new T.ShapeGeometry(outline)
    const uv=trimmed.getAttribute('uv')
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+.5,uv.getY(i)+.5)
  }
  function foliage(mat:T.Material,x:number,y:number,z:number,w:number,h:number,p:T.Group){
    if(!trimmed)return panel(mat,x,y,z,w,h,p)
    const card=mesh(trimmed,mat,x,y,z,p)
    card.scale.set(w,h,1)
    return card
  }
  for(const [side,s] of [-1,1].entries()){
    for(const z of [12.9,18.6,24,33]){
      const canopy=z>=24?groves[side]:trees
      const x=s*((z<13?10.34:8.61)+r()*2.01)
      const h=5+r()*5
      floor(m.contact,x,.008,z,8,7,canopy)
      rod(bark,[x,0,z],[x-s*.49,h*.55,z+.42],.392,.173,canopy)
      for(let i=0;i<6;i++){
        const a=r()*PI*2
        rod(bark,[x,.54,z],[x+cos(a)*1.3,-.03,z+sin(a)*1.3],.188,.027,canopy)
        const xx=x+3.1*cos(a),yy=h*(.61+.38*r()),zz=z+sin(a)*3
        rod(bark,[x-s*.39,h*.391,z+.33],[xx,yy,zz],.109,.026,canopy)
        for(let j=0;j<3;j++){
          const b=2*PI*r(),gx=xx+1.29*sin(b),gy=yy+.7+r()*1.22,gz=Math.max(12.96,zz+1.29*cos(b))
          rod(bark,[xx,yy,zz],[gx,gy,gz],.048,.007,canopy)
          const f=foliage(i%3?leaves:ivy,gx,gy,gz,3.2+r()*2.45,3.8+r(),canopy)
          f.rotation.set(r()*1.12-.23,b,.49-r())
        }
      }
      for(let i=0;i<2;i++){
        const h=5+6*r()
        foliage(eclipse,s*(10+r()*4),h*.42,z+i*1.52,h,h,canopy).rotation.y=-s*1.38
      }
    }
    for(let i=0;i<86;i++){
      const z=11.9+9.62*r(),x=s*(1.63+5.87*r())
      if(s<0&&z>12.67&&z<18.26&&x< -2.22)continue
      const height=.33+r()**2*1.05
      floor(m.contact,x,.002,z,height*1.64,height*1.27,trees)
      for(let j=0;j<2;j++){
        foliage((i%5===0&&j===0)?rose:leaves,x,height*.31,z,height*1.57,height,trees).rotation.set(.17,PI*j/3+.21*r(),r()-.5)
      }
    }
    for(let i=0;i<21;i++){
      const x=s*(1.43+r()*.65),z=11.83+i*.482
      foliage(i%6===0?rose:ivy,x,.116,z,.67,.45,trees).rotation.y=-s*(r()+.43)
      if(i%4===1)floor(shade,x-s*.65,.018,z,3.9,4.4,trees).rotation.z=r()*PI
    }
    for(const x of [s*7.21,s*4.41]){
      const h=x*s>5?9.6:5.26
      for(let i=0;i<22;i++){
        const y=.28+h*r()
        foliage(i%9===0?rose:ivy,x+r()*1.38-.69,y,10.79+r()*.128,1.39,1.8,trees).rotation.z=PI+r()*1.3-.65
      }
      pipe(bark,[[x,0,10.7],[x+.12,1.52,10.7],[x-.14,3.38,10.8],[x+.11,h,10.73]],.023,trees)
    }
    for(let i=0;i<23;i++){
      const x=s*(.83+r()*2.49),y=3.45+r()*.42
      foliage(i%4?ivy:rose,x,y,12.77,1.18,1.36,trees).rotation.z=PI+.58-r()
    }
  }
  const scatter=lit(0xa37437,null,{side:T.DoubleSide})
  for(let i=0;i<140;i++){
    const x=Math.sign(i%2-.5)*(r()**.42*1.43),z=12+r()*9.1
    const leaf=mesh(new T.CircleGeometry(1,5),i%4?m.green:scatter,x,.012,z,trees)
    leaf.scale.set(.023,.067,1);leaf.rotation.set(-1.54,r()*.11,r()*6.28)
  }
}
