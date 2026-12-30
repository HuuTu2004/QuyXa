import * as T from 'three'
import {batch,flat,kit,lit,rand} from '../graphics/craft.ts'
import {ancestor,plaque,runner} from './decor.ts'
import {hall} from './movement.ts'
import type {createBloodDoor} from './blooddoor.ts'

const {PI,cos,sin}=Math
export type Mansion=ReturnType<typeof createBloodDoor>

// Two flights in line keep the far red seam visible through the moon gates.
export function buildManor({scene,upper,materials:m}:Mansion,simple=false){
  const {brass,patina,black,panel,iron,moon,shadow}=m
  const {box,mesh,group,rod,panel:picture,floor,put,pipe}=kit(scene,simple)
  const rnd=rand(17)
  const carpet=lit(0xd8a79e,runner(),{specular:0x070304})
  const silk=lit(0x9b7774,m.silk.map)
  const portraits=[0,1,2,3].map(i=>flat(0xcbac96,ancestor(i)))
  const floorSigns=['TẦNG I','TẦNG II','TẦNG III'].map(t=>flat(0xffcf8f,plaque(t)))
  const halo=m.haloMat
  const sphere=(o:T.Object3D,mat:T.Material,x:number,y:number,z:number,r:number,h=r)=>
    mesh(new T.SphereGeometry(1,simple?7:9,simple?4:6).scale(r,h,r),mat,x,y,z,o)
  function ring(o:T.Object3D,mat:T.Material,x:number,y:number,z:number,r:number,d:number,angle=PI*2){
    return mesh(new T.TorusGeometry(r,d,simple?5:6,simple?28:44,angle),mat,x,y,z,o)
  }
  function lantern(o:T.Object3D,x:number,y:number,z:number,top:number){
    const l=group(x,y,z,o)
    rod(iron,[0,top-y,0],[0,.33,0],.012,.012,l)
    rod(m.wax,[0,-.32,0],[0,.32,0],.21,.21,l)
    rod(m.fire,[0,-.27,0],[0,.27,0],.211,.211,l)
    for(let k=-4;k<=4;k++)rod(patina,[0,k*.051,0],[0,k*.051+.004,0],.213,.213,l)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      box(patina,.205*cos(a),0,.205*sin(a),.026,.65,.026,0,l)
    }
    for(const s of [-1,1]){
      rod(black,[0,s*.3,0],[0,s*.39,0],.242,.162,l)
      rod(brass,[0,s*.255,0],[0,s*.28,0],.222,.222,l)
    }
    sphere(l,brass,0,-.427,0,.048)
    rod(panel,[0,-.46,0],[0,-.76,0],.016,.043,l)
    picture(halo,0,0,.23,2.4,2.5,l)
    picture(halo,0,0,-.23,2.4,2.5,l).rotation.y=PI
    floor(halo,0,.016-y,0,1.45,2.91,l)
    return l
  }
  function frame(o:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,t:number){
    for(const s of [-1,1]){
      box(mat,x+s*w/2,y,z,t,h+t,t,0,o)
      box(mat,x,y+s*h/2,z,w,t,t,0,o)
    }
  }
  function windowPane(o:T.Object3D,x:number,z:number,facing:number){
    const f=group(x,3.08,z,o)
    f.rotation.y=facing
    picture(moon,0,0,0,1.95,3.62,f)
    frame(f,black,0,0,.06,2,3.69,.124)
    frame(f,patina,0,0,.11,1.78,3.45,.025)
    for(const k of [-.59,0,.59])box(black,k,0,.084,.048,3.55,.061,0,f)
    for(const y of [-1.18,-.92,.92,1.18])box(black,0,y,.083,1.96,.045,.066,0,f)
    ring(f,black,0,0,.08,.58,.036)
    ring(f,patina,0,0,.081,.493,.016)
    box(black,0,-1.91,.07,2.34,.12,.34,0,f)
  }
  const {altarNorth,altarSouth,altarFoyer,postNorth,postSouth,postFoyer,postEntry}=hall.fixtures
  function arch(o:T.Object3D,z:number,face:number,sign:number,altar:typeof altarNorth){
    const g=group(0,0,z,o)
    g.rotation.y=face
    box(silk,0,5.56,0,12.4,2.2,.26,0,g)
    box(black,0,4.5,.16,12.2,.25,.23,0,g)
    box(patina,0,4.34,.24,12.2,.04,.12,0,g)
    for(const s of [-1,1]){
      box(silk,s*3.98,2.24,0,4.66,4.5,.25,0,g)
      box(black,s*1.75,2.27,.16,.27,4.62,.43,0,g)
      for(const h of [.14,.41,1.17,2.91,3.7,4.25]){
        box(h===.14?black:patina,s*1.75,h,.16,.34,.097,.49,0,g)
      }
      box(black,2.25*s,3.92,.26,1.68,.19,.24,0,g).rotation.z=s*.74
      for(const x of [2.13,3.86,4.32,5.71]){
        box(black,x*s,2.21,.14,.13,4.53,.14,0,g)
        box(patina,x*s,2.21,.225,.024,4.52,.046,0,g)
      }
      box(panel,3*s,2.61,.15,1.58,3.27,.09,0,g)
      picture(portraits[(sign*2+(s===1?1:0))%4],3*s,2.69,.216,1.26,2.29,g)
      frame(g,brass,3*s,2.69,.25,1.32,2.36,.05)
      frame(g,black,3*s,2.69,.232,1.46,2.5,.075)
      frame(g,black,5*s,2.76,.19,1.28,3.13,.087)
      for(let i=0;i<5;i++)picture(m.seal,s*(4.62+.19*i),2.84-.14*(i%2),.207,.15,.62,g).rotation.z=(rnd()-.5)*.5
      for(const h of [.18,.78,1.07])box(black,s*3.98,h,.18,4.57,.12,.2,0,g)
      lantern(g,s*1.99,2.69,.61,4.96)
      floor(shadow,s*2.83,.027,.52,3.18,1.92,g)
      // Brass incense burner and votive tapers on a lacquered offering table.
      const table=group(s*altar.x,0,cos(face)*(altar.z-z),g)
      box(black,0,.91,0,altar.width-.03,.14,altar.depth-.02,0,table)
      box(patina,0,.93,0,altar.width,.041,altar.depth,0,table)
      for(const side of [-1,1]){
        box(black,side*.68,.434,-.032,.13,.87,.38,0,table)
        box(patina,side*.68,.201,-.032,.147,.068,.41,0,table)
        for(let k=0;k<4;k++){
          const x=side*(.382+.113*k),h=.119+rnd()*.25,z=-.126+rnd()*.33
          rod(m.wax,[x,.98,z],[x,.98+h,z],.04,.038,table)
          sphere(table,m.fire,x,1.034+h,z,.018,.061)
          picture(halo,x,1.04+h,z+.028,.54,.64,table)
        }
        picture(halo,side*.55,1.29,.299,1.23,1.03,table)
      }
      sphere(table,patina,0,1.098,.047,.182,.117)
      rod(brass,[0,1.176,.047],[0,1.204,.047],.204,.203,table)
      for(let j=-1;j<=1;j++)rod(panel,[0,1.19,.047],[j*.08,1.61,.047],.007,.006,table)
    }
    ring(g,black,0,2.55,.075,1.683,.086,PI)
    ring(g,brass,0,2.55,.147,1.642,.022,PI)
    for(let k=0;k<17;k++){
      const a=PI*(k+.5)/17
      sphere(g,brass,1.675*cos(a),2.55+1.675*sin(a),.162,.038)
    }
    picture(floorSigns[sign],0,4.24,.39,1.69,.522,g)
    frame(g,brass,0,4.24,.4,1.71,.53,.044)
    for(let i=-6;i<=6;i++){
      box(black,i*.86,5.45,.151,.1,1.93,.16,0,g)
      if(i%2===0)frame(g,patina,i*.86+.43,5.33,.17,.56,1.3,.035)
    }
  }

  const rooms=hall.flights.map(({start,end},i)=>{
    const low=-hall.rise*(i+1),back=i===0?hall.flights[1].start:32.63,mid=(end+back)/2,depth=back-end
    const room=group(0,low,0)
    const o=group(0,0,0,room)
    floor(m.floor,0,0,mid,12.45,depth+.04,o)
    box(black,0,6.6,mid,12.61,.36,depth+.68,0,o)
    for(let k=0;k<depth;k+=1.46)box(black,0,6.21,end+k,12.6,.41,.23,0,o)
    for(const x of [-4.06,-1.72,1.72,4.06])box(panel,x,6.1,mid,.2,.31,depth,0,o)
    floor(carpet,0,.014,mid,2.23,depth,o)
    arch(o,end,0,1-i,i?altarFoyer:altarNorth)
    for(const s of [-1,1]){
      box(silk,s*6.26,3.2,mid,.22,6.4,depth+.26,0,o)
      box(black,s*6.09,.59,mid,.17,1.17,depth,0,o)
      for(const y of [.24,1.12,5.07,5.72])box(patina,s*6.03,y,mid,.23,.11,depth,0,o)
      for(let k=0;k<(i?3:1);k++){
        const z=mid+(i?k-1:0)*2.38
        windowPane(o,s*6.018,z,-s*PI/2)
        box(black,s*6.02,3.1,z-1.17,.2,6.3,.19,0,o)
      }
      for(const {x,z,width,depth} of i?[postFoyer,postEntry]:[postNorth,postSouth]){
        box(black,s*x,3.1,z,width-.05,6.2,depth-.08,0,o)
        for(const h of [.24,.52,1.22,4.8,5.8])box(patina,s*x,h,z,width,.082,depth,0,o)
      }
      for(let j=0;j<11;j++){
        const x=s*(1.25+rnd()*3.6),z=end+.37+(depth-.82)*rnd()
        floor(m.seal,x,.021,z,.13,.38,o).rotation.z=rnd()*PI
      }
    }
    if(i===0)arch(o,back,PI,1,altarSouth)
    else {
      box(silk,0,3.1,back,12.6,6.8,.23,0,o)
      box(black,0,2.42,back-.2,3.42,4.92,.22,0,o)
      for(const s of [-1,1]){
        windowPane(o,s*3.96,back-.2,PI)
        const door=group(s*.78,2.23,back-.36,o)
        box(panel,0,0,0,1.53,4.45,.16,0,door)
        frame(door,patina,0,0,-.085,1.31,4.15,.05)
        for(let j=0;j<6;j++)box(black,(j-2.5)*.2,.64,-.125,.032,2.64,.061,0,door)
        ring(door,brass,-s*.427,-.69,-.16,.13,.032)
        picture(m.seal,-s*.18,.11,-.18,.15,.62,door).rotation.set(0,PI,s*.58)
        lantern(o,s*2.25,3.23,back-.84,6.32)
      }
      box(patina,0,1.26,back-.49,3.67,.145,.11,0,o)
    }
    // The flight is continuous in simulation, with eighteen individually edged treads.
    const n=18,d=(end-start)/n,r=hall.rise/n
    const flight=group(0,0,0,room)
    for(let k=0;k<n;k++){
      const z=end-(k+.5)*d,y=(k+.5)*r
      box(black,0,y-.14,z,3.86,.28,d+.001,0,flight)
      box(panel,0,y-.089,z+d/2,2.24,.187,.02,0,flight)
      const tread=floor(carpet,0,y+.008,z,2.24,d,flight)
      const uv=tread.geometry.getAttribute('uv')
      for(let v=0;v<uv.count;v++)uv.setY(v,((k%9)+uv.getY(v))/9)
      box(brass,0,y-.009,z+d/2,3.59,.024,.048,0,flight)
      for(const s of [-1,1]){
        box(black,s*1.64,y+.43,z,.065,.92,.065,0,flight)
        sphere(flight,patina,s*1.64,y+.49,z,.068,.12)
        box(patina,s*1.64,y+.15,z,.104,.07,.104,0,flight)
      }
    }
    const angle=Math.atan2(hall.rise,end-start)
    box(black,0,hall.rise/2+5.13,(start+end)*.5,4.48,.22,5.92,0,flight).rotation.x=angle
    for(const s of [-1,1]){
      const x=s*1.64
      rod(black,[x,.926,end],[x,4.026,start],.083,.083,flight)
      rod(brass,[x,1.001,end],[x,4.101,start],.018,.018,flight)
      box(silk,s*2.01,3.48,(start+end)/2,.17,10,end-start+.38,0,flight)
      for(let j=0;j<=3;j++){
        const z=start+j*1.5,y=hall.rise*(1-j/3)
        box(black,s*1.91,y+2.4,z,.175,5.52,.138,0,flight)
        if(j===0||j===3){
          box(black,x,y+.54,z,.19,1.17,.19,0,flight)
          sphere(flight,brass,x,y+1.22,z,.136)
        }
        if(j!==3){
          const seal=group(s*1.87,y+1.63,z+.72,flight)
          seal.rotation.y=-s*PI/2
          picture(m.seal,0,0,0,.179,.661,seal).rotation.z=s*.13
          frame(seal,black,0,0,-.04,1.16,2.08,.078)
        }
      }
    }
    if(i===0){
      floor(m.floor,0,hall.rise,11.82,3.64,.4,o)
      for(const s of [-1,1])box(black,s*1.71,hall.rise+1.6,11.71,.23,3.3,.77,0,o)
      box(black,0,hall.rise+3.16,11.72,3.53,.22,.8,0,o)
      picture(floorSigns[2],0,hall.rise+3.15,12.14,1.4,.43,o)
    }
    // Bronze pendants hang high enough for a clear view to the next floor.
    const crown=group(0,4.08,mid,room)
    const count=i?10:6
    rod(patina,[0,.04,0],[0,2.45,0],.048,.035,crown)
    sphere(crown,patina,0,0,0,.19,.33)
    for(let j=0;j<count;j++){
      const arm=group(0,0,0,crown)
      arm.rotation.y=PI*2*j/count
      pipe(patina,[[0,0,0],[.37,-.16,0],[.82,-.08,0],[.89,.12,0]],.029,arm,9)
      rod(brass,[.89,.1,0],[.89,.16,0],.056,.115,arm)
      rod(m.wax,[.89,.16,0],[.89,.394,0],.052,.052,arm)
      sphere(arm,m.fire,.89,.439,0,.029,.078)
      picture(halo,.89,.436,0,.91,1.09,arm)
      sphere(arm,brass,.62,-.25,0,.037,.099)
    }
    batch(crown)
    batch(flight)
    batch(o)
    const candle=put(new T.PointLight(0xffa662,9,7.4),-.53,3.14,mid+.27,room)
    const cold=put(new T.PointLight(0x8ad7ff,8,7.65),.55,3.13,end-1.48,room)
    return {room,candle,cold,crown}
  })
  const sparks=new Float32Array(3*440)
  for(let j=0;j<sparks.length;j+=3){
    sparks[j]=(rnd()-.5)*9
    sparks[j+1]=rnd()*6-6.18
    sparks[j+2]=rnd()*15+17
  }
  const dust=put(new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(sparks,3)),
    new T.PointsMaterial({size:.036,transparent:true,opacity:.5,depthWrite:false,map:halo.map,color:0xffdbb4})),0,0,0)
  return (time:number,z:number,dim:number)=>{
    upper.visible=z<20.5
    dust.visible=z>10
    if(dust.visible){
      dust.position.y=.27*sin(.49*time)
      dust.position.x=.32*sin(time*.27)
    }
    const flicker=1+.032*sin(12*time)
    for(let i=0;i<rooms.length;i++){
      const {room,candle,cold,crown}=rooms[i]
      room.visible=i?z>12.2:z>5.7&&z<27.2
      if(!room.visible)continue
      candle.intensity=(i?10.7:7.12)*flicker*dim
      cold.intensity=(i?13.9:9)*dim
      crown.rotation.z=.033*sin(time*1.8+i)
    }
  }
}
