import assert from 'node:assert/strict'
import test from 'node:test'
import {loopBuffer} from '../src/audio/loop.ts'

function buffer(sampleRate, channels){
  return {
    sampleRate,
    length: channels[0].length,
    numberOfChannels: channels.length,
    getChannelData(channel){return channels[channel]}
  }
}

const context = {
  createBuffer(channelCount, length, sampleRate){
    return buffer(sampleRate, Array.from({length: channelCount}, () => new Float32Array(length)))
  }
}

test('builds a frame-aligned stereo loop without altering the original recording', () => {
  const channels = [
    Float32Array.of(0, .125, .25, .375, .5, .625, .5, .375, .25, .125),
    Float32Array.of(0, -.125, -.25, -.375, -.5, -.625, -.5, -.375, -.25, -.125)
  ]
  const original = channels.map(data => data.slice())
  const recording = buffer(10, channels)
  const loop = loopBuffer(context, recording, .28)

  assert.equal(loop.sampleRate, recording.sampleRate)
  assert.equal(loop.numberOfChannels, recording.numberOfChannels)
  assert.equal(loop.length, 7)
  for(let channel = 0; channel < original.length; channel++){
    const source = original[channel]
    const output = loop.getChannelData(channel)
    assert.equal(output[0], source[7])
    assert.ok(Math.abs(output[1] - (source[1] + source[8]) / Math.SQRT2) < 1e-6)
    assert.deepEqual(output.subarray(2), source.subarray(2, 7))
    assert.deepEqual(recording.getChannelData(channel), source)
  }
})

test('bounds the overlap for short decodes and preserves clips too short to crossfade', () => {
  const brief = buffer(10, [Float32Array.of(.25, .5, .75)])
  assert.equal(loopBuffer(context, brief, 1), brief)

  const recording = buffer(10, [Float32Array.of(.125, .25, .375, .5, .625)])
  const loop = loopBuffer(context, recording, 1)
  assert.deepEqual(loop.getChannelData(0), Float32Array.of(.5, .25, .375))
})
