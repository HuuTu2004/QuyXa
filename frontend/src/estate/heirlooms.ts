import * as T from 'three'
import {batch,kit,lit,rand} from '../graphics/craft.ts'
import {canvasMap} from '../graphics/textures.ts'
import type {Palette} from './materials.ts'

const {PI,sin,cos}=Math

function lettering(page:number){
  const r=rand(391+page)
  return canvasMap(640,896,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0)
    for(const [s,color] of [[0,'#986844'],[.028,'#ceac78'],[.11,'#e8d4a3'],[.63,'#eddbb2'],[.97,'#d3ba88'],[1,'#925f3e']] as const)g.addColorStop(s,color)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<37000;i++){
      c.fillStyle=i%2?'#381e0721':'#faffc124'
      c.fillRect(r()*w,r()*h,1+r()*4,1+r()*2)
    }
    for(let i=0;i<38;i++){
      const x=r()*w,y=r()*h,q=10+r()**3*114
      const g=c.createRadialGradient(x,y,1,x,y,q)
      g.addColorStop(0,'#64280407');g.addColorStop(.89,'#7c381a15');g.addColorStop(.98,'#8d472d33');g.addColorStop(1,'#6e371300')
      c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)
    }
    c.lineWidth=1;c.strokeStyle='#8d594469'
    for(let i=0;i<18;i++){
      c.beginPath();c.moveTo(27,105+i*41);c.lineTo(606,105+i*41);c.stroke()
    }
    c.fillStyle='#ab513b91';c.fillRect(52,40,2,803)
    c.fillStyle='#492e22'
    c.font='italic bold 34px Georgia'
    c.fillText(page?'12 · VII · 2037':'22 · VI · 2037',65,87)
    c.font='italic 33px Georgia'
    const entries=page?['Hôm nay mẹ lại gọi.','Mẹ nhớ mình.','','Mẹ nói mẹ lạnh.','Chỉ cần mình mở cửa…','','','','Mình đã mở.']:
      ['Bà ngoại mất rồi.','Mẹ treo ngọc bên song cửa.','','Mình ở lại với bà Vương.','Mẹ dặn phải cài chốt.','','Dù ai gọi cũng không mở.','Kể cả mẹ.']
    for(const [i,line] of entries.entries()){
      c.save();c.translate(71,147+i*41);c.rotate((r()-.5)*.026)
      c.fillText(line,0,0,500);c.restore()
    }
    if(page){
      c.strokeStyle='#5a160d9a';c.lineWidth=3
      for(let j=0;j<7;j++){
        c.beginPath();c.moveTo(63,490+r()*13);c.lineTo(231+r()*95,491+r()*12);c.stroke()
      }
      for(let j=0;j<39;j++){
        c.fillStyle='#47120988';c.beginPath();c.arc(314+184*r(),482+r()**2*246,1+r()**5*9,0,PI*2);c.fill()
      }
    }else{
      c.strokeStyle='#795b46';c.lineWidth=2
      for(let i=0;i<3;i++){
        c.beginPath();c.ellipse(421+r()*4,617+r()*4,86,83,0,0,PI*2);c.stroke()
        c.beginPath();c.ellipse(421+r()*4,617+r()*4,34,33,0,0,PI*2);c.stroke()
        c.beginPath();c.moveTo(422+r()*4,443);c.lineTo(420+r()*4,553);c.moveTo(421,702);c.lineTo(390+r()*60,814);c.stroke()
      }
    }
    c.font='22px Georgia';c.fillText(String(16+page),310,857)
  })
}

export function heirlooms(m:Palette){
  const r=rand(621)
  const copper=lit(0x996337,m.boards.map,{specular:0xf0bc86,shininess:27})
  const gold=lit(0xe3b064,null,{specular:0xffdead,shininess:43})
  const yarn=lit(0x8f100d,null,{emissive:0x250100})
  const gem=lit(0xffffff,canvasMap(512,512,(c,w,h)=>{
    c.fillStyle='#911008';c.fillRect(0,0,w,h)
    for(let j=0;j<420;j++){
      const x=r()*w,y=r()*h,q=r()**3*96+3
      const g=c.createRadialGradient(x,y,0,x,y,q)
      g.addColorStop(0,j%2?'#40000ad9':'#ee491da9');g.addColorStop(1,'#fcb66c00')
      c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)
    }
    for(let i=0;i<128;i++){
      c.strokeStyle='#ffe48539';c.lineWidth=.4+r()*1.8;c.beginPath()
      const x=r()*w,y=r()*h;c.moveTo(x,y)
      c.bezierCurveTo(x+33,y-13,x+29,y+31,x+88,y-25);c.stroke()
    }
  }),{emissive:0x410402,specular:0xff9467,shininess:72})
  const jewel=new T.Group()
  {
    const {mesh,rod,ball,pipe}=kit(jewel)
    const ring=mesh(new T.TorusGeometry(.089,.045,24,80),gem,0,0,0)
    ring.scale.z=.432
    for(const s of [-1,1]){
      for(const radius of [.056,.121])mesh(new T.TorusGeometry(radius,.00163,6,58),gold,0,0,s*.0136)
      for(let i=0;i<12;i++){
        const a=2*PI*i/12
        const pts:number[][]=[]
        for(let j=0;j<=21;j++){
          const t=j/21,f=a+t*.53,rad=.088+.021*sin(2*PI*t)
          pts.push([rad*sin(f),rad*cos(f),s*(.020-.003*sin(t*2*PI)**2)])
        }
        pipe(i%3===0?gold:copper,pts,.00191,undefined,16)
        ball(gold,.089*sin(a),.089*cos(a),.019*s,.0035,.0035,.0035)
      }
      for(let j=0;j<2;j++){
        const yy=j===0?1:-1
        pipe(yarn,[[0,.065*yy,.004],[.01*s,.058*yy,.023],[.011*s,.128*yy,.022],[.002*s,.157*yy,0]],.0041)
      }
      for(let j=0;j<3;j++){
        const bead=mesh(new T.TorusGeometry(.019,.0036,6,20),yarn,.014*s,.167+j*.003,j*.002)
        bead.scale.x=.71;bead.rotation.z=-s*.59
      }
    }
    for(const h of [.143,.189,-.145,-.184])ball(gold,0,h,0,.011,.006,.011)
    ball(gem,0,-.164,0,.014,.016,.014)
    rod(yarn,[0,-.204,0],[0,-.183,0],.012,.007)
    for(let i=0;i<24;i++){
      const a=i*PI/12
      pipe(i%3?yarn:m.red,[[.009*sin(a),-.196,.009*cos(a)],[.014*sin(a),-.237,.014*cos(a)],[.021*sin(a)+.008,-.314+r()*.017,.021*cos(a)]],.0019,undefined,5)
    }
    batch(jewel)
  }
  const diary=new T.Group()
  {
    const {box,ball,mesh,group,pipe}=kit(diary)
    const leather=lit(0x7c2423,m.plaster.map)
    const edge=lit(0xffffff,canvasMap(256,128,(c,w,h)=>{
      for(let y=0;y<h;y++){
        c.fillStyle='hsl(37 31% '+(51+r()*32)+'%)';c.fillRect(0,y,w,1)
      }
    }))
    for(const s of [-1,1]){
      const side=group(s*.179,.026,0)
      box(leather,0,-.017,0,.359,.022,.505,.009,side)
      box(edge,0,.009,0,.335,.037,.482,.004,side)
      const geo=new T.PlaneGeometry(.344,.482,28,2).rotateX(-PI/2)
      const attr=geo.getAttribute('position')
      for(let i=0;i<attr.count;i++){
        const x=attr.getX(i),u=.5+s*x/.344
        attr.setY(i,.029+.023*Math.max(0,sin(u*PI))**.63+.005*cos(PI*u))
      }
      geo.computeVertexNormals()
      mesh(geo,lit(0xffffff,lettering(s===1?1:0)),0,0,0,side)
      for(const j of [-1,1])box(gold,.166*s,-.014,.242*j,.024,.021,.02,0,side)
    }
    for(let j=0;j<12;j++)ball(copper,0,.059,-.221+j*.04,.004,.004,.006)
    pipe(leather,[[0,.045,-.245],[-.003,.054,0],[-.008,.052,.216],[-.046,.005,.291]],.009)
    batch(diary)
  }
  return {jewel,diary}
}

