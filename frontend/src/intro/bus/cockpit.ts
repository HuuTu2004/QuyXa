import * as T from 'three'
import {basic, paint, grain, dashboard, windowMap, metalTint, leatherTint, dark, type BusMaterials} from './materials.ts'
import {batch, glow, sides} from './geometry.ts'

const {PI}=Math
export function cockpit(scene:T.Scene,m:BusMaterials,mirrorScale=1) {
  const {box,rod,ball,plane,finish}=batch(scene)
  const steel=m.metal
  for(const x of [-1.347,1.347]){
    box([x,1.514,-2.098],[.109,1.334,.131],steel,metalTint)
    box([x*.948,1.511,-2.119],[.042,1.238,.136],m.leather,dark)
  }
  box([0,2.164,-2.101],[2.863,.171,.196],steel,0x668273)
  box([0,2.06,-2.101],[2.863,.07,.186],m.leather,dark)
  const windshield=basic(windowMap(true),{transparent:true,depthWrite:false})
  plane([0,1.483,-2.113],[2.66,1.23],windshield)
  box([0,.417,-1.972],[2.815,.925,.438],steel,0x565b50)
  box([0,.876,-1.954],[2.732,.077,.453],m.leather,dark,.033)
  box([-.487,.871,-1.784],[1.416,.342,.256],m.leather,0x292b29,.047)
  box([-.487,.874,-1.646],[1.332,.266,.028],steel,metalTint,.013)
  plane([-.487,.876,-1.63],[1.302,.242],basic(dashboard()))
  glow(scene,m.glow,[-.383,.871,-1.59],0xff2e0f,.962,.33)
  for(const i of [0,1,2,3,4]){
    box([.31+i*.091,.79,-1.727],[.046,.065,.045],m.leather,dark)
    box([.31+i*.091,.799,-1.701],[.033,.038,.015],i===1?m.unlit:steel,i===1?0xff230c:0x494541)
  }
  for(let i=0;i<8;i++)box([1.02,.527+i*.034,-1.741],[.514,.015,.028],m.leather,dark)
  for(const x of [-.42,.275]){
    rod([x+.109,.91,-2.068],[x-.474,1.093,-2.055],.008,steel,dark)
    rod([x-.754,1.038,-2.047],[x-.053,1.106,-2.047],.011,m.leather,dark)
  }
  // Empty driver's seat, worn stick shift and the free-turning steering column.
  box([-.723,.25,-.93],[.432,.461,.421],steel,dark,.032)
  box([-.723,.515,-.951],[.609,.156,.561],m.leather,leatherTint,.058)
  box([-.723,.803,-.696],[.594,.69,.158],m.leather,leatherTint,.065,[.145,0,0])
  for(const x of [-.818,-.628])rod([x,1.08,-.649],[x,1.25,-.642],.013,steel,metalTint)
  box([-.723,1.296,-.654],[.371,.207,.14],m.leather,leatherTint,.055)
  rod([-.197,.02,-1.122],[-.197,.129,-1.122],.083,m.leather,dark,.034)
  rod([-.197,.115,-1.121],[-.156,.573,-1.138],.015,steel,metalTint)
  ball([-.156,.574,-1.138],[.043,.044,.043],m.leather,dark)
  rod([-.59,.291,-1.798],[-.59,1.03,-1.35],.047,steel,0x59544e)
  const wheel=new T.Group(),wb=batch(wheel)
  wb.add(new T.TorusGeometry(.232,.018,9,44),[0,0,0],m.leather,0x352e29)
  for(const a of [.26,PI-.26,PI*1.5]){
    const x=.226*Math.cos(a),y=.226*Math.sin(a)
    wb.rod([0,0,.026],[x,y,0],.033,steel,metalTint,.014,5)
  }
  wb.rod([0,0,-.042],[0,0,.037],.067,m.leather,dark,.061,16)
  wb.rod([0,0,.036],[0,0,.046],.049,steel,metalTint,.045,16)
  wb.rod([0,0,.045],[0,0,.051],.018,m.leather,dark,.018,12)
  wb.finish()
  wheel.position.set(-.59,1.03,-1.35);wheel.rotation.x=-.767
  scene.add(wheel)

  rod([-.054,2.186,-1.885],[-.054,1.965,-1.885],.019,steel,metalTint)
  box([-.054,1.91,-1.887],[.381*mirrorScale,.153*mirrorScale,.05],m.leather,dark,.023)
  const mirror=basic(paint(352,138,(c,w,h,r)=>{
    c.fillStyle='#0c2022';c.fillRect(0,0,w,h)
    for(const s of sides)for(let i=0;i<6;i++){
      const x=w*.5+s*(33+12*i**1.38)
      c.fillStyle='#233c3c';c.fillRect(x-i*2,42-i*8,8+i*4,38+i*8)
      c.fillStyle='#111614';c.fillRect(x-i*6,73+i*4,29+i*6,68)
    }
    c.fillStyle='#d43420';c.fillRect(149,55,54,7)
    c.fillStyle='#315351';c.fillRect(144,68,64,29)
    grain(c,w,h,r,10000)
  }))
  plane([-.054,1.91,-1.859],[.348*mirrorScale,.128*mirrorScale],mirror)
  const charm=new T.Group(), cb=batch(charm)
  cb.rod([0,0,0],[0,-.098,0],.002,m.cloth,0xcb3519)
  for(let j=0;j<4;j++){
    const a=j*PI*.5
    cb.add(new T.TorusGeometry(.018,.004,5,12),[.021*Math.cos(a),-.126+.021*Math.sin(a),0],m.cloth,0xc32212)
  }
  cb.ball([0,-.129,0],[.017,.021,.012],m.cloth,0x9e120b)
  cb.ball([0,-.173,0],[.012,.011,.012],steel,0xc28e46)
  for(let i=-4;i<=4;i++)cb.rod([i*.0018,-.176,0],[i*.004,-.285+.003*Math.cos(i*4),0],.003,m.cloth,0xed1510)
  cb.finish();charm.position.set(-.054,1.91-.067*mirrorScale,-1.863)
  scene.add(charm)
  finish()
  return {wheel,charm,windshield}
}
