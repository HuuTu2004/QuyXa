import {puppet} from './rig.ts'
import {clamp,lerp,step} from './craft.ts'

const {sin,cos,abs,max,exp,PI}=Math
// Cut lines on the cloth sheet. Centre, front half-width at waist, hem,
// sleeve centre at shoulder, elbow, cuff, and sleeve sampling radius.
const patterns=[
  [183,62,277,92,110,127,16],
  [545,81,348,111,130,136,19],
  [906,78,341,106,122,130,17],
  [1266,62,352,90,108,123,14],
  [183,83,340,110,130,137,16],
  [544,67,342,97,115,124,15],
  [906,74,340,99,115,128,16],
  [1268,63,340,92,110,125,14],
  [183,83,340,108,128,133,18],
  [544,65,339,93,111,123,14],
  [907,86,351,110,126,135,17],
  [1266,85,343,108,128,133,16]
]

// Measurements in metres from the hip pivot. Vary shoulder breadth, waist,
// seat and jacket length independently, with different cuts for seated figures.
const measurements=[
  [.162,.137,.173,.047], [.189,.171,.184,.078], [.169,.147,.164,.113],
  [.166,.128,.168,.224], [.184,.164,.176,.049], [.164,.134,.169,.118],
  [.174,.143,.161,.102], [.164,.146,.179,.094], [.169,.164,.17,.069],
  [.163,.131,.168,.084], [.185,.151,.172,.128], [.18,.164,.177,.069]
]
export type Rig=ReturnType<typeof puppet>

export function dress(rig:Rig,id:number,skin:number,seated=false,tint=0xffffff){
  const {bone,root,patch,loft,oval,box}=rig
  const [cx,radius,bottom,upper,mid,cuff,sample]=patterns[id]
  const [shoulderSpan,waist,seat,drop]=measurements[id]
  const top=Math.floor(id/4)*362
  const explorer=id===11
  const narrow=shoulderSpan<=.166
  const hip=bone(root,0,.922,0),chest=bone(hip),neck=bone(chest,0,.68,-.018)
  const pants=id===2?0x403832:id===4?0x43423b:explorer?0x383f41:id===10?0x23252b:0x2a2829
  const pair=explorer?3:id===2||id===4?2:id===8||id===10||id===6?0:1
  const boot=id===2||id===4?0x38261e:0x1b1819
  const thighs=[-1,1].map(s=>bone(hip,s*seat*.453,0,0))
  const hem=seated?-.035:-drop
  const length=.569-hem
  const armSize=id===1||explorer?1.09:narrow?.91:1
  const depth=narrow?.101:id===1||explorer?.125:.112
  const scarf=id===0||id===5
  const jacket=shoulderSpan+.012
  oval(hip,pants,0,.002,0,seat*.985,.12,depth*.96)
  loft(chest,skin,[[.518,.056],[.608,.052,.054,-.006,.58],[.683,.05,.058,-.014,.72]],16)

  // The collar, chest, waist, pleats and hem are a single continuous surface.
  // In profile the jacket rests over the shoulder blades and follows the back.
  const coat=[
    [hem-.003,seat*.92,depth*.95,.004,.52],[hem,seat+.009,depth+.004,0,.7],
    [hem+.012,seat+.011,depth+.005,0,.95],[.025,seat+.003,depth,.002,1],
    [.071,lerp(seat,waist,.42),depth*.94,.006,.96],
    [.114,waist+.009,depth*.92,.009,1],[.136,waist+.005,depth*.94,.009,.87],
    [.152,waist+.003,depth*.95,.009,1],[.17,waist,depth*.92,.009,.96],
    [.203,waist+.003,depth*.95,.01,1],[.241,waist+.011,depth,.01,1],
    [.302,jacket-.011,depth+.009,.003,1],[.352,jacket-.007,depth+.022,-.002,1],
    [.405,jacket-.004,depth+.018,.002,1],[.443,jacket,depth+.009,.006,1],
    [.483,jacket+.002,depth-.005,.009,1],[.501,jacket-.008,depth-.015,.008,1],
    [.522,jacket-.024,depth-.021,.008,1],[.544,.119,.081,.004,1],
    [.555,.087,.077,0,1],[.568,.072,.069,-.001,.95],[.57,.058,.058,-.003,.66],
    [.562,.044,.05,-.004,.4]
  ]
  patch(chest,tint,36,coat.length-1,(a,_t,j)=>{
    const [h,w,d,z,dye]=coat[j],s=sin(a),c=-cos(a)
    const front=step(c,0,.28),u=abs(s)
    const fold=sin(14*a+5*h+id)+.38*cos(23*a-17*h)
    const tension=step(h,.025,.128)*(1-step(h,.21,.39))
    const lapel=exp(-(((u-.27-(h-.31)*1.25)/.068)**2))*step(h,.25,.38)
    const skirt=1-step(h,hem,hem+.065)
    const y=h+.007*fold*tension+.003*cos(a*5)*skirt
    const low=1-step(h,0,.099)
    const side=w+.0023*fold+(.014*low)+(id===3?.029*skirt:0)
    const bulge=(scarf?.021:.008)*lapel+.003*fold
    const frontLift=seated?step(c,-.25,.72)*(1-step(h,hem,.092)):0
    const x=s*side
    const zz=z-c*(d+.004*sin(3*a+12*h)+.021*frontLift+.034*low)-bulge*front
    const v=clamp((.569-h)/length,0,1)
    const ty=lerp(id===10?40:31,bottom,v)
    const span=clamp(w/waist,.34,1.09)*lerp(.74,1,step(ty,28,88))
    const tx=lerp(cx-(mid+s*sample*.82),cx-s*radius*span,front)
    const back=top+lerp(160,251,v)
    const carry=seated?0:(1-step(h,-.11,.048))*step(u,.04,.45)
    return [x,y+frontLift*.048,zz,dye*(.975+.046*fold)*lerp(.82,1,front),
      tx/1448,1-lerp(back,top+ty,front)/1086,carry,thighs[s<0?0:1].number]
  })

  // Raised cloth around the nape hides the neck seam when the head turns.
  const ring=scarf?.113:.075,high=scarf||id===1||explorer?.592:.578
  const collar=[[.524,ring+.019],[.54,ring+.012],[high-.009,ring-.004],[high,ring-.009],[high-.002,.05],[.554,.048]]
  patch(chest,tint,28,collar.length-1,(a,t,j)=>{
    const [y,r]=collar[j],s=sin(a),c=cos(a)
    const formal=id===2||id===6||id===8||id===10
    const v=scarf?lerp(72,38,t):formal?lerp(49,27,t):lerp(49,31,t)
    const ink=scarf?cx+24*s:cx+(formal?24+4*s:42+8*s)
    const reach=formal?lerp(.65,.98,step(y,.552,.58)):.93
    return [r*s,y-.014*max(0,-c),c*r*reach-.002,(j===5?.58:1),ink/1448,1-(top+v)/1086]
  })

  const legs=[],arms=[]
  for(const s of [-1,1]){
    const thigh=thighs[s<0?0:1],shin=bone(thigh,0,-.422,0),foot=bone(shin,0,-.412,0)
    legs.push({s,thigh,shin,foot})
    // Trouser legs taper through the calf. Both bones influence the knee.
    const leg=[
      [-.791,.057,.061],[-.783,.061,.066],[-.767,.059,.06],[-.746,.055,.056],
      [-.721,.061,.064],[-.689,.056,.059],[-.584,.066,.073],[-.551,.067,.074],
      [-.49,.063,.067],[-.463,.068,.068],[-.439,.073,.08],[-.421,.075,.082],
      [-.402,.072,.079],[-.38,.069,.073],[-.352,.071,.074],[-.305,.073,.081],
      [-.225,.074,.088],[-.121,.076,.096],[-.05,.079,.096],[.022,.072,.079],[.046,.052,.056]
    ]
    const centre=[159,473,782,1094][pair],span=[77,81,79,79][pair]
    patch(thigh,id===2?0xb0a497:0xffffff,14,leg.length-1,(a,_t,j)=>{
      const [y,w,d]=leg[j]
      const fold=(j<6||j>=8&&j<15)?.004*sin(4*a+17*j):.0014*sin(5*a)
      const blend=1-step(y,-.466,-.379)
      const z=cos(a)*(d+fold)+.011*exp(-(((y+.58)/.09)**2))
      const knee=seated?.024*sin(PI*blend):0
      const ty=lerp(73,742,clamp((.04-y)/.83,0,1))
      const tx=centre-s*span-sin(a)*lerp(54,38,step(ty,170,496))
      return [sin(a)*(w+fold)*(narrow?.936:1),y+fold*1.45-knee,z-knee,1+fold*39,tx/1254,1-ty/1254,blend]
    },0,0,0,0,0,0,shin,true)
    loft(foot,boot,[[-.072,.058,.128,-.055],[-.042,.061,.13,-.057],[-.02,.062,.121,-.052],
      [.007,.061,.094,-.024],[.04,.053,.067,.004],[.074,.052,.064,.004],[.097,.055,.063,.002]],14)
    loft(foot,0x100e0f,[[-.088,0,0],[-.087,.064,.138,-.055],[-.067,.064,.139,-.055],[-.062,.061,.133,-.055]],14)
    for(let j=0;j<4;j++)box(foot,0x574c43,0,-.022+j*.012,-.166+j*.024,.062,.006,.009,.36,0,s*.07)
    const shoulder=bone(chest,s*shoulderSpan,.452,.007)
    const elbow=bone(shoulder,0,-.295,.006),hand=bone(elbow,0,-.256,0)
    arms.push({s,shoulder,elbow,hand})

    // Both arm segments deform the sleeve at the elbow.
    const sleeve=[
      [-.552,.041,.046],[-.546,.046,.05],[-.536,.047,.051],[-.51,.046,.05],
      [-.485,.049,.053],[-.463,.048,.055],[-.421,.053,.057],[-.372,.061,.065],
      [-.344,.06,.063],[-.326,.066,.068],[-.307,.062,.065],[-.29,.067,.072],
      [-.268,.062,.068],[-.251,.064,.065],[-.217,.061,.068],[-.167,.066,.073],
      [-.111,.068,.079],[-.058,.069,.082],[-.014,.068,.081],[.011,.065,.078],
      [.033,.06,.066],[.055,.048,.055],[.068,.033,.04],[.073,.004,.008]
    ]
    patch(shoulder,tint,16,sleeve.length-1,(a,_t,j)=>{
      const [y,w,d]=sleeve[j],blend=1-step(y,-.352,-.238)
      const fold=(1-step(abs(y+.302),.029,.098))*.004*sin(3*a+j*1.3+s)
      const ease=step(y,-.125,.067),seam=sin(a)
      const sz=armSize*(1+.052*sin(a*3+j*.6))
      const v=clamp((.062-y)/.612,0,1)
      const off=v<.5?lerp(upper-5,mid,v*2):lerp(mid,cuff,2*v-1)
      const tx=cx-s*off-sample*seam
      const ty=top+lerp(88,342,v)
      const bend=seated?.018*sin(PI*blend):0
      return [(w*sz+fold)*seam-s*.018*ease,y+fold*1.3-bend,(d*sz+fold)*cos(a)-bend,
        (1+fold*41)*lerp(1,.77,step(cos(a),0,.74)),tx/1448,1-ty/1086,blend]
    },0,0,0,0,0,0,elbow)
    if(id===10||id===2||id===6)loft(elbow,0xddd5c3,[[-.269,.041,.043],[-.248,.042,.044]])
    if(id===10)for(let j=0;j<3;j++)oval(elbow,0x79654d,s*.045,-.235+j*.016,.01,.004,.005,.006)
    const flesh=explorer?0x473932:skin
    loft(hand,flesh,[[-.101,.012,.026],[-.084,.019,.04],[-.052,.023,.043],[-.021,.025,.032],[.012,.023,.031],[.027,.027,.034]],12)
    for(let f=0;f<4;f++){
      const z=-.029+.019*f,len=[.075,.081,.076,.059][f]
      const flex=explorer?.86:.24+.095*f
      oval(hand,flesh,-s*.004,-.104,z,.01,.027,.011,0,0,-s*.14,6)
      oval(hand,flesh,-s*(.007+flex*.021),-.11-len*.435,z+.001,.009,len*.37,.009,0,0,-s*flex,6)
    }
    oval(hand,flesh,-s*.018,-.051,-.032,.015,.042,.016,.37,0,-s*.3)
    oval(hand,flesh,-s*.031,-.084,-.045,.011,.023,.012,.22,0,-s*.25)
  }
  return {hip,chest,neck,legs,arms}
}
