export interface Controls {forward:number; right:number; run:boolean}
interface InputSettings { mobile: boolean; sensitivity: number }
interface Target {turn(dx:number,dy:number):void; use?():void}

// A single input owner for all first-person scenes. Overlays return no active
// scene, so dragging or releasing a pointer cannot affect a paused map.
export function createControls(canvas:HTMLCanvasElement,stick:HTMLElement,settings:InputSettings,active:()=>Target|undefined){
  const keys=new Set<string>()
  const knob=stick.querySelector('i')!
  let pointer:number|null=null,drag:{id:number;x:number;y:number}|null=null,joyX=0,joyY=0
  const held=(code:string)=>Number(keys.has(code))

  function lock(){
    if(settings.mobile||document.pointerLockElement)return
    try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
  }
  function release(){
    if(document.pointerLockElement)document.exitPointerLock()
  }
  function clearStick(){
    joyX=joyY=0
    pointer=null
    knob.style.transform=''
  }
  function clearInput(){
    keys.clear()
    clearStick()
    drag=null
  }
  function input(dt:number):Controls{
    active()?.turn((held('ArrowLeft')-held('ArrowRight'))*dt*1.93,(held('ArrowUp')-held('ArrowDown'))*dt*1.48)
    return {
      forward:held('KeyW')-held('KeyS')+joyY,
      right:held('KeyD')-held('KeyA')+joyX,
      run:keys.has('ShiftLeft')||keys.has('ShiftRight')
    }
  }
  function look(dx:number,dy:number,rate:number){
    const sensitivity=-rate*settings.sensitivity*.01
    active()?.turn(dx*sensitivity,dy*sensitivity)
  }

  document.addEventListener('keydown',e=>{
    if(!e.isComposing&&active())keys.add(e.code)
  })
  document.addEventListener('keyup',e=>keys.delete(e.code))
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement)look(e.movementX,e.movementY,.00225)
  })
  stick.addEventListener('pointerdown',e=>{
    pointer=e.pointerId
    stick.setPointerCapture(pointer)
  })
  stick.addEventListener('pointermove',e=>{
    if(pointer!==e.pointerId)return
    const b=stick.getBoundingClientRect()
    const x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
    const r=Math.max(b.width*.32,Math.hypot(x,y))
    joyX=x/r
    joyY=-y/r
    knob.style.transform='translate('+joyX*b.width*.32+'px,'+-joyY*b.width*.32+'px)'
  })
  canvas.addEventListener('pointerdown',e=>{
    const scene=active()
    if(!scene||e.button!==0)return
    if(document.pointerLockElement)return scene.use?.()
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    canvas.setPointerCapture(e.pointerId)
    if(e.pointerType==='mouse')lock()
  })
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||document.pointerLockElement)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    look(dx,dy,.0055)
    drag.x=e.clientX
    drag.y=e.clientY
  })
  function end(e:PointerEvent){
    if(e.pointerId===pointer)clearStick()
    if(e.pointerId===drag?.id)drag=null
  }
  addEventListener('pointerup',end)
  addEventListener('pointercancel',end)
  return {input,clearInput,release,lock}
}
