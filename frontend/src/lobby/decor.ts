import {canvasMap} from '../graphics/textures.ts'
import {rand} from '../graphics/craft.ts'

const {PI,cos,sin}=Math
// Worn brocade. Each stair tread takes a slice of one continuous pattern.
export function runner(){
  const rnd=rand(84)
  return canvasMap(512,512,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,0)
    for(const [x,color] of [[0,'#390b10'],[.14,'#76171c'],[.5,'#aa2826'],[.86,'#721619'],[1,'#320910']] as const)gradient.addColorStop(x,color)
    c.fillStyle=gradient;c.fillRect(0,0,w,h)
    for(const x of [8,14,45,52,63,67]){
      c.fillStyle=x===52?'#24151a':'#c99558'
      const d=x===52?6:x===14?4:2
      for(const u of [x,w-x-d])c.fillRect(u,0,d,h)
    }
    for(const x of [31,481])for(let y=16;y<h;y+=32){
      c.save();c.translate(x,y);c.rotate(PI/4)
      c.strokeStyle='#d49953';c.lineWidth=3;c.strokeRect(-7,-7,14,14)
      c.restore()
    }
    for(const x of [151,361])for(const y of [0,256,512]){
      c.save();c.translate(x,y);c.strokeStyle='#e289534f';c.lineWidth=2
      for(let j=0;j<8;j++){
        c.rotate(PI/4);c.beginPath();c.ellipse(0,36,15,36,0,0,2*PI);c.stroke()
      }
      c.restore()
    }
    for(let i=0;i<33000;i++){
      c.fillStyle=rnd()<.52?'#170f1866':'#f1a78426'
      c.fillRect(rnd()*w,rnd()*h,1+rnd()*3,rnd()*7)
    }
  })
}

export function plaque(label:string){
  return canvasMap(512,156,(c,w,h)=>{
    c.fillStyle='#170d0b';c.fillRect(0,0,w,h)
    for(const gap of [5,14]){
      c.strokeStyle='#bd8b4e';c.lineWidth=gap===5?4:2
      c.strokeRect(gap,gap,w-2*gap,h-2*gap)
    }
    c.fillStyle='#ffdfa3';c.textAlign='center';c.textBaseline='middle'
    c.font='bold 61px Georgia, serif'
    c.fillText(label,w/2,h*.52,w*.84)
  })
}

// Each landing has a different pair of faded memorial portraits.
export function ancestor(seed:number){
  const rnd=rand(337*seed+71)
  return canvasMap(384,640,(c,w,h)=>{
    const ellipse=(x:number,y:number,a:number,b:number,color:string)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,2*PI);c.fill()
    }
    const shade=c.createRadialGradient(189,209,40,191,255,365)
    shade.addColorStop(0,'#998162');shade.addColorStop(1,'#130f0e')
    c.fillStyle=shade;c.fillRect(0,0,w,h)
    ellipse(192,221,149,174,'#dbb47859')
    ellipse(192,215,142,164,'#392d28')
    const elder=seed===0||seed===3,hat=seed===0||seed===2
    const face=elder?78:69,ink='#100f13',gold='#a38655'
    const stroke=(color:string,width:number,coords:number[])=>{
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(coords[0],coords[1])
      for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
      c.stroke()
    }
    ellipse(192,195,113,151,ink)
    if(!hat){
      ellipse(192,77,seed===3?66:42,52,ink)
      if(seed===3)for(let i=0;i<15;i++)ellipse(94+14*i,106+31*cos(i*.45),10,17,gold)
    }
    ellipse(192,593,200,258,['#182027','#451818','#38261f','#192821'][seed])
    for(let row=0;row<7;row++)for(let j=0;j<6;j++){
      const x=42+row%2*28+59*j,y=409+row*37
      if(row===0&&(j===0||j===5))continue
      for(let k=0;k<8;k++)ellipse(x+9*sin(PI*k/4),y+10*cos(PI*k/4),3,5,'#daa65730')
    }
    for(const s of [-1,1]){
      const collar=[192+s*69,339,192+s*34,409,192-s*26,472,192-s*46,507]
      stroke(ink,34,collar);stroke(gold,5,collar)
      ellipse(192+s*face,241,12,32,'#907660')
    }
    ellipse(192,258,face,112,'#816446')
    const wash=c.createRadialGradient(169,211,5,200,246,110)
    wash.addColorStop(0,'#decbab');wash.addColorStop(.55,'#ba9d84');wash.addColorStop(1,'#816753')
    c.fillStyle=wash;c.beginPath();c.ellipse(192,240,face,112,0,0,PI*2);c.fill()
    if(hat){
      c.fillStyle=ink;c.fillRect(90,92,204,95)
      for(const y of [149,176])stroke('#a5834a',4,[90,y,294,y])
      ellipse(192,161,22,26,gold);ellipse(192,161,16,21,elder?'#571719':'#284641')
      if(!elder)for(const s of [-1,1])stroke(ink,16,[192+s*94,125,192+s*154,103])
    }
    for(const s of [-1,1]){
      const x=192+s*33
      ellipse(x,233,26,14,'#563d32')
      ellipse(x,235,21,6,ink)
      ellipse(x-s*3,235,3,3,'#ffedc7')
      stroke(elder?'#584438':ink,elder?7:4,[192+s*12,216,192+s*38,209,192+s*58,214])
      stroke('#68423593',3,[192+13*s,251,192+s*39,255,192+s*57,248])
      stroke('#76493988',4,[192+10*s,234,192+s*14,272,192+s*5,275])
      if(!hat){
        for(let i=0;i<16;i++){
          c.fillStyle=elder?'#312b29':ink
          c.fillRect(192+s*(81+rnd()*21),143,3+rnd()*5,163+rnd()*209)
        }
        ellipse(192+s*74,300,6,20,gold);ellipse(192+s*74,319,8,9,'#c9b89f')
      }else if(elder){
        for(let i=0;i<50;i++){
          const r=rnd(),tone=r>.5?'#a5967b':'#73614e'
          stroke(tone,3,[192+s*8,289+i*.27,192+s*(34+19*r),308,192+s*(48+18*r),377+r*53])
          stroke(tone,3,[192+s*i*.88,338+9*r,192+s*i*.56,408+58*r,192+s*(i*.31-13*r),478+55*r])
        }
      }
    }
    ellipse(192,303,22,5,'#481f1a')
    stroke('#231513',2,[171,304,192,302,213,304])
    ellipse(192,493,19,20,gold);ellipse(192,493,13,14,'#591c1c')
    for(let k=0;k<7800;k++){
      c.fillStyle=k%3?'#00000033':'#ffe3b229';c.fillRect(w*rnd(),h*rnd(),1+rnd()*2,1+rnd()**6*31)
    }
    c.fillStyle='#351e16';c.fillRect(37,557,36,52)
    c.strokeStyle='#c17c50';c.lineWidth=3;c.strokeRect(43,564,24,39)
    for(let i=0;i<9;i++)c.fillRect(42+rnd()*16,566+rnd()*36,13,2)
  })
}
