import type {HorrorSound} from './sound.ts'
import {playVoice,voiceEnvelope,voiceMouth} from './voices.ts'
import intro from './intro-vi.json'
import estate from './estate-vi.json'

type Track='introVi'|'estateVi'
const recordings:Record<Track,Record<string,number[]>>={introVi:intro,estateVi:estate}

// One active utterance. Cache offsets in seconds, not sample indices, since
// decodeAudioData resamples the source to the listener's device rate.
export function dubbing(sound:HorrorSound,track:Track,animateMouth=track==='estateVi'){
  const lines=recordings[track]
  if(sound.ready)sound.samples.preload([track])
  let playing:ReturnType<typeof playVoice>,envelope:Float32Array|undefined
  let pan=0,cursor=0,identity:object|string|undefined,selected=''
  function pause(){
    if(!playing)return
    cursor+=Math.max(0,sound.ctx.currentTime-playing.startedAt)
    playing.stop()
    playing=undefined
  }
  function speak(text:string,id:object|string=text,distant=false,bearing=0){
    if(identity!==id||selected!==text){
      pause()
      identity=id;selected=text;cursor=0;envelope=undefined
    }
    const cue=lines[text]
    if(!cue||!sound.ready||!sound.active||sound.paused)return 0
    const buffer=sound.samples.buffers[track]
    if(!buffer||sound.ctx.state!=='running')return 0
    const [start,length]=cue
    if(!playing&&cursor<length-.008){
      pan=bearing
      const voice=playVoice(sound,buffer,start+cursor,length-cursor,{pan,wet:distant?.64:.085,gain:distant?.84:1,distant})
      if(!voice)return 0
      playing=voice
      if(animateMouth)envelope??=voiceEnvelope(buffer,start,length)
      voice.source.addEventListener('ended',()=>{
        if(playing===voice){playing=undefined;cursor=length}
      },{once:true})
    }
    if(!playing)return 0
    if(Math.abs(bearing-pan)>.024){
      pan=bearing
      sound.smooth(playing.pan,pan,.095)
    }
    return envelope?voiceMouth(envelope,cursor+sound.ctx.currentTime-playing.startedAt,2.92):0
  }
  return {speak,pause,duration:(line:string)=>lines[line]?.[1]??0}
}
