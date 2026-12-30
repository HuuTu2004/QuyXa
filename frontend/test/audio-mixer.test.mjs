import assert from 'node:assert/strict'
import {register} from 'node:module'
import test from 'node:test'

// Vite resolves the game's MP3 imports in production. These tests create no recordings.
register('data:text/javascript,' + encodeURIComponent(`
  export async function load(url, context, next) {
    if (url.endsWith('.mp3')) return {format: 'module', source: 'export default ""', shortCircuit: true}
    return next(url, context)
  }
`))
const {HorrorSound} = await import('../src/audio/sound.ts')

class Param {
  value = 1
  writes = []
  setTargetAtTime(value) { this.value = value; this.writes.push(value) }
}

class Node extends EventTarget {
  outputs = []
  connect(destination) { this.outputs.push(destination); return destination }
  disconnect() { this.outputs = [] }
}

class Source extends Node {
  offset = new Param()
  stops = []
  start(time) { this.started = time }
  stop(time) { this.stops.push(time) }
  end() { this.dispatchEvent(new Event('ended')) }
}

class Context {
  currentTime = 1
  sampleRate = 1000
  state = 'running'
  destination = new Node()
  releases = []
  createGain() { return Object.assign(new Node(), {gain: new Param()}) }
  createStereoPanner() { return Object.assign(new Node(), {pan: new Param()}) }
  createBiquadFilter() { return Object.assign(new Node(), {gain: new Param(), frequency: new Param(), Q: new Param()}) }
  createDynamicsCompressor() {
    const node = new Node()
    for (const key of ['threshold', 'knee', 'ratio', 'attack', 'release']) node[key] = new Param()
    return node
  }
  createConvolver() { return new Node() }
  createBufferSource() { return new Source() }
  createConstantSource() {
    const source = new Source()
    this.releases.push(source)
    return source
  }
  createBuffer(channels, length) {
    const data = Array.from({length: channels}, () => new Float32Array(length))
    return {getChannelData: channel => data[channel]}
  }
}

function start() {
  globalThis.AudioContext = Context
  globalThis.AudioParam = Param
  const sound = new HorrorSound()
  sound.start()
  assert.ok(sound.ready)
  return sound
}

test('ducks only the ambient bed until all audible voices end', () => {
  const sound = start()
  const channel = sound.begin(.5)
  const duck = channel.bed.outputs[0].outputs[0].gain
  const first = new Source(), second = new Source()
  sound.trackVoice(first)
  sound.trackVoice(second)
  assert.ok(duck.value < 1)
  assert.equal(channel.bed.gain.value, 1)
  assert.equal(channel.mix.gain.value, 1)
  first.end()
  assert.ok(duck.value < 1)
  sound.setMixLevels({dialogue: 0, ambience: 1, effects: 1})
  assert.equal(duck.value, 1)
  sound.setMixLevels({dialogue: 1, ambience: 1, effects: 1})
  assert.ok(duck.value < 1)
  second.end()
  assert.equal(duck.value, 1)
})

test('controls dry and room levels by category and releases both panner routes', () => {
  const sound = start()
  const channel = sound.begin(.7)
  const effect = sound.at(0, .5, channel.mix)
  const voice = sound.at(.3, .5, channel.voice)
  const effectSend = effect.outputs[1], voiceSend = voice.outputs[1]
  sound.setMixLevels({dialogue: 1, ambience: .35, effects: 0})
  assert.equal(channel.bed.outputs[0].gain.value, .35)
  assert.equal(channel.mix.gain.value, 0)
  assert.equal(effectSend.outputs[0].gain.value, 0)
  assert.equal(voiceSend.outputs[0].gain.value, 1)
  sound.releasePanner(voice)
  assert.deepEqual(voice.outputs, [])
  assert.deepEqual(voiceSend.outputs, [])
})

test('scene close stops owned loops without extending short sounds and detaches the mix', () => {
  const sound = start()
  const channel = sound.begin(.5)
  const fade = channel.mix.outputs[0]
  const loop = sound.loop(channel.bed)
  const short = sound.loop(channel.mix, 1, undefined, .03)
  sound.stop(.1)
  assert.equal(sound.active, undefined)
  assert.equal(loop.stops.at(-1), 1.6)
  assert.equal(short.stops.at(-1), 1.03)
  assert.equal(channel.sources.size, 0)
  assert.equal(fade.gain.value, 0)
  sound.ctx.releases[0].end()
  assert.deepEqual(loop.outputs, [])
  assert.deepEqual(short.outputs, [])
  assert.deepEqual(fade.outputs, [])
})
