import {cues,duration} from './lines.json'
import type {HorrorSound} from '../audio/sound.ts'

export {cues,duration}
export const threshold=cues[13].start-.84
export function warning(sound:HorrorSound){
  let voice:AudioBufferSourceNode|undefined,origin=0,elapsed=0,waiting=0
  let envelope:Float32Array|undefined
  function pause(){
    if(!voice)return
    elapsed=Math.max(elapsed,sound.ctx.currentTime-origin)
    voice.stop(sound.ctx.currentTime)
    // Let the last samples and the room reflections finish before disconnecting.
    const source=voice
    source.onended=()=>source.disconnect()
    voice=undefined
  }
  function reset(from=0){
    pause()
    elapsed=from;waiting=0
  }
  function advance(dt:number){
    const buffer=sound.ready?sound.samples.buffers.keeper:null
    if(!voice&&sound.ready&&sound.active&&elapsed<duration-.05){
      if(!buffer&&waiting<1.8){waiting+=dt;return elapsed}
      if(buffer&&sound.ctx.state==='running'){
        voice=sound.ctx.createBufferSource()
        voice.buffer=buffer
        voice.connect(sound.at(0,.19,sound.active.mix))
        origin=sound.ctx.currentTime-elapsed
        voice.start(sound.ctx.currentTime,elapsed,(elapsed<threshold?threshold:duration)-elapsed)
        if(!envelope){
          const samples=buffer.getChannelData(0),size=Math.round(buffer.sampleRate/30)
          envelope=new Float32Array(Math.ceil(samples.length/size))
          for(let i=0;i<samples.length;i+=8){
            const k=Math.floor(i/size)
            envelope[k]=Math.max(envelope[k],Math.abs(samples[i]))
          }
        }
      }
    }
    const previous=elapsed
    elapsed=voice?Math.max(0,sound.ctx.currentTime-origin):elapsed+dt
    if(sound.active){
      // Knocks between phrases answer him from different parts of the hall.
      for(const [at,pan] of [[8.74,-.7],[13.66,.82],[26.91,-.92],[42.92,.76],[48.9,-.54]]){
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
    get mouth(){return Math.min(1,(envelope?.[Math.floor(elapsed*30)]??0)*3.4)}
  }
}
