import {rand, type HorrorSound} from './sound.ts'

// Mouth shapes use 30 Hz peaks, cached per excerpt after decoding.
const mouthRate=30
const envelopes=new WeakMap<AudioBuffer,Map<string,Float32Array>>()

export function voiceEnvelope(buffer:AudioBuffer,start:number,length:number){
  let clips=envelopes.get(buffer)
  if(!clips){clips=new Map();envelopes.set(buffer,clips)}
  const key=`${start}/${length}`
  const cached=clips.get(key)
  if(cached)return cached
  const samples=buffer.getChannelData(0),rate=buffer.sampleRate
  const result=new Float32Array(Math.ceil(length*mouthRate))
  const last=Math.min(samples.length,Math.round((start+length)*rate))
  for(let frame=0;frame<result.length;frame++){
    const time=start+frame/mouthRate
    const end=Math.min(last,Math.round((time+.044)*rate))
    let peak=0
    for(let i=Math.round(time*rate);i<end;i+=8)peak=Math.max(peak,Math.abs(samples[i]))
    result[frame]=peak
  }
  clips.set(key,result)
  return result
}

export function voiceMouth(envelope:Float32Array|undefined,time:number,amount:number){
  return Math.min(1,(envelope?.[Math.floor(time*mouthRate)]??0)*amount)
}

// Voice fades belong to the recording instance so a paused line can resume
// while the old voice and its reflection finish fading out.
export function playVoice(sound:HorrorSound,buffer:AudioBuffer,offset:number,length:number,
  {pan=0,wet=.19,gain=1,distant=false}={}){
  const channel=sound.active
  const span=Math.min(length,buffer.duration-offset)
  if(!channel||span<=0)return
  const ctx=sound.ctx,startedAt=ctx.currentTime,end=startedAt+span
  const fade=Math.min(.012,span/3)
  const source=ctx.createBufferSource()
  source.buffer=buffer
  const speaker=sound.at(pan,wet,channel.voice)
  const filter=distant?sound.filter(speaker,'lowpass',1920,.6):undefined
  const volume=sound.gain(filter??speaker,0)
  volume.gain.setValueAtTime(0,startedAt)
  volume.gain.linearRampToValueAtTime(gain,startedAt+fade)
  volume.gain.setValueAtTime(gain,end-fade)
  volume.gain.linearRampToValueAtTime(0,end)
  source.connect(volume)
  source.start(startedAt,offset,span)
  const release=sound.trackVoice(source,end,()=>{
    source.disconnect()
    volume.disconnect()
    filter?.disconnect()
    sound.releasePanner(speaker)
  })
  return {source,pan:speaker.pan,startedAt,stop(){
    const now=ctx.currentTime
    release?.()
    if(now>=end)return
    const stopAt=Math.min(end,now+.024)
    const level=gain*Math.min(1,(now-startedAt)/fade,(end-now)/fade)
    volume.gain.cancelScheduledValues(now)
    volume.gain.setValueAtTime(level,now)
    volume.gain.linearRampToValueAtTime(0,stopAt)
    source.stop(stopAt)
  }}
}

export function whisper(sound:HorrorSound, out:AudioNode) {
  sound.breathe(out, 0, .38, 1.25)
  sound.layer(out, .24, .42, .086, 3350, 2260, 'bandpass', .085, .025, 2.4)
  sound.layer(out, .62, .53, .2, 1940, 1230, 'bandpass', .05, .03, 4)
  sound.layer(out, .87, .54, .13, 1300, 2410, 'bandpass', .093, .045, 2)
  sound.layer(out, 1.07, .8, .062, 4300, 2600, 'bandpass', .055, .12, 2)
}

// Unstable glottal buzz through three vowel formants, with a second
// dissonant voice underneath. Keep the scream below the impact peak.
export function scream(sound:HorrorSound, out:AudioNode, long:boolean) {
  const span = long ? 1.62 : .87
  const mouth = sound.ctx.createGain()
  for (const [freq, gain] of [[830, .67], [1220, .54], [2630, .31]]) {
    mouth.connect(sound.filter(sound.gain(out, gain), 'bandpass', freq, 4.2))
  }
  const voice = sound.layer(mouth, 0, span, .25, 310, 131, 'sawtooth', .035, span * .43)
  const t = sound.ctx.currentTime
  voice.frequency.cancelScheduledValues(t)
  voice.frequency.setValueAtTime(206, t)
  for (let s = .014; s < span; s += .014) {
    const pitch = 455 - 249 * s / span + Math.sin(53 * s) * 26 + rand(-13, 13)
    voice.frequency.linearRampToValueAtTime(pitch, t + s)
  }
  sound.layer(mouth, 0, span, .21, 229, 76, 'sawtooth', .043, span * .3)
  sound.layer(mouth, 0, span, .39, 3900, 1600, 'lowpass', .022, span * .42)
  sound.layer(out, 0, span, .19, 128, 29, 'triangle', .004, .046)
  sound.layer(out, 0, .6, .47, 1240, 142, 'lowpass')
  if (long) sound.breathe(out, .98, .54, 1.55)
}
