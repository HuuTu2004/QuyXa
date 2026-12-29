import introVi from './intro-vi.mp3'
import estateVi from './estate-vi.mp3'
import keeper from './keeper.mp3'
import rise from './rise.mp3'
import rain from './rain.mp3'
import engine from './engine.mp3'
import horn from './horn.mp3'
import wail from './wail.mp3'
import pursuit from './pursuit.mp3'
import claws from './claws.mp3'
import throat from './throat.mp3'
import glass from './break.mp3'
import veil from './veil.mp3'
import breath from './breath.mp3'
import wood from './wood.mp3'
import slam from './slam.mp3'
import {crossfade} from './loop.ts'

const clips = {introVi, estateVi, keeper, horn, veil, rain, breath, wail, pursuit, engine, claws, throat, glass, wood, slam, rise}
export type Clip = keyof typeof clips
export type Playback = {gain?:number; rate?:number; offset?:number; length?:number; delay?:number; fade?:number; tail?:number}
export type Source = {stop(time:number):void}
const seams = {veil: 2.3, rain: 1.2, engine: 1.6}

async function decode(ctx:AudioContext, url:string) {
  if (url.startsWith('data:')) {
    // file:// build, independent of fetch and network access.
    const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0))
    return ctx.decodeAudioData(bytes.buffer)
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error('Sound unavailable')
  return ctx.decodeAudioData(await response.arrayBuffer())
}

// Each clip decodes independently. A slow download must never hold up a player
// action, fire a late jump scare, or make the synthesised sound effects fail.
export class Samples {
  private ctx:AudioContext
  readonly buffers:Partial<Record<Clip,AudioBuffer>>={}
  readonly loading:Partial<Record<Clip,Promise<AudioBuffer|null>>>={}
  constructor(ctx:AudioContext) {
    this.ctx = ctx
  }

  preload(keys:readonly Clip[]) {
    for (const key of keys) this.load(key)
  }

  private load(key:Clip) {
    const ctx = this.ctx
    return this.loading[key] ??= decode(ctx, clips[key]).then(buffer => {
      if (key==='rain' || key==='engine' || key==='veil') {
        const seam=seams[key]
        const overlap = Math.round(ctx.sampleRate * seam)
        for (let c = 0; c < buffer.numberOfChannels; c++) crossfade(buffer.getChannelData(c), overlap)
      }
      this.buffers[key] = buffer
      return buffer
    }).catch(() => {
      delete this.loading[key]
      return null
    })
  }

  // A pending loop belongs to its scene even while it is still decoding.
  bed(key:keyof typeof seams, output:AudioNode, {gain, rate = 1, offset = 0}:{gain:number;rate?:number;offset?:number}, sources:Source[]) {
    const {ctx} = this
    const level = ctx.createGain()
    level.gain.value = gain
    level.connect(output)
    const src = ctx.createBufferSource()
    src.playbackRate.value = rate
    src.loop = true
    const start = ctx.currentTime
    let stopped = false
    sources?.push({stop(t) {
      stopped = true
      if (src.buffer) src.stop(t)
    }})
    this.load(key).then(buffer => {
      if (stopped || !buffer || ctx.state === 'closed') return
      src.buffer = buffer
      src.loopEnd = buffer.duration - seams[key]
      const fade = ctx.createGain()
      fade.gain.setValueAtTime(0, ctx.currentTime)
      fade.gain.linearRampToValueAtTime(1, ctx.currentTime + .31)
      src.connect(fade).connect(level)
      src.start(ctx.currentTime, (offset + (ctx.currentTime - start) * rate) % src.loopEnd)
    })
    return {level: level.gain, rate: src.playbackRate}
  }

  // Offsets and lengths are in recording seconds, delays in game seconds.
  play(key:Clip, output:AudioNode, {gain = 1, rate = 1, offset = 0, length = Infinity, delay = 0, fade = .004, tail = .06}:Playback = {}) {
    const buffer = this.buffers[key]
    if (!buffer || offset >= buffer.duration) return false
    const ctx = this.ctx
    const src = ctx.createBufferSource()
    const env = ctx.createGain()
    const t = ctx.currentTime + delay
    const span = Math.min(buffer.duration - offset, length) / rate
    src.buffer = buffer
    src.playbackRate.value = rate
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(gain, t + Math.min(span / 3, fade))
    env.gain.setValueAtTime(gain, t + span - Math.min(span / 2, tail))
    env.gain.linearRampToValueAtTime(0, t + span)
    src.connect(env).connect(output)
    src.start(t, offset)
    src.stop(t + span)
    return true
  }
}
