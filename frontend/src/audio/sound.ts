import {Samples, type Source} from './samples.ts'

export const rand = (min:number, max:number) => min + Math.random() * (max - min)
const clamp = (value:number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

interface Channel {
  mix: GainNode
  bed: GainNode
  voice: GainNode
  sources: Set<Source>
}

type MixLevels = {dialogue:number; ambience:number; effects:number}
const buses = ['dialogue', 'ambience', 'effects'] as const
type Buses = Record<keyof MixLevels, GainNode>
interface SceneChannel extends Channel {
  fade: GainNode
  duck: GainNode
  reverb: ConvolverNode
  levels: Buses
  sends: Buses
  voices: Set<AudioBufferSourceNode>
}

type Destination = AudioNode | AudioParam
type Tone = OscillatorType | 'lowpass' | 'bandpass'
export class HorrorSound {
  private volume=.8
  private muted=true
  get paused(){return this.muted}
  private disabled=false
  private side=1
  private context?:AudioContext
  private master!:GainNode
  private scene!:GainNode
  private ui!:GainNode
  private air!:AudioBuffer
  private channel?:SceneChannel
  private levels:MixLevels={dialogue:1,ambience:1,effects:1}
  private targets=new WeakMap<AudioParam,{value:number;lag:number}>()
  private roomSends=new WeakMap<StereoPannerNode,GainNode>()
  get active():Channel|undefined{ return this.channel }
  private impulse!:AudioBuffer
  samples!:Samples
  get ready(){return !!this.context}
  get ctx(){
    if(!this.context)throw new Error('Audio not started')
    return this.context
  }

  start() {
    const Context = globalThis.AudioContext
    if (!Context || this.disabled) return
    try {
      if (!this.context || this.ctx.state === 'closed') {
        this.context = new Context()
        this.samples = new Samples(this.ctx, (source,end,dispose) => this.track(source,end,dispose))
        this.build()
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
    } catch {
      this.context?.close().catch(() => {})
      this.context = undefined
      this.disabled = true
    }
  }

  setVolume(value:number) {
    this.volume = clamp(value)
    if (this.ready) this.smooth(this.master.gain, this.volume, .012)
  }

  setMixLevels(levels:MixLevels) {
    for (const bus of buses) this.levels[bus] = clamp(levels[bus])
    if (this.ready) this.smooth(this.ui.gain, .68 * this.levels.effects, .025)
    const channel = this.channel
    if (!channel) return
    for (const bus of buses) {
      this.smooth(channel.levels[bus].gain, this.levels[bus], .025)
      this.smooth(channel.sends[bus].gain, this.levels[bus], .025)
    }
    this.updateDuck(channel)
  }

  pause(value:boolean) {
    if (value === this.muted) return
    this.muted = value
    if (this.ready) this.smooth(this.scene.gain, value ? 0 : 1, .025)
  }

  smooth(param:AudioParam, value:number, lag = .08) {
    const previous = this.targets.get(param)
    if (previous?.lag === lag && (previous.value === value ||
      (value !== 0 && previous.value !== 0 && Math.abs(previous.value - value) < Math.max(.001, .0015 * Math.abs(value))))) return
    param.setTargetAtTime(value, this.ctx.currentTime, lag)
    this.targets.set(param, {value, lag})
  }

  gain(out:Destination, value:number) {
    const node = this.ctx.createGain()
    node.gain.value = value
    if(out instanceof AudioParam)node.connect(out)
    else node.connect(out)
    return node
  }

  filter(out:AudioNode, type:BiquadFilterType, freq:number, q:number) {
    const node = this.ctx.createBiquadFilter()
    node.type = type
    node.frequency.value = freq
    node.Q.value = q
    node.connect(out)
    return node
  }

  private build() {
    const ctx = this.ctx
    this.master = this.gain(ctx.destination, this.volume)
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.knee.value = 8
    limiter.ratio.value = 12
    limiter.attack.value = .002
    limiter.release.value = .15
    limiter.connect(this.master)
    this.scene = this.gain(this.filter(limiter, 'highpass', 28, .707), this.paused ? 0 : 1)
    this.ui = this.gain(limiter, .68 * this.levels.effects)
    this.channel = undefined

    const rate = ctx.sampleRate
    this.air = ctx.createBuffer(1, rate * 4, rate)
    const samples = this.air.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = rand(-1, 1)

    // Early wall reflections followed by a diffuse, progressively duller tail.
    const impulse = ctx.createBuffer(2, rate * 1.9, rate)
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch)
      let last = 0
      for (let i = Math.floor(rate * .022); i < data.length; i++) {
        const t = i / rate
        last += (rand(-1, 1) - last) * (.43 - .17 * t)
        data[i] = last * .035 * Math.exp(-3.9 * t) * Math.sqrt(44100 / rate)
      }
      for (const t of [.024, .047, .072, .103]) {
        data[Math.floor(rate * (t + rand(-.005, .005)))] += .38 * Math.exp(-12 * t)
      }
    }
    this.impulse = impulse
  }

  at(pan:number, wet:number, output:AudioNode=this.scene){
    const bus=this.ctx.createStereoPanner()
    bus.pan.value=clamp(pan,-1,1)
    bus.connect(output)
    const channel = this.channel
    if (wet && channel) {
      const category = output === channel.voice ? 'dialogue' : output === channel.bed ? 'ambience' : 'effects'
      const send = this.gain(channel.sends[category], wet * (category === 'dialogue' ? .62 : 1))
      bus.connect(send)
      this.roomSends.set(bus, send)
    }
    return bus
  }

  releasePanner(panner:StereoPannerNode) {
    panner.disconnect()
    this.roomSends.get(panner)?.disconnect()
    this.roomSends.delete(panner)
  }

  private track(source:AudioScheduledSourceNode, endsAt=Infinity, disconnect=()=>source.disconnect()) {
    const channel = this.channel
    let disposed = false
    const tracked = {
      stop: (time:number) => source.stop(Math.min(time, endsAt)),
      dispose() {
        if (disposed) return
        disposed = true
        channel?.sources.delete(tracked)
        disconnect()
      }
    }
    channel?.sources.add(tracked)
    source.addEventListener('ended', tracked.dispose, {once:true})
  }

  private updateDuck(channel:SceneChannel) {
    const playing = channel.voices.size > 0 && this.levels.dialogue > 0
    this.smooth(channel.duck.gain, playing ? .61 : 1, playing ? .035 : .22)
  }

  trackVoice(source:AudioBufferSourceNode, endsAt=Infinity, disconnect=()=>source.disconnect()) {
    const channel = this.channel
    if (!channel || channel.voices.has(source)) return
    channel.voices.add(source)
    this.updateDuck(channel)
    const release = () => {
      if (channel.voices.delete(source) && this.channel === channel) this.updateDuck(channel)
    }
    this.track(source, endsAt, () => {disconnect();release()})
    return release
  }

  private noise(out:AudioNode, time:number, buffer:AudioBuffer, duration?:number, cleanup?:()=>void) {
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(out)
    source.start(time, buffer === this.air ? rand(0, 4) : 0)
    const end = duration === undefined ? Infinity : time + duration
    if (Number.isFinite(end)) source.stop(end)
    this.track(source, end, () => {source.disconnect();cleanup?.()})
    return source
  }

  loop(out:AudioNode, time = this.ctx.currentTime, buffer = this.air, duration?:number) {
    return this.noise(out, time, buffer, duration)
  }

  modulate(out:Destination, hz:number, amount:number, type:OscillatorType = 'sine') {
    const source = this.ctx.createOscillator()
    source.type = type
    source.frequency.value = hz
    const level = this.gain(out, amount)
    source.connect(level)
    source.start(this.ctx.currentTime)
    this.track(source, Infinity, () => {source.disconnect();level.disconnect()})
    return source
  }

  // A filtered noise burst or a pitched resonator with the same envelope.
  layer(out:AudioNode, delay:number, length:number, level:number, from:number, to:number, type:Tone, attack = .003, hold = 0, q = 1) {
    const t = this.ctx.currentTime + delay
    const env = this.gain(out, 0)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(level, t + attack)
    if (hold) env.gain.linearRampToValueAtTime(.8 * level, t + attack + hold)
    env.gain.exponentialRampToValueAtTime(.00001, t + length)
    const noise = type === 'bandpass' || type === 'lowpass'
    const node = noise ? this.filter(env, type, from, q) : this.ctx.createOscillator()
    node.frequency.setValueAtTime(from, t)
    node.frequency.exponentialRampToValueAtTime(to, t + length)
    if (node instanceof BiquadFilterNode) {
      this.noise(node, t, this.air, length, () => {node.disconnect();env.disconnect()})
    } else {
      if(!noise)node.type = type
      node.connect(env)
      node.start(t)
      node.stop(t + length)
      this.track(node, t + length, () => {node.disconnect();env.disconnect()})
    }
    return node
  }

  knock(out:AudioNode, t:number, level:number, pitch = 1) {
    this.layer(out, t, .38, level, 135 * pitch, 69 * pitch, 'sine')
    this.layer(out, t, .15, level * 1.8, 900 * pitch, 340 * pitch, 'bandpass')
    this.layer(out, t, .26, level * 2, 230 * pitch, 155 * pitch, 'lowpass')
  }

  metal(out:AudioNode, t:number, level:number, pitch = 1) {
    this.layer(out, t, .09, level * 2, 3100 * pitch, 960 * pitch, 'bandpass')
    for (const f of [543, 873, 1458, 2716]) {
      const hz = f * pitch * rand(.99, 1.01)
      this.layer(out, t, rand(.38, .95), level * 91 / f, hz, hz * .994, 'sine')
    }
  }

  footstep(speed:number, floor:'stone'|'gravel'|'metal'|'wood' = 'stone') {
    if (!this.channel || this.paused) return
    this.side *= -1
    const out = this.at(this.side * .14, .35, this.channel?.mix)
    const level = .074 + speed * .079
    const pitch = rand(.89, 1.14)
    this.layer(out, 0, .22, level, 116 * pitch, 45, 'sine', .003, .014)
    this.layer(out, 0, .18, level * 3.1, 730 * pitch, 140, 'lowpass', .003, .011)
    this.layer(out, .041, .18, level * 2.5, 410, 220, 'bandpass', .01, .018)
    this.layer(out, .075, .24, level * rand(.3, .67), 1960, 900, 'bandpass', .032, .017)
    if (floor === 'gravel') {
      for (let i = 0; i < 5; i++) {
        this.layer(out, rand(.02,.136), .15, level * .54, rand(2300, 5040), 1070, 'bandpass', .009)
      }
      this.layer(out, .09, .15, level * .13, 370 * pitch, 960 * pitch, 'sine')
    } else if (floor === 'metal') {
      this.metal(out, .014, level * .23, .39 * pitch)
      this.layer(out, 0, .38, level*.34, 173*pitch, 118, 'triangle')
    } else if (floor === 'wood' && Math.random() < .54) {
      this.layer(out, .1, .4, level*.12, 283*pitch, 159, 'triangle', .07)
    }
  }

  breathe(out:AudioNode, t:number, level:number, scale:number) {
    this.layer(out, t, .68 * scale, level, 540, 1340, 'bandpass', .17 * scale, .05 * scale, 2)
    this.layer(out, t, .51 * scale, level * .24, 1300, 3250, 'bandpass', .17 * scale)
    this.layer(out, t + .48 * scale, .87 * scale, level * 1.2, 950, 365, 'bandpass', .09 * scale, .09 * scale, 1.7)
  }


  click() {
    if (!this.ready) return
    this.layer(this.ui, 0, .062, .138, 1800, 610, 'bandpass')
    this.layer(this.ui, 0, .062, .043, 327, 142, 'triangle')
  }

  // One fade per scene keeps dry sound, dialogue and room reflections in sync.
  begin(wet: number): Channel {
    this.stop(.104)
    const ctx = this.ctx
    const fade = this.gain(this.scene, 0)
    const duck = this.gain(fade, 1)
    const levels = {
      dialogue: this.gain(fade, this.levels.dialogue),
      ambience: this.gain(duck, this.levels.ambience),
      effects: this.gain(fade, this.levels.effects)
    }
    const bed = this.gain(levels.ambience, 1)
    const voiceCompressor = ctx.createDynamicsCompressor()
    voiceCompressor.threshold.value = -21
    voiceCompressor.knee.value = 10
    voiceCompressor.ratio.value = 2.15
    voiceCompressor.attack.value = .009
    voiceCompressor.release.value = .115
    voiceCompressor.connect(levels.dialogue)
    const presence = this.filter(voiceCompressor, 'peaking', 2450, .95)
    presence.gain.value = 1.8
    const voice = this.gain(this.filter(presence, 'highpass', 86, .707), 1)
    const reverb = ctx.createConvolver()
    reverb.normalize = false
    reverb.buffer = this.impulse
    reverb.connect(this.gain(fade, Math.min(.74, .73 * wet)))
    const sends = {
      dialogue: this.gain(reverb, this.levels.dialogue),
      ambience: this.gain(reverb, this.levels.ambience),
      effects: this.gain(reverb, this.levels.effects)
    }
    this.smooth(fade.gain, .8, .04)
    this.channel = {mix:levels.effects, bed, voice, reverb, sources:new Set(), fade, duck, levels, sends, voices:new Set()}
    return this.channel
  }

  stop(fade = .009) {
    const channel = this.channel
    if (!channel) return
    this.channel = undefined
    const ctx = this.ctx
    const now = ctx.currentTime
    this.smooth(channel.fade.gain, 0, fade)
    const end = now + fade * 6
    const sources = [...channel.sources]
    for (const source of sources) source.stop(end)
    channel.sources.clear()
    const release = ctx.createConstantSource()
    release.offset.value = 0
    release.connect(channel.fade)
    release.addEventListener('ended', () => {
      // A disconnected browser graph can stop dispatching individual ended events.
      for (const source of sources) source.dispose?.()
      release.disconnect()
      channel.fade.disconnect()
      channel.reverb.disconnect()
    }, {once:true})
    release.start(now)
    release.stop(end)
  }
}
