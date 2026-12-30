import assert from 'node:assert/strict'
import test from 'node:test'
import {createRenderScale, selectWebGLContext} from '../src/core/renderQuality.ts'

function webgl(renderer, debug = true){
  return {
    RENDERER: 0x1f01,
    getExtension(name){
      assert.equal(name, 'WEBGL_debug_renderer_info')
      return debug ? {UNMASKED_RENDERER_WEBGL: 0x9246} : null
    },
    getParameter(parameter){
      if(parameter === 0x9246) return renderer
      assert.equal(parameter, this.RENDERER)
      return 'WebKit WebGL'
    }
  }
}

function canvasWith(...contexts){
  const requests = []
  const canvas = {
    getContext(type, attributes){
      assert.equal(type, 'webgl2')
      requests.push(attributes)
      return contexts.shift() ?? null
    }
  }
  return {canvas, requests}
}

test('prefers accelerated WebGL2 and accepts a privacy-masked adapter', () => {
  for(const gl of [webgl('ANGLE (Intel, Intel Iris Xe Graphics)'), webgl('', false)]){
    const {canvas, requests} = canvasWith(gl)
    assert.deepEqual(selectWebGLContext(canvas), {gl, software: false})
    assert.equal(requests.length, 1)
    assert.equal(requests[0].powerPreference, 'high-performance')
    assert.equal(requests[0].failIfMajorPerformanceCaveat, true)
  }
})

test('uses software quality when only the permissive context is available', () => {
  const gl = webgl('', false)
  const {canvas, requests} = canvasWith(null, gl)
  assert.deepEqual(selectWebGLContext(canvas), {gl, software: true})
  assert.deepEqual(requests.map(({failIfMajorPerformanceCaveat}) => !!failIfMajorPerformanceCaveat), [true, false])
  assert.ok(requests.every(({powerPreference}) => powerPreference === 'high-performance'))
})

test('keeps hardware quality when the permissive context identifies a GPU', () => {
  const gl = webgl('ANGLE (AMD, AMD Radeon 780M Graphics)')
  const {canvas} = canvasWith(null, gl)
  assert.deepEqual(selectWebGLContext(canvas), {gl, software: false})
})

test('recognizes common software adapters even when the strict request succeeds', () => {
  for(const name of ['ANGLE (Google, Vulkan 1.3 (SwiftShader Device))', 'llvmpipe (LLVM 16.0.6, 256 bits)']){
    const gl = webgl(name)
    const {canvas} = canvasWith(gl)
    assert.deepEqual(selectWebGLContext(canvas), {gl, software: true}, name)
  }
})

test('reports unavailable WebGL2 only after both requests fail', () => {
  const {canvas, requests} = canvasWith(null, null)
  assert.throws(() => selectWebGLContext(canvas), /WebGL 2 unavailable/)
  assert.equal(requests.length, 2)
})

function sample(controller, ms, frames){
  for(let frame = 0; frame < frames; frame++){
    assert.equal(controller.sample(ms), controller.scale)
  }
  return controller.scale
}

test('adapts to sustained slow frames and recovers after stable windows', () => {
  const controller = createRenderScale(false)
  assert.equal(controller.scale, 1)
  assert.equal(sample(controller, 90, 1), 1)
  assert.equal(sample(controller, 1000 / 60, 120), 1)
  assert.ok(sample(controller, 1000 / 30, 120) < 1)
  assert.equal(controller.detailReduced, true)
  const slow = controller.scale
  assert.equal(sample(controller, 12, 1), slow)
  assert.ok(sample(controller, 12, 1200) > slow)
  assert.equal(sample(controller, 12, 16000), 1)
  assert.equal(controller.detailReduced, false)
})

test('stable 60 Hz keeps full detail while repeated missed refreshes lower quality', () => {
  for(const software of [false, true]){
    const controller = createRenderScale(software)
    for(let frame = 0; frame < 300; frame++) controller.sample(frame % 2 ? 16.6 : 16.8)
    assert.equal(controller.scale, 1)
    assert.equal(controller.detailReduced, false)
    for(let frame = 0; frame < 240; frame++) controller.sample(frame % 3 ? 16.7 : 33.3)
    assert.ok(controller.scale < 1)
  }
})

test('lowers quality when a steady cadence stays below 60 FPS', () => {
  for(const software of [false, true]){
    const controller = createRenderScale(software)
    assert.ok(sample(controller, 18, 120) < 1)
    assert.equal(controller.detailReduced, true)
  }
})

test('reacts when missed refreshes recur across sampling windows', () => {
  const controller = createRenderScale(true)
  for(let frame = 0; frame < 500; frame++) controller.sample(frame % 45 === 44 ? 33.3 : 16.7)
  assert.ok(controller.scale < 1)
})

test('repeated long frames lower quality without requiring a minimum frame rate', () => {
  const controller = createRenderScale(true)
  assert.equal(sample(controller, 300, 1), 1)
  assert.ok(sample(controller, 300, 24) < 1)
})

test('bounds quality independently for software and hardware and resets state', () => {
  for(const [software, minimum] of [[false, .38], [true, .22]]){
    const controller = createRenderScale(software)
    for(const invalid of [NaN, Infinity, -1]) assert.equal(sample(controller, invalid, 120), 1)
    assert.equal(sample(controller, 80, 1200), minimum)
    controller.reset()
    assert.equal(controller.scale, 1)
    assert.equal(controller.detailReduced, false)
    assert.equal(sample(controller, 1000 / 60, 120), 1)
  }
})
