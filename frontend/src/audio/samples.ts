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
import {loopBuffer} from './loop.ts'

const clips = {introVi, estateVi, keeper, horn, veil, rain, breath, wail, pursuit, engine, claws, throat, glass, wood, slam, rise}
export type Clip = keyof typeof clips
export type Playback = {gain?:number; rate?:number; offset?:number; length?:number; delay?:number; fade?:number; tail?:number}
export type Source = {stop(time:number):void; dispose?():void}
const seams = {veil: 2.3, rain: 1.2, engine: 1.6}
type BedClip = keyof typeof seams

async function decode(ctx:AudioContext, url:string) {
  if (url.startsWith('data:')) {
    // file:// build, independent of fetch and network access.
    const encoded = atob(url.slice(url.indexOf(',') + 1))
    const bytes = new Uint8Array(encoded.length)
    for (let i = 0; i < bytes.length; i++) bytes[i] = encoded.charCodeAt(i)
    return ctx.decodeAudioData(bytes.buffer)
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error('Sound unavailable')
  return ctx.decodeAudioData(await response.arrayBuffer())
}

// Each clip decodes independently. A slow download must never hold up a player
// action, fire a late jump scare, or make the synthesised sound effects fail.
export class Samples {
  private readonly ctx:AudioContext
  private readonly track?: (source:AudioBufferSourceNode, end:number, dispose:()=>void)=>void
  private readonly loops:Partial<Record<BedClip,AudioBuffer>>={}
  readonly buffers:Partial<Record<Clip,AudioBuffer>>={}
  private readonly loading:Partial<Record<Clip,Promise<AudioBuffer|null>>>={}
  constructor(ctx:AudioContext, track?: (source:AudioBufferSourceNode, end:number, dispose:()=>void)=>void) {
    this.ctx = ctx
    this.track = track
  }

  preload(keys:readonly Clip[]) {
    for (const key of keys) this.load(key)
  }

  private load(key:Clip) {
    const buffer = this.buffers[key]
    if (buffer) return Promise.resolve(buffer)
    return this.loading[key] ??= decode(this.ctx, clips[key]).then(buffer => {
      this.buffers[key] = buffer
      return buffer
    }, () => null).finally(() => {
      delete this.loading[key]
    })
  }

  // A pending loop belongs to its scene even while it is still decoding.
  bed(key:BedClip, output:AudioNode, {gain, rate = 1, offset = 0}:{gain:number;rate?:number;offset?:number}, sources:Set<Source>) {
    const {ctx} = this
    const level = ctx.createGain()
    level.gain.value = gain
    const src = ctx.createBufferSource()
    src.playbackRate.value = rate
    src.loop = true
    const start = ctx.currentTime
    let fade:GainNode|undefined, started = false, stopped = false, disposed = false
    const owner:Source = {
      stop(time) {
        if (stopped) return
        stopped = true
        if (started && ctx.state !== 'closed') src.stop(time)
        else disconnect()
      },
      dispose: disconnect
    }
    function disconnect() {
      if (disposed) return
      disposed = stopped = true
      sources.delete(owner)
      src.removeEventListener('ended', disconnect)
      src.disconnect()
      fade?.disconnect()
      level.disconnect()
    }
    sources.add(owner)
    src.addEventListener('ended', disconnect, {once:true})
    this.load(key).then(recording => {
      if (stopped) return
      if (!recording || ctx.state === 'closed') return disconnect()
      const buffer = this.loops[key] ??= loopBuffer(ctx, recording, seams[key])
      src.buffer = buffer
      const now = ctx.currentTime
      fade = ctx.createGain()
      fade.gain.setValueAtTime(0, now)
      fade.gain.linearRampToValueAtTime(1, now + .31)
      src.connect(fade).connect(level).connect(output)
      const position = (offset + (now - start) * rate) % buffer.duration
      src.start(now, position < 0 ? position + buffer.duration : position)
      started = true
    }).catch(disconnect)
    return {level: level.gain, rate: src.playbackRate}
  }

  // Offsets and lengths are in recording seconds, delays in game seconds.
  play(key:Clip, output:AudioNode, {gain = 1, rate = 1, offset = 0, length = Infinity, delay = 0, fade = .004, tail = .06}:Playback = {}) {
    const buffer = this.buffers[key]
    const {ctx} = this
    if (!buffer || ctx.state === 'closed' || offset < 0 || offset >= buffer.duration || rate <= 0) return false
    const duration = Math.min(buffer.duration - offset, length)
    const span = duration / rate
    if (!(span > 0) || !Number.isFinite(span)) return false
    const src = ctx.createBufferSource()
    const env = ctx.createGain()
    const t = ctx.currentTime + delay
    src.buffer = buffer
    src.playbackRate.value = rate
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(gain, t + Math.min(span / 3, fade))
    env.gain.setValueAtTime(gain, t + span - Math.min(span / 2, tail))
    env.gain.linearRampToValueAtTime(0, t + span)
    src.connect(env).connect(output)
    let disposed = false
    function disconnect() {
      if (disposed) return
      disposed = true
      src.removeEventListener('ended', disconnect)
      src.disconnect()
      env.disconnect()
    }
    src.addEventListener('ended', disconnect, {once:true})
    src.start(t, offset, duration)
    this.track?.(src, t + span, disconnect)
    return true
  }
}
