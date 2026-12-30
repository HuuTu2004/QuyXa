import * as T from 'three'
import {batch,flat,lit,kit,rand} from '../graphics/craft.ts'
import type {tableware} from './tableware.ts'
import type {heirlooms} from './heirlooms.ts'
import {rise,rooms as centers,lastDoor,studyX,studyScale} from './layout.ts'
import {type Palette} from './materials.ts'
import {dressRooms} from './dressing.ts'

const pi=Math.PI
export type Props=ReturnType<typeof tableware> & ReturnType<typeof heirlooms>
export function objects(scene:T.Scene,m:Palette,props:Props,simple:boolean){
  const {put,box,group,rod,mesh,panel,floor,ball,pipe}=kit(scene,simple)
  const ground=group(0,0,0),rooms=group(0,rise,0),attic=group(0,2*rise,0)
  const office=group(studyX,2*rise,-10),study=group(0,0,0,office)
  office.rotation.y=pi
  office.scale.x=studyScale
  const rng=rand(77)
  const nickel=lit(0xc8ccca,null,{shininess:55,specular:0xf5f5ff})
  const bone=lit(0xbeb194),blue=lit(0x385359),tobacco=lit(0x895330)
  function shadow(p:T.Group,x:number,z:number,w:number,d:number){
    floor(m.contact,x,.022,z,1.6*w,1.6*d,p)
  }
  function table(p:T.Group,x:number,z:number,w:number,d:number,h=.85){
    shadow(p,x,z,w,d)
    box(m.edge,x,h-.07,z,w,.14,d,.029,p)
    box(m.walnut,x,h-.2,z,w-.06,.16,d-.06,0,p)
    for(const s of [-1,1])for(const a of [-1,1]){
      const xx=x+(w/2-.09)*s,zz=z+(d/2-.09)*a
      rod(m.walnut,[xx,0,zz],[xx,h-.18,zz],.045,.083,p)
      ball(m.gilt,xx,.134,zz,.064,.042,.064,p)
    }
  }
  function bed(p:T.Group,x:number,z:number,angle:number){
    const g=group(x,0,z,p);g.rotation.y=angle
    shadow(g,0,0,1.39,2.19)
    // The open frame leaves a real crawl space beneath the hanging quilt.
    for(const side of [-1,1]){
      box(m.edge,side*.64,.38,0,.104,.092,2.19,.013,g)
      box(m.edge,0,.378,side*1.02,1.31,.09,.092,.013,g)
      for(const end of [-1,1]){
        const xx=side*.613,zz=end*.977
        rod(m.walnut,[xx,.023,zz],[xx,.372,zz],.048,.089,g)
        rod(m.gilt,[xx,.015,zz],[xx,.061,zz],.058,.057,g)
        ball(m.edge,xx,.246,zz,.081,.049,.081,g)
      }
    }
    for(let i=-5;i<=5;i++)box(m.walnut,0,.397,.176*i,1.273,.053,.146,.007,g)
    box(m.walnut,0,.68,-1.076,1.45,.87,.12,.06,g)
    box(m.edge,0,1.12,-1.076,1.57,.091,.19,.04,g)
    for(const s of [-1,1])ball(m.gilt,s*.698,1.17,-1.08,.086,.146,.086,g)
    box(m.white,0,.547,0,1.34,.25,2.07,.08,g)
    box(m.linen,0,.726,-.724,.77,.185,.502,.092,g)
    box(blue,0,.693,.329,1.387,.162,1.47,.064,g)
    for(const s of [-1,1]){
      box(blue,s*.675,.512,.32,.061,.49,1.431,.03,g)
      for(let i=0;i<12;i++)ball(blue,s*.663,.511,-.32+.12*i,.059,.294,.065,g)
    }
    box(m.linen,0,.795,-.285,1.39,.066,.219,.031,g)
  }
  function bookcase(p:T.Group,x:number,z:number,angle:number,n:number){
    const g=group(x,0,z,p);g.rotation.y=angle
    for(let i=0;i<n;i++){
      const a=(i-(n-1)/2)*1.21
      box(m.walnut,a,1.37,0,1.2,2.74,.29,0,g)
      for(const s of [-1,1])box(m.edge,a+.56*s,1.37,.169,.078,2.74,.34,0,g)
      for(let j=0;j<6;j++){
        const h=.25+j*.436
        box(m.edge,a,h,.18,1.15,.063,.36,0,g)
        for(let k=0;k<10;k++){
          if(rng()<.14)continue
          const y=.21+.178*rng()
          box([m.red,blue,m.green,tobacco,m.linen][Math.floor(rng()*5)],a-.446+k*.098,h+y/2+.03,.234,.084,y,.192,0,g)
          box(m.gilt,a-.446+k*.098,h+.112,.334,.081,.015,.013,0,g)
        }
      }
    }
  }
  function jug(p:T.Group,x:number,y:number,z:number,h:number){
    rod(blue,[x,y,z],[x,y+h*.77,z],.091,.082,p)
    rod(m.gilt,[x,y+h*.77,z],[x,y+h,z],.082,.04,p)
    rod(m.ink,[x,y+h,z],[x,y+h+.04,z],.042,.044,p)
  }
  // Two cold cabinets. One tray is labelled, the other has hair under the frost.
  const cold=flat(0xcde7de)
  for(const z of [-.77,.69]){
    shadow(ground,-7,z,.98,1.36)
    box(m.plaster,-7.17,1.12,z,.72,2.24,1.32,.061,ground)
    box(blue,-6.795,1.26,z,.05,1.72,1.16,0,ground)
    box(cold,-6.75,1.861,z,.1,.037,1.03,0,ground)
    for(const h of [.47,.89,1.33,1.79])box(nickel,-6.643,h,z,.39,.038,1.152,0,ground)
    for(let j=0;j<6;j++){
      const y=.596+(j%3)*.437,zz=z+(j<3?.244:-.244)
      put((z>0?props.tray:props.bag).clone(),-6.528,y,zz,ground).rotation.y=pi/2
    }
    box(m.iron,-6.686,.222,z,.34,.4,1.266,0,ground)
    box(nickel,-6.41,1.17,z+.607,.058,1.68,.062,0,ground)
  }
  for(let j=0;j<3;j++){
    const x=-6.562,z=.384+.304*j
    ball(m.green,x,1.936,z,.146,.137,.135,ground)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      ball(i%2?m.green:blue,x+.109*Math.sin(a),1.924,z+.093*Math.cos(a),.055,.102,.048,ground).rotation.x=.3*Math.cos(a)
    }
  }
  const freezer=group(-6.33,0,-1.423)
  box(m.plaster,0,1.117,.655,.136,2.2,1.31,.033,freezer)
  box(nickel,.101,1.095,1.197,.116,.861,.052,0,freezer)
  box(blue,.072,1.715,.667,.012,.248,.446,0,freezer)
  for(let j=0;j<3;j++)ball(j===1?m.red:cold,.082,1.696,.589+j*.071,.009,.015,.016,freezer)
  for(const z of [.04,1.28])box(m.iron,-.071,1.09,z,.026,2.08,.045,0,freezer)
  for(const h of [.34,.83,1.38]){
    box(m.white,-.141,h,.64,.18,.053,1.127,0,freezer)
    box(nickel,-.231,h+.109,.64,.027,.043,1.126,0,freezer)
  }
  for(let i=0;i<3;i++)box(m.iron,.081,.31+i*.058,.644,.025,.024,1.04,0,freezer)
  batch(freezer)
  table(ground,-4.9,2.87,3.23,1.07,.91)
  box(m.plaster,-4.9,.925,2.87,3.28,.043,1.09,0,ground)
  box(m.walnut,-4.43,.97,2.94,.81,.048,.48,.019,ground)
  const tools=put(props.pair,-4.48,.999,2.917)
  const food=put(props.beef,-5.97,.952,2.89)
  const rice=put(props.plain,-3.792,.952,2.891)
  rod(m.iron,[-5.3,.956,2.79],[-5.3,1.223,2.79],.211,.232,ground)
  box(m.ink,-5.3,1.129,2.79,.684,.061,.089,0,ground)
  const lid=group(-5.3,1.22,2.79)
  ball(nickel,0,0,0,.235,.069,.234,lid)
  ball(m.ink,0,.089,0,.055,.049,.055,lid)
  ball(m.linen,-5.3,1.226,2.79,.223,.012,.219,ground)
  const washing=put(props.plain.clone(),-4.11,.96,3.158)
  for(const y of [1.016,1.186,1.222]){
    mesh(new T.TorusGeometry(.235,.009,6,32),nickel,-5.3,y,2.79,ground).rotation.x=pi/2
  }
  for(const s of [-1,1]){
    pipe(m.iron,[[-5.3+s*.21,1.146,2.71],[-5.3+s*.334,1.15,2.71],[-5.3+s*.334,1.15,2.87],[-5.3+s*.21,1.146,2.87]],.016,ground)
  }
  for(let i=0;i<7;i++){
    box(m.walnut,-5.91+i*.66,.47,-3.5,.64,.94,.71,0,ground)
    box(m.edge,-5.91+i*.66,.49,-3.129,.58,.76,.037,0,ground)
    ball(m.gilt,-5.76+i*.66,.745,-3.081,.044,.044,.044,ground)
  }
  box(m.white,-3.89,.959,-3.44,4.75,.08,.96,0,ground)
  table(ground,4.5,2.81,3.07,1.17)
  floor(m.rug,4.5,.014,2.81,4.64,3.63,ground)
  for(const s of [-1,1])for(let i=-1;i<=1;i++){
    const x=4.5+.93*i,z=2.81+s*.965
    table(ground,x,z,.5,.5,.47)
    box(m.walnut,x,.77,z+.185*s,.5,.69,.069,0,ground)
    rod(m.white,[x,.856,2.81+s*.381],[x,.886,2.81+s*.381],.143,.19,ground)
  }
  jug(ground,4.83,.86,2.89,.37)
  bookcase(ground,7.153,-.259,-pi/2,3)
  table(ground,2.96,9.4,2.07,.68,.814)
  for(let j=0;j<3;j++){
    const h=.104+.226*j
    box(m.walnut,2.96,h,9.4,1.89,.054,.61,0,ground)
    for(let i=0;i<3-j;i++)for(const s of [-1,1]){
      const x=2.44+i*.52+s*.087
      ball([m.ink,m.red,m.green][i],x,h+.096,9.35,.074,.061,.181,ground)
      box(m.ink,x,h+.119,9.49,.069,.174,.053,0,ground)
    }
  }
  bed(rooms,-5.64,-6.06,0)
  const suites=centers.map((z,i)=>{
    const room=group(0,rise,z)
    bed(room,5.5,1.13,pi/2)
    table(room,5.2,-1.44,1.22,.595)
    jug(room,5.53,.854,-1.44,.27)
    if(i%2)rod(m.white,[4.925,.861,-1.43],[4.925,.959,-1.43],.057,.079,room)
    // En-suite behind the interior partition. The entrance is on the bed side.
    box(m.plaster,2.709,1.64,-.636,2.066,3.28,.113,0,room)
    box(m.walnut,2.709,.081,-.636,2.091,.156,.17,0,room)
    for(const zz of [-.696,-1.92])box(m.walnut,3.741,1.193,zz,.14,2.386,.1,0,room)
    box(m.plaster,3.736,2.814,-1.29,.124,.937,1.203,0,room)
    floor(m.tile,2.72,.021,-1.286,1.984,1.229,room)
    box(m.white,2.004,.57,-1.615,.216,.703,.374,.027,room)
    rod(m.white,[2.316,.026,-1.6],[2.316,.307,-1.6],.094,.147,room)
    ball(m.white,2.328,.354,-1.601,.26,.123,.174,room)
    ball(blue,2.34,.464,-1.601,.185,.033,.12,room)
    box(nickel,2.239,1.533,-.731,.733,.884,.067,.02,room)
    box(blue,2.242,1.537,-.789,.637,.796,.038,0,room)
    box(m.walnut,2.247,.436,-.946,.451,.781,.386,.015,room)
    ball(m.white,2.247,.852,-.968,.289,.133,.186,room)
    ball(blue,2.252,.975,-.973,.216,.031,.133,room)
    pipe(nickel,[[2.141,.93,-.813],[2.143,1.111,-.837],[2.14,1.069,-.975]],.014,room,8)
    rod(nickel,[3.374,2.235,-1.801],[3.374,2.235,-1.527],.023,.023,room)
    rod(nickel,[3.374,2.233,-1.534],[3.374,2.182,-1.534],.032,.094,room)
    box(m.linen,3.432,1.333,-1.821,.32,.523,.059,.016,room)
    return batch(room)
  })
  table(rooms,-4.09,-6.89,.934,.77)
  jug(rooms,-4.37,.86,-7.09,.37)
  const cutlery=put(props.pair.clone(),-3.951,rise+.857,-6.776)
  const cloth=group(-3.39,rise+.81,-2.84)
  table(rooms,-3.39,-2.84,1.39,.68,.81)
  for(let i=0;i<3;i++)box(m.white,0,.04+i*.079,0,.47,.079,.31,.035,cloth)
  jug(rooms,-3.89,.837,-2.84,.27)
  const insideLatch=group(7.12,rise+1.35,-4)
  box(m.gilt,0,0,0,.051,.16,.276,0,insideLatch)
  box(m.ink,-.049,0,0,.074,.056,.311,0,insideLatch)
  const victim=group(5.41,rise+.763,lastDoor+1.04)
  floor(m.stain,0,.049,0,3.51,2.18,victim)
  ball(m.ink,.61,.174,0,.157,.162,.152,victim)
  box(m.linen,-.071,.186,0,1.372,.331,.512,.148,victim)
  for(let j=0;j<9;j++)ball(m.linen,-.657+.146*j,.17,.013,.116,.198,.34,victim)
  const earring=mesh(new T.TorusGeometry(.066,.012,6,20),m.gilt,.531,.045,.353,victim)
  earring.rotation.x=pi/2
  const ribbon=box(m.red,.531,.039,.353,.32,.027,.114,0,victim)
  // Corpses and a single intact skeleton in the study.
  function remains(p:T.Group,x:number,z:number,angle:number){
    const g=group(x,.028,z,p)
    g.rotation.y=angle
    shadow(g,0,0,.79,1.9)
    ball(bone,0,.169,-.703,.126,.14,.152,g)
    box(bone,0,.171,-.59,.153,.131,.134,.032,g)
    rod(bone,[0,.101,-.611],[0,.105,.098],.039,.036,g)
    for(const s of [-1,1]){
      ball(m.ink,.053*s,.288,-.68,.04,.023,.043,g)
      for(let i=0;i<7;i++){
        const z=-.482+i*.059
        pipe(bone,[[0,.079,z],[s*.14,.131,z],[s*.121,.218,z],[s*.021,.239,z]],.013,g,8)
      }
      ball(bone,s*.081,.124,.029,.089,.056,.09,g)
      rod(bone,[s*.174,.11,-.509],[s*.296,.06,-.233],.036,.026,g)
      rod(bone,[s*.296,.057,-.233],[s*.112,.139,-.016],.023,.018,g)
      rod(bone,[s*.105,.104,.089],[s*.132,.142,.485],.031,.043,g)
      rod(bone,[s*.132,.142,.485],[s*.209,.063,.882],.031,.023,g)
    }
  }
  for(const s of [-1,1])for(const z of [-4,-8]){
    for(let i=0;i<4;i++){
      const x=(s>0?studyX:0)+s*(2.87+i*1.09),zz=z+rng()-.5
      floor(m.stain,x,.021,zz,3,3.5,attic)
      remains(attic,x,zz,rng()*.9-.45)
    }
  }
  remains(study,-2.68,-15.29,.34)
  const bear=group(-2.11,.11,-15.37,study)
  ball(tobacco,0,.091,0,.134,.163,.1,bear)
  ball(tobacco,0,.308,0,.15,.142,.136,bear)
  for(const s of [-1,1]){
    ball(tobacco,s*.133,.418,0,.064,.067,.041,bear)
    ball(m.ink,s*.053,.322,.129,.017,.017,.01,bear)
    ball(tobacco,s*.117,.01,.099,.074,.078,.092,bear)
    ball(tobacco,s*.154,.162,.004,.067,.102,.071,bear)
  }
  ball(m.linen,0,.259,.115,.061,.05,.063,bear)
  ball(m.ink,0,.273,.173,.025,.019,.019,bear)
  for(const s of [-1,1]){
    ball(m.linen,.138*s,.415,.034,.034,.044,.019,bear)
    ball(m.linen,.114*s,.017,.176,.046,.047,.018,bear)
    ball(m.white,.054*s,.328,.137,.004,.004,.005,bear)
    pipe(m.ink,[[0,.259,.176],[0,.227,.169],[s*.019,.221,.161],[s*.037,.238,.15]],.002,bear,8)
    ball(m.red,.026*s,.187,.128,.039,.032,.018,bear).rotation.z=-s*.36
  }
  for(let j=0;j<10;j++)box(m.walnut,0,.021+j*.014,.098,.011,.003,.003,0,bear).rotation.z=.41
  ball(m.gilt,0,.188,.144,.013,.013,.01,bear)
  table(study,-2.551,-18.369,1.794,1.16,.83)
  bookcase(study,-3.456,-13.81,pi/2,1)
  bookcase(study,3.48,-17.93,-pi/2,2)
  bookcase(study,-3.48,-17.91,pi/2,2)
  put(props.diary,-2.423,.844,-18.18,study)
  const jade=group(0,1.599,-19.348,office)
  jade.scale.x=1/studyScale
  for(const s of [-1,1])rod(m.red,[s*.002,.169,0],[s*.014,1.283,0],.004,.004,jade)
  put(props.jewel,0,0,0,jade)
  panel(m.haze,0,0,0,.67,.75,jade)
  table(study,2.531,-16.55,1.51,.88,.697)
  const supplies=group(2.51,.705,-16.6,office)
  put(props.plain.clone(),-.283,0,0,supplies)
  jug(supplies,-.364,0,-.42,.44)
  for(let j=0;j<3;j++)box(m.linen,.16,.048+j*.099,.2,.289,.095,.194,.03,supplies)
  box(m.linen,2.61,.118,-14.05,1.9,.226,1.039,.081,study)
  box(blue,2.53,.235,-14.05,1.41,.149,.81,.062,study)
  const cord=group(.76,1.96,-19.36,office)
  pipe(m.linen,[[0,.51,.026],[0,.16,0],[-.087,-.31,0],[-.095,-.85,.15]],.039,cord)
  box(m.red,-.08,-.93,.179,.32,.24,.039,0,cord)
  dressRooms(ground,rooms,study,m,simple)
  for(const g of [ground,rooms,attic,study,cloth,supplies])batch(g)
  return {ground,rooms,attic,study:office,suites,lid,washing,freezer,tools,cutlery,insideLatch,victim,earring,ribbon,jade,cord,supplies,food,rice,cloth}
}
