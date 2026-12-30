import type {HorrorSound} from '../audio/sound.ts'
import {icon} from './icons.ts'

export type Settings = ReturnType<typeof createPreferences>['settings']
export const ranges = {
  volume: [0, 100],
  dialogue: [0, 100],
  ambience: [0, 100],
  effects: [0, 100],
  sensitivity: [25, 200],
  brightness: [65, 160],
  resolution: [60, 150]
} as const

// All scenes observe the same settings object, including changes while paused.
export function createPreferences(canvas: HTMLCanvasElement, sound: HorrorSound){
  const defaults={
    volume:72, dialogue:100, ambience:100, effects:100, sensitivity:100, brightness:100, resolution:100, adaptive:true,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    mobile:matchMedia('(pointer:coarse)').matches
  }
  const settings={...defaults}
  try {
    const saved = JSON.parse(localStorage.getItem('qx-options') || '{}')
    for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
      const value = saved?.[key]
      const [min, max] = ranges[key]
      if (Number.isFinite(value)) settings[key] = Math.min(max, Math.max(min, value))
    }
    for (const key of ['mobile', 'reduced', 'adaptive'] as const) {
      if (typeof saved?.[key] === 'boolean') settings[key] = saved[key]
    }
  } catch { /* Defaults also work without browser storage. */ }

  const audio=document.querySelector<HTMLButtonElement>('[data-do=audio]')!
  const full=document.querySelector<HTMLButtonElement>('[data-do=fullscreen]')!
  let audibleVolume=settings.volume||defaults.volume
  function apply(){
    if(settings.volume>0)audibleVolume=settings.volume
    sound.setVolume(settings.volume/100)
    sound.setMixLevels({dialogue:settings.dialogue/100,ambience:settings.ambience/100,effects:settings.effects/100})
    document.body.classList.toggle('mobile',settings.mobile)
    document.documentElement.classList.toggle('reduced',settings.reduced)
    canvas.style.filter=settings.brightness===100?'none':'brightness('+settings.brightness+'%)'
    audio.innerHTML=icon(settings.volume?'sound':'mute')
    audio.title=settings.volume?'Tắt âm thanh':'Bật âm thanh'
    try{localStorage.setItem('qx-options',JSON.stringify(settings))}catch{}
  }
  apply()

  document.getElementById('panel')!.addEventListener('input',({target})=>{
    if(!(target instanceof HTMLInputElement))return
    const id=target.id
    if(Object.hasOwn(ranges,id)){
      settings[id as keyof typeof ranges]=+target.value
      target.nextElementSibling!.textContent=target.value+'%'
    }else if(id==='mobile'||id==='reduced'||id==='adaptive')settings[id]=target.checked
    apply()
  })
  document.addEventListener('fullscreenchange',()=>{
    full.innerHTML=icon(document.fullscreenElement?'shrink':'expand')
  })
  return {
    settings,
    reset(){Object.assign(settings,defaults);apply()},
    toggleAudio(){settings.volume=settings.volume?0:audibleVolume;apply()},
    async fullscreen(){
      try{
        if(document.fullscreenElement)await document.exitFullscreen()
        else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
        else throw new Error('Fullscreen unavailable')
      }catch{full.title='Trình duyệt đã chặn toàn màn hình'}
    }
  }
}
