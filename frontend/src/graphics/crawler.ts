import * as T from 'three'
import {canvasMap,distress} from './textures.ts'
import {createVisage} from './ghost.ts'
import {kit,lit,rand,batch,step,lerp,vec} from './craft.ts'

const {sin,cos,max,abs}=Math

export function corpse(){
  const rng=rand(401)
  const map=canvasMap(384,384,(c,w,h)=>{
    c.fillStyle='#c5bca7';c.fillRect(0,0,w,h)
    for(let i=0;i<215;i++){
      const x=rng()*w,y=rng()*h,r=3+40*rng()
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,i%3?'#2313257b':'#77211196')
      g.addColorStop(1,'#44131400')
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
    }
    for(let j=0;j<89;j++){
      c.strokeStyle=j%3?'#220c1246':'#920d0663'
      c.lineWidth=1+rng()*2.2
      let x=rng()*w,y=rng()*h
      c.beginPath();c.moveTo(x,y)
      for(let i=0;i<8;i++)c.lineTo(x+=rng()*16-9,y+=rng()*11)
      c.stroke()
    }
    distress(c,w,h,32000)
  })
  return lit(0xd8d0c4,map,{bumpMap:map,bumpScale:.001,specular:0x463133,shininess:19,emissive:0x160a09})
}

const axis=vec(0,1,0)
function limb(mesh:T.Object3D,a:T.Vector3,b:T.Vector3){
  mesh.position.lerpVectors(a,b,.5)
  const v=mesh.userData.v??=vec()
  v.subVectors(b,a)
  mesh.scale.y=v.length()+.026
  mesh.quaternion.setFromUnitVectors(axis,v.normalize())
}

// Five independent flexion chains. The same joints brace against the pane,
// curl around its broken edge, then close on the player's head.
function claw(parent:T.Object3D,skin:T.Material,side:number){
  const {group,rod,ball,pipe}=kit(parent)
  const grip=group(0,0,0),palm=group(0,0,0,grip)
  const nail=lit(0x231313,null,{specular:0xa35f62,shininess:31})
  const tendon=lit(0x826453)
  const sore=lit(0x560906,null,{specular:0x894234,shininess:16})
  const wrist=group(0,0,0,palm)
  ball(skin,0,.076,0,.078,.104,.042,wrist)
  ball(skin,-.039,.062,.018,.048,.063,.038,wrist)
  ball(skin,.051,.083,.006,.035,.076,.029,wrist)
  ball(skin,0,.014,0,.052,.061,.044,wrist)
  for(let i=0;i<4;i++){
    const x=i*.038-.052
    pipe(tendon,[[.43*x,0,-.035],[.67*x,.083,-.041],[x,.143,-.019]],.004,wrist)
    pipe(sore,[[.53*x,.03,.039],[.8*x,.078,.043],[x+.014,.105,.033]],.0016,wrist)
  }
  batch(wrist)
  const fingers:T.Group[][]=[]
  for(let i=0;i<5;i++){
    const thumb=i===0,k=i-2.48
    const r=thumb?.023:.0175-abs(k)*.0014
    const base=group(thumb?-.061:k*.039,thumb?.057:.143-.008*k*k,thumb?.022:0,palm)
    const chain=[]
    let bone=base
    for(let j=0;j<3;j++){
      const width=r*(1-.159*j),len=[.083,.065,.048][j]*[.72,.94,1.08,1,.74][i]
      const part=group(0,0,0,bone)
      ball(j===2?sore:skin,0,.002,0,width*1.21,width*1.38,width*1.14,part)
      rod(skin,[0,0,0],[0,len,0],width,width*.81,part)
      if(j===2){
        ball(sore,0,len*.79,0,width*.91,width*1.26,width*.88,part)
        rod(nail,[0,len*.41,-width*.83],[.002,len+.024,-.003],width*.88,width*.65,part)
        rod(nail,[.002,len+.023,-.003],[.006,len+.067,.024],width*.65,.0004,part)
      }
      batch(part)
      chain.push(bone)
      bone=group(0,len,0,bone)
    }
    fingers.push(chain)
  }
  palm.scale.x=side
  return {grip,flex(t:number,curl:number){
    for(let i=0;i<5;i++){
      const [a,b,c]=fingers[i],k=i-2.5,wave=.08*sin(13*t+2*i)
      a.rotation.set(i?.06+curl*.64+wave:.19+curl*.41,i?-.17*k:-.65,i?-k*(.28-curl*.16):1.024-.23*curl,'ZXY')
      b.rotation.x=.067+1.14*curl+wave;c.rotation.x=.029+.53*curl
    }
  }}
}
export function buildCrawler(scene:T.Scene,contact?:{x:number;y:number;z:number}){
  const root=new T.Group()
  scene.add(root)
  const {group,rod,ball,pipe}=kit(root)
  const skin=corpse(),rags=lit(0x252328,skin.map)
  const torso=group(0,0,-.46),chest=group(0,0,0,torso)
  ball(rags,0,-.034,0,.224,.294,.13,chest)
  ball(skin,0,.059,.087,.195,.158,.071,chest)
  rod(skin,[0,.128,.039],[0,.293,.16],.097,.078,chest)
  ball(rags,0,-.321,-.012,.132,.268,.102,chest)
  for(let s of [-1,1]){
    ball(rags,.207*s,.113,-.008,.093,.084,.079,chest)
    for(let j=0;j<6;j++){
      const y=.159-j*.046
      pipe(skin,[[s*.174,y+.016,.026],[s*.138,y+.029,.111],[s*.042,y-.013,.152]],.012,chest)
    }
    rod(rags,[.063*s,-.394,0],[s*.352,-.27,-.127],.109,.074,chest)
    rod(rags,[s*.352,-.27,-.127],[s*.322,-.787,-.157],.074,.046,chest)
    ball(skin,s*.315,-.796,-.078,.043,.045,.124,chest)
  }
  batch(chest)
  const head=group(0,.161,-.18)
  const face=createVisage(head)
  head.scale.setScalar(1.15)
  const joints=[-1,1].map(side=>{
    const {grip,flex}=claw(root,skin,side)
    const upper=rod(rags,[0,0,0],[0,1,0],.078,.05)
    const lower=rod(skin,[0,0,0],[0,1,0],.062,.044)
    const knob=ball(skin,0,0,0,.068,.073,.068)
    const a=vec(),b=vec(),puncture=vec(),tip=vec()
    return (t:number,reach:number,force:number[],crawl:number,curl:number)=>{
      const right=side===1,r=right?reach:0
      const swing=side*sin(7*t)
      const slide=side*cos(7*t)
      const punch=force[+right]
      const back=.172*(1-punch)
      const x=side*(.386+.041*sin(t*3))
      a.set(side*.194,torso.position.y+.125,-.444)
      b.set(side*(.54+.06*swing),.174+.15*cos(t*2+side),-.257-back)
      grip.position.set(x+.146*slide*crawl,.013+.083*sin(t*4+side)+.213*swing*crawl,-.056-back)
      // On contact the outstretched hand lies flat just outside the glass.
      if(r){
        // Keep the elbow anchored to the hole even as the torso twists away.
        if(contact)root.worldToLocal(puncture.set(contact.x,contact.y,contact.z))
        else puncture.set(.19,-.04,.33)
        b.lerp(puncture,step(r,0,.46))
        tip.set(.052+.059*sin(t*4.79),-.113+.036*sin(t*8.1),1.05+.036*sin(t*15))
        grip.position.lerp(puncture,step(r,0,.18)).lerp(tip,step(r,.14,1))
      }
      knob.position.copy(b)
      limb(upper,a,b);limb(lower,b,grip.position)
      grip.rotation.set(.05+r*.32-.53*crawl,-side*(.026+.11*crawl+r*.54),-side*(.32+.24*slide*crawl)+r*.58,'ZXY')
      grip.scale.setScalar(1+.18*r)
      flex(t,lerp((1-punch)*.31,right?curl:.3,r))
    }
  })
  return {root,pose(t:number,crawl:number,punch:number[],reach:number,curl:number,mouth:number){
    const impact=max(...punch)
    torso.position.y=-.238+.054*cos(t*6.7)
    torso.rotation.z=crawl*.35*sin(t*7)
    head.position.set(-.072+.041*sin(t*3),.079+.04*cos(t*6.12),-.307+.075*impact-.062*crawl)
    head.rotation.set(.134*cos(t*7),.19*sin(t*3),-.19+sin(6*t)*.109+mouth*.055*cos(43*t))
    face(mouth,.77*sin(t*5.2))
    for(const update of joints)update(t,reach,punch,crawl,curl)
  }}
}
