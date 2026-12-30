import {createFloorPlan} from '../core/collision.ts'

// World-space footprints. Decorative details and overhead rigging don't
// contribute to collision. During play the camera moves as a 56 cm body.
export const apartment={
  desk:{x:0,z:-.08,width:2.47,depth:1.25},
  shelf:{x:-1.79,z:1.2,width:.5,depth:1.3},
  boxes:{x:-1.31,z:3.48,width:1,depth:.8},
  sofa:{x:1.56,z:2.56,width:1.16,depth:2.7},
  lamp:{x:1.43,z:.953,width:.51,depth:.51},
  handle:{x:-.524,z:3.687,width:.13,depth:.13}
}
export const roomPlan=createFloorPlan([-1.79,1.79,.55,3.46],apartment)

export const streetFixtures={
  lamp:{x:-4.6,z:6.04,width:.274,depth:.274},
  rails:{x:.585,z:.147,width:.06,depth:.24,mirrorX:true},
  bike:{x:-4.44,z:2.43,width:1.86,depth:.61}
}
export const streetAlley={x:6.69,z:-6.62}
export const streetPlan=createFloorPlan([-6.05,2.522,.52,7.234],streetFixtures)

export const cabinPlan=createFloorPlan([-.45,.45,-.94,5.05],{
  seats:{x:.926,z:2.88,width:.86,depth:5.66,mirrorX:true},
  rail:{x:.925,z:-.08,width:.922,depth:.056,mirrorX:true},
  poleFront:{x:.49,z:2.161,width:.064,depth:.064,mirrorX:true},
  poleRear:{x:.49,z:4.872,width:.064,depth:.064,mirrorX:true},
  driver:{x:-.723,z:-.92,width:.62,depth:.66},
  gearLever:{x:-.176,z:-1.122,width:.21,depth:.17}
})

export const villaPlan=createFloorPlan([-4.95,4.95,1.45,18],{
  trafficLight:{x:4.02,z:10.83,width:.49,depth:.49},
  fence:{x:4.6,z:7.27,width:4.1,depth:.54,mirrorX:true},
  pier:{x:2.79,z:7.27,width:.92,depth:.92,mirrorX:true},
  gate:{x:2.26,z:6.21,width:.32,depth:2.19,mirrorX:true},
  column:{x:2.65,z:1.1,width:.64,depth:.62,mirrorX:true}
})
