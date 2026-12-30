import {cues,duration} from './lines.json'
import type {HorrorSound} from '../audio/sound.ts'
import {playVoice,voiceEnvelope,voiceMouth} from '../audio/voices.ts'

export {cues,duration}
export const threshold=cues[13].start-.84
const knocks=[[8.74,-.7],[13.66,.82],[26.91,-.92],[42.92,.76],[48.9,-.54]]

export function warning(sound:HorrorSound){
  let voice:ReturnType<typeof playVoice>,origin=0,elapsed=0,waiting=0,end=threshold
  let envelope:Float32Array|undefined
  function pause(){
    if(!voice)return
    elapsed=Math.min(end,Math.max(elapsed,sound.ctx.currentTime-origin))
    voice.stop()
    voice=undefined
  }
  function reset(from=0){
    pause()
    elapsed=from;waiting=0
    end=from<threshold?threshold:duration
  }
  function advance(dt:number){
    if(sound.paused)return elapsed
    const buffer=sound.ready?sound.samples.buffers.keeper:null
    if(!voice&&sound.ready&&sound.active&&elapsed<end-.008){
      if(!buffer&&waiting<1.8){waiting+=dt;return elapsed}
      if(buffer&&sound.ctx.state==='running'){
        voice=playVoice(sound,buffer,elapsed,end-elapsed)
        if(voice){
          origin=voice.startedAt-elapsed
          envelope=voiceEnvelope(buffer,0,duration)
        }
      }
    }
    const previous=elapsed
    elapsed=Math.min(end,voice?Math.max(elapsed,sound.ctx.currentTime-origin):elapsed+dt)
    if(sound.active){
      // Knocks between phrases answer him from different parts of the hall.
      for(const [at,pan] of knocks){
        if(previous>=at||elapsed<at)continue
        const out=sound.at(pan,.88,sound.active.mix)
        sound.knock(out,0,at>24?.072:.04,.57)
        if(at>24)sound.knock(out,.216,.061,.66)
        else sound.metal(out,.098,.028,.45)
      }
    }
    return elapsed
  }
  return {reset,pause,advance,
    get cue(){
      let i=0
      while(i+1<cues.length&&cues[i+1].start-.12<=elapsed)i++
      return cues[i]
    },
    get mouth(){return voice?voiceMouth(envelope,elapsed,3.4):0}
  }
}
