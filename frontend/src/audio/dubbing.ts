import type {HorrorSound} from './sound.ts'
import intro from './intro-vi.json'
import estate from './estate-vi.json'

type Track='introVi'|'estateVi'
const recordings:Record<Track,Record<string,number[]>>={introVi:intro,estateVi:estate}

// One active utterance. Cache offsets in seconds, not sample indices, since
// decodeAudioData resamples the source to the listener's device rate.
export function dubbing(sound:HorrorSound,track:Track){
  const lines=recordings[track]
  if(sound.ready)sound.samples.preload([track])
  let speaker:StereoPannerNode|undefined,pan=0
  let source:AudioBufferSourceNode|undefined,level:GainNode|undefined
  let origin=0,cursor=0,identity:object|string|undefined
  function pause(){
    if(!source||!level)return
    const now=sound.ctx.currentTime
    cursor=Math.max(0,now-origin)
    level.gain.cancelScheduledValues(now)
    level.gain.setTargetAtTime(0,now,.007)
    source.stop(now+.032)
    source=undefined
  }
  function speak(text:string,id:object|string=text,distant=false,bearing=0){
    if(identity!==id){
      pause()
      identity=id;cursor=0
    }
    const cue=lines[text]
    if(!cue||!sound.ready||!sound.active||sound.paused)return 0
    const buffer=sound.samples.buffers[track]
    if(!buffer||sound.ctx.state!=='running')return 0
    const [start,length]=cue,now=sound.ctx.currentTime
    if(!source&&cursor<length-.008){
      source=sound.ctx.createBufferSource()
      source.buffer=buffer
      pan=distant?-.34:bearing
      const out=speaker=sound.at(pan,distant?.64:.085,sound.active.mix)
      level=sound.gain(distant?sound.filter(out,'lowpass',1920,.6):out,0)
      level.gain.setTargetAtTime(distant?.89:1.15,now,.004)
      source.connect(level)
      origin=now-cursor
      source.start(now,start+cursor,length-cursor)
    }
    if(!source)return 0
    if(speaker&&!distant&&Math.abs(bearing-pan)>.024){
      pan=bearing
      sound.smooth(speaker.pan,pan,.095)
    }
    const t=now-origin
    if(t>=length)return 0
    // Look slightly ahead for the mouth. Silence and pauses close the jaw.
    const samples=buffer.getChannelData(0)
    const offset=Math.floor((start+t)*buffer.sampleRate)
    let peak=0
    for(let i=offset;i<offset+buffer.sampleRate*.044&&i<samples.length;i+=11)peak=Math.max(peak,Math.abs(samples[i]))
    return Math.min(1,peak*2.92)
  }
  return {speak,pause,duration:(line:string)=>lines[line]?.[1]??0}
}
