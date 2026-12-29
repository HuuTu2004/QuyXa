import * as T from 'three'
import {kit,lit,rand} from '../graphics/craft.ts'
import {canvasMap} from '../graphics/textures.ts'
import type {Palette} from './materials.ts'

const {sin,cos,PI}=Math
function inkLandscape(){
  const r=rand(113)
  return canvasMap(768,384,(c,w,h)=>{
    c.fillStyle='#d6bd8d';c.fillRect(0,0,w,h)
    c.fillStyle='#bb4226';c.beginPath();c.arc(476,87,41,0,2*PI);c.fill()
    for(let i=0;i<5;i++){
      c.fillStyle=['#ac9c7d','#8d866f','#717666','#494f46','#303b31'][i]
      c.beginPath();c.moveTo(0,h)
      for(let x=0;x<=w;x+=3){
        const y=129+i*57+sin(.026*x+i)*29+54*cos(.012*x+i*3)+16*cos(.079*x+i)+7*r()
        c.lineTo(x,y)
      }
      c.lineTo(w,h);c.fill()
    }
    c.fillStyle='#d6bd8d';c.fillRect(0,298,768,86)
    for(let j=0;j<80;j++){
      c.fillStyle='#494f465c';c.fillRect(r()*w,301+r()*84,72*r(),2)
    }
    for(let j=0;j<8;j++){
      const x=r()*216,y=r()*130+78
      c.fillStyle='#30382d'
      c.fillRect(x,y,5,h-y)
      for(let k=0;k<86;k++){
        c.beginPath();c.arc(x+r()*146-68,y+r()*96,r()*12,0,PI*2);c.fill()
      }
    }
    for(let i=0;i<15000;i++){
      c.fillStyle=i%2?'#3d2a1637':'#ffe8ce38';c.fillRect(r()*w,r()*h,3,2)
    }
  })
}

export function dressRooms(ground:T.Group,rooms:T.Group,attic:T.Group,m:Palette){
  const {group,box,ball,rod,pipe,panel,mesh,floor}=kit(ground)
  const r=rand(74674)
  const brass=m.gilt,ceramic=lit(0x71868a,null,{specular:0xc4d3cd,shininess:56})
  const steel=lit(0xb1ae9c,null,{specular:0xd6e1ec,shininess:33})
  const print=lit(0xffffff,inkLandscape())
  function picture(p:T.Group,x:number,y:number,z:number,a:number,width:number){
    const g=group(x,y,z,p)
    g.rotation.y=a
    const h=width*.55
    box(m.walnut,0,0,0,width,h,.076,0,g)
    box(brass,0,0,.041,width-.063,h-.06,.021,0,g)
    box(m.walnut,0,0,.048,width-.085,h-.085,.023,0,g)
    box(m.linen,0,0,.059,width-.13,h-.12,.02,0,g)
    panel(print,0,0,.073,width-.21,h-.187,g)
    for(const s of [-1,1])for(const j of [-1,1])ball(brass,(width*.5-.043)*s,(h*.5-.044)*j,.053,.023,.023,.021,g)
  }
  function clock(p:T.Group,x:number,y:number,z:number,a:number){
    const g=group(x,y,z,p);g.rotation.y=a
    for(const [radius,d,mat] of [[.351,.04,m.walnut],[.312,.074,brass],[.29,.082,m.linen]] as const){
      rod(mat,[0,0,0],[0,0,d],radius,radius,g)
    }
    for(let i=0;i<12;i++){
      const b=i*PI/6
      box(m.ink,sin(b)*.257,cos(b)*.257,.085,.016,.048,.01,0,g).rotation.z=-b
    }
    for(const b of [.26,2.48])rod(m.ink,[0,0,.102],[.184*sin(b),.184*cos(b),.102],.012,.007,g)
    ball(brass,0,0,.124,.021,.021,.012,g)
  }
  function vase(p:T.Group,x:number,y:number,z:number,size:number){
    const g=group(x,y,z,p);g.scale.setScalar(size)
    rod(ceramic,[0,0,0],[0,.24,0],.102,.136,g)
    ball(ceramic,0,.216,0,.141,.145,.141,g)
    rod(ceramic,[0,.21,0],[0,.45,0],.096,.05,g)
    for(const a of [.058,.193,.414])rod(brass,[0,a,0],[0,a+.013,0],a>.3?.067:.134,a>.3?.068:.135,g)
    for(let j=0;j<8;j++){
      const xx=r()*.47-.235,zz=r()*.33-.165,h=.63+r()*.42
      rod(m.green,[0,.33,0],[xx,h,zz],.008,.005,g)
      for(let i=0;i<4;i++){
        const l=ball(m.green,xx+(i%2?1:-1)*.059,h-.12-i*.057,zz,.092,.015,.039,g)
        l.rotation.z=i%2?.635:-.635
      }
      for(let i=0;i<6;i++)ball(j%2?m.linen:m.red,xx+.037*sin(i),h+.032*cos(i),zz,.029,.032,.035,g)
    }
  }
  function lamp(p:T.Group,x:number,h:number,z:number){
    rod(m.iron,[x,h,z],[x,h+.065,z],.143,.111,p)
    rod(brass,[x,h+.03,z],[x,h+.54,z],.019,.018,p)
    rod(m.linen,[x,h+.349,z],[x,h+.637,z],.209,.127,p)
    for(const [height,radius] of [[.34,.214],[.631,.136]])rod(brass,[x,h+height,z],[x,h+height+.02,z],radius,radius,p)
    ball(m.bulb,x,h+.348,z,.082,.049,.082,p)
    panel(m.haze,x,h+.403,z,.97,1.14,p)
    floor(m.pool,x,h+.009,z,1.14,1.16,p)
  }
  function bottle(p:T.Group,x:number,y:number,z:number,h:number,i:number){
    const b=i%3?m.green:m.red
    rod(b,[x,y,z],[x,y+h*.75,z],.044,.044,p)
    rod(b,[x,y+h*.74,z],[x,y+h*.87,z],.044,.024,p)
    rod(i%2?m.plaster:brass,[x,y+h*.86,z],[x,y+h,z],.029,.028,p)
    rod(m.linen,[x,y+.024,z],[x,y+h*.61,z],.046,.046,p)
    rod(m.red,[x,y+h*.5,z],[x,y+h*.54,z],.047,.047,p)
  }
  function saucer(p:T.Group,x:number,y:number,z:number){
    rod(m.white,[x,y,z],[x,y+.032,z],.083,.146,p)
    rod(ceramic,[x,y+.034,z],[x,y+.129,z],.059,.068,p)
    mesh(new T.TorusGeometry(.037,.008,5,16),ceramic,x+.068,y+.08,z,p)
    rod(m.walnut,[x,y+.129,z],[x,y+.131,z],.062,.062,p)
  }
  picture(rooms,-5.71,2.113,-7.823,0,2.53)
  picture(rooms,4.7,2.181,-2.148,PI,2.071)
  picture(ground,4.71,1.977,9.81,PI,2.82)
  clock(ground,-2.61,2.11,-3.805,0)
  clock(rooms,-3.01,2.06,-2.166,PI)
  clock(attic,2.66,2.144,-19.79,0)
  vase(rooms,-2.91,.817,-2.749,.91)
  vase(ground,3.498,.826,9.52,1.02)
  vase(ground,4.2,.859,2.806,1.127)
  lamp(rooms,-3.82,.857,-7.072)
  lamp(rooms,4.93,.857,-5.539)
  lamp(attic,-1.994,.837,-18.709)
  for(let j=0;j<4;j++)bottle(rooms,-4.41+.072*j,.863,-6.762+(j%2)*.12,.141+r()*.084,j)
  for(let i=0;i<2;i++){
    const x=2.689+i*.31
    const g=group(x,.84,9.41,ground)
    box(m.linen,0,0,0,.229,.02,.131,0,g)
    box(m.red,.04,.014,.02,.069,.014,.043,0,g)
    g.rotation.y=r()-.5
  }
  saucer(rooms,5.23,.851,-5.39);saucer(attic,-2.957,.837,-18.04)
  // Dining place settings, stacked bowls, enamel sink and spice shelf.
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const x=3.58+i*.927,z=2.81+side*.387
      for(const s of [-1,1]){
        box(steel,x+.217*s,.871,z,.019,.017,.31,0,ground)
        ball(steel,x+.217*s,.871,z+.148*side,.036,.011,.063,ground)
      }
      rod(ceramic,[x+.318,.854,z-side*.245],[x+.318,1.016,z-side*.245],.047,.059,ground)
    }
  }
  box(steel,-4.26,1.008,-3.489,.937,.044,.49,0,ground)
  box(m.iron,-4.26,1.038,-3.489,.82,.021,.406,0,ground)
  pipe(steel,[[-4.28,1.039,-3.743],[-4.28,1.44,-3.734],[-4.28,1.426,-3.494],[-4.28,1.319,-3.464]],.019,ground)
  for(let i=0;i<7;i++)rod(m.white,[-5.31,1.001+i*.042,-3.43],[-5.31,1.076+i*.042,-3.43],.129,.163,ground)
  for(let i=0;i<3;i++)box(m.edge,-5.96+i*.13,1.204,-3.61,.071,.405,.41,.02,ground)
  box(m.edge,-2.47,1.55,-3.66,1.752,.066,.448,0,ground)
  for(let j=0;j<9;j++)bottle(ground,-3.186+j*.176,1.589,-3.55,.137+r()*.166,j)
  for(let j=0;j<4;j++)bottle(ground,-6.417+j*.14,.966,2.52,.21+r()*.15,j)
  for(const j of [0,1,2]){
    const z=2.19+j*.637
    box(m.walnut,-7.344,2.231,z,.425,1.316,.621,0,ground)
    box(m.edge,-7.116,2.231,z,.042,1.21,.526,0,ground)
    ball(brass,-7.056,1.9,z+.134,.029,.029,.043,ground)
    const g=group(-7.2,1.031,z,ground)
    rod(steel,[0,.179,0],[0,.55,0],.014,.022,g)
    rod(m.iron,[-.074,0,0],[.076,0,0],.187,.192,g)
  }
  // Books, letters and loose pages in the locked study. No family photos.
  for(let i=0;i<6;i++){
    const g=group(-2.899,.844+i*.046,-18.48,attic);g.rotation.y=r()*.56-.28
    box(i%2?m.red:m.green,0,.022,0,.294,.043,.326,0,g)
    box(m.linen,-.004,.024,0,.263,.028,.33,0,g)
  }
  for(let j=0;j<14;j++){
    const x=-1.79-r()*.74,z=-17.031+r()*1.16
    const g=group(x,.026+.0005*j,z,attic)
    g.rotation.y=PI*r()
    box(m.linen,0,0,0,.184,.001,.254,0,g)
    for(let n=0;n<7;n++)box(m.walnut,0,.001,n*.028-.106,.096+r()*.051,.001,.003,0,g)
  }
  for(let i=0;i<7;i++){
    const x=-2.143+i*.04
    rod(m.ink,[x,.89,-18.49],[x+.054,.891,-18.66],.006,.007,attic)
  }
  for(let j=0;j<5;j++){
    const g=group(2.986,.713+j*.053,-16.732,attic)
    box(m.walnut,0,.019,0,.316,.051,.351,0,g)
    box(m.linen,-.007,.024,0,.311,.027,.352,0,g)
    g.rotation.y=.36*r()
  }
  // Living room between the dining table and the front hall.
  const cloth=lit(0x36504c,m.linen.map)
  const couch=(x:number,z:number,a:number,seats:number)=>{
    const g=group(x,0,z,ground);g.rotation.y=a
    floor(m.contact,0,.024,0,seats*1.42,1.96,g)
    box(m.walnut,0,.194,0,seats,.269,.852,.048,g)
    box(cloth,0,.659,-.373,seats,.858,.259,.072,g)
    for(const side of [-1,1]){
      box(cloth,seats*.486*side,.439,0,.169,.524,1.012,.067,g)
      for(const end of [-1,1])ball(brass,seats*.452*side,.099,end*.352,.081,.091,.08,g)
    }
    for(let i=0;i<seats;i++){
      const dx=i-(seats-1)/2
      box(cloth,dx*.917,.382,.041,.903,.209,.789,.092,g)
      box(cloth,dx*.917,.727,-.223,.893,.619,.177,.071,g).rotation.x=-.186
      for(let j=0;j<3;j++)ball(brass,dx*.917+(j-1)*.286,.751,-.124,.016,.016,.012,g)
    }
    box(m.red,seats*.294,.643,-.013,.461,.427,.172,.075,g).rotation.z=-.32
  }
  couch(6.76,6.6,-PI/2,3);couch(4.86,8.28,PI,1)
  floor(m.rug,5.39,.013,6.662,3.73,4.113,ground)
  box(m.edge,4.88,.541,6.39,1.01,.122,1.64,.044,ground)
  floor(m.contact,4.88,.017,6.39,2.14,2.8,ground)
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=4.88+s*.412,z=6.39+t*.724
    rod(m.walnut,[x,0,z],[x,.53,z],.039,.071,ground)
  }
  saucer(ground,5.109,.603,6.631);saucer(ground,4.92,.603,5.849)
  for(let j=0;j<3;j++)box(m.linen,4.614,.618+j*.012,6.238,.246,.01,.392,0,ground).rotation.y=r()
  vase(ground,4.647,.601,6.865,.648)
  box(m.walnut,-4.59,2.909,6.2,5.88,.141,.247,0,ground)
  for(const x of [-7.35,-1.68])box(m.edge,x,1.453,6.2,.182,2.91,.154,0,ground)
}
