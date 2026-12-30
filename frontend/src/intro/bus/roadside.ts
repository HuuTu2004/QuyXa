import * as T from 'three'
import {canvasMap} from '../../graphics/textures.ts'
import {rand,step} from '../../graphics/craft.ts'
import {brakeAt,breaksAt,shadowAt,swerveAt} from '../direction.ts'

function figure(hunched:boolean){
  return canvasMap(128,256,c=>{
    const neck=hunched?81:62
    const body=c.createLinearGradient(35,40,97,235)
    body.addColorStop(0,'#253033');body.addColorStop(.62,'#080b0d');body.addColorStop(1,'#141719')
    c.fillStyle=body
    c.beginPath()
    c.moveTo(57,neck);c.lineTo(38,neck+10);c.lineTo(22,neck+55);c.lineTo(7,neck+113)
    c.lineTo(11,neck+129);c.lineTo(17,neck+112);c.lineTo(17,neck+131);c.lineTo(32,neck+102)
    c.lineTo(43,neck+74);c.lineTo(37,177);c.lineTo(30,240);c.lineTo(23,248);c.lineTo(45,250)
    c.lineTo(60,193);c.lineTo(74,251);c.lineTo(104,252);c.lineTo(90,237);c.lineTo(86,174)
    c.lineTo(83,neck+66);c.lineTo(103,neck+103);c.lineTo(110,neck+120);c.lineTo(111,neck+99)
    c.lineTo(120,neck+122);c.lineTo(121,neck+107);c.lineTo(102,neck+47);c.lineTo(82,neck+10)
    c.closePath();c.fill()
    c.fillStyle='#222b2d'
    c.beginPath();c.ellipse(hunched?81:64,neck-14,14,23,hunched?-.54:.1,0,Math.PI*2);c.fill()
    c.fillStyle='#89968d'
    const eye=hunched?82:65
    c.fillRect(eye-7,neck-19,4,2);c.fillRect(eye+5,neck-18,4,2)
  })
}

// Keep the silhouettes off the drivable lane. Two batches cover both verges.
export function roadside(scene:T.Object3D){
  const random=rand(507),matrix=new T.Object3D(),geometry=new T.PlaneGeometry(1,1)
  const groups=[false,true].map(hunched=>{
    const material=new T.MeshBasicMaterial({map:figure(hunched),transparent:true,alphaTest:.14,depthWrite:false})
    const shapes=Array.from({length:16},(_,i)=>({
      side:i%2?1:-1,x:5.48+random()*2.9,z:i*3.72+random()*3,
      width:.67+random()*.45,height:(hunched?1.74:2.27)+random()*.81,lean:(random()-.5)*.28
    }))
    const batch=new T.InstancedMesh(geometry,material,shapes.length)
    batch.frustumCulled=false
    scene.add(batch)
    return {material,batch,shapes}
  })
  return (distance:number,time:number,danger:number,reduced:boolean)=>{
    const reveal=step(danger,shadowAt+.28,breaksAt+.91)*(1-step(danger,swerveAt+.98,brakeAt+.66))
    const near=step(danger,breaksAt,swerveAt-.08)
    for(const {material,batch,shapes} of groups){
      batch.visible=reveal>.035
      if(!batch.visible)continue
      material.opacity=.94*reveal
      for(const [i,shape] of shapes.entries()){
        const x=shape.side*(shape.x-near*.45)
        const z=(shape.z+distance)%62-46
        matrix.position.set(x,-.767+shape.height*.48,z)
        matrix.scale.set(shape.width,shape.height,1)
        matrix.rotation.set(0,Math.atan2(-x,.1-z),shape.lean+(reduced?0:.075*Math.sin(time*2.2+i)))
        matrix.updateMatrix()
        batch.setMatrixAt(i,matrix.matrix)
      }
      batch.instanceMatrix.needsUpdate=true
    }
  }
}
