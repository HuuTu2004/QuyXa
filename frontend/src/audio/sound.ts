import {Samples, type Source} from './samples.ts'

export const rand = (min:number, max:number) => min + Math.random() * (max - min)
const clamp = (value:number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

interface Channel {
  mix: GainNode
  bed: GainNode
  reverb: ConvolverNode
  sources: Source[]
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
  private limiter!:DynamicsCompressorNode
  private air!:AudioBuffer
  private channel?:Channel
  get active(){ return this.channel }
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
        this.samples = new Samples(this.ctx)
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

  pause(value:boolean) {
    this.muted = value
    if (this.ready) this.smooth(this.scene.gain, value ? 0 : 1, .025)
  }

  smooth(param:AudioParam, value:number, lag = .08) {
    param.setTargetAtTime(value, this.ctx.currentTime, lag)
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
    this.limiter = ctx.createDynamicsCompressor()
    this.limiter.threshold.value = -13
    this.limiter.knee.value = 8
    this.limiter.ratio.value = 10
    this.limiter.attack.value = .002
    this.limiter.release.value = .18
    this.limiter.connect(this.master)
    this.scene = this.gain(this.limiter, this.paused ? 0 : 1)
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
    if(wet && this.channel)bus.connect(this.gain(this.channel.reverb,wet))
    return bus
  }

  loop(out:AudioNode, time = this.ctx.currentTime, buffer = this.air, duration?:number) {
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(out)
    source.start(time, buffer === this.air ? rand(0, 4) : 0)
    if (duration === undefined) this.channel?.sources.push(source)
    else source.stop(time + duration)
    return source
  }

  modulate(out:Destination, hz:number, amount:number, type:OscillatorType = 'sine') {
    const source = this.ctx.createOscillator()
    source.type = type
    source.frequency.value = hz
    source.connect(this.gain(out, amount))
    source.start(this.ctx.currentTime)
    this.channel?.sources.push(source)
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
      this.loop(node, t, this.air, length)
    } else {
      if(!noise)node.type = type
      node.connect(env)
      node.start(t)
      node.stop(t + length)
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
    this.layer(this.limiter, 0, .062, .138, 1800, 610, 'bandpass')
    this.layer(this.limiter, 0, .062, .043, 327, 142, 'triangle')
  }

  // The channel is the owner of long-running loops, even those still decoding.
  begin(wet: number): Channel {
    this.stop(.104)
    const mix = this.gain(this.scene, 0)
    const bed = this.gain(mix, 1)
    const reverb = this.ctx.createConvolver()
    reverb.normalize = false
    reverb.buffer = this.impulse
    reverb.connect(this.gain(bed, wet))
    this.smooth(mix.gain, .8, .04)
    this.channel = {mix, bed, reverb, sources: []}
    return this.channel
  }

  stop(fade = .009) {
    const channel = this.channel
    if (!channel) return
    this.channel = undefined
    this.smooth(channel.mix.gain, 0, fade)
    const end = this.ctx.currentTime + fade * 6
    for (const source of channel.sources) source.stop(end)
  }
}
