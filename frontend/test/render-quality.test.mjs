import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createRenderScale, selectWebGLContext, WebGLUnavailableError} from '../src/core/renderQuality.ts'
import {softwareLighting} from '../src/graphics/softwareLighting.ts'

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

test('recognizes common software adapters even when the strict request succeeds', () => {
  for(const name of ['ANGLE (Google, Vulkan 1.3 (SwiftShader Device))', 'llvmpipe (LLVM 16.0.6, 256 bits)']){
    const gl = webgl(name)
    const {canvas} = canvasWith(gl)
    assert.deepEqual(selectWebGLContext(canvas), {gl, software: true}, name)
  }
})

test('reports unavailable WebGL2 without making a permissive request', () => {
  const {canvas, requests} = canvasWith(null, webgl('SwiftShader'))
  assert.throws(() => selectWebGLContext(canvas), WebGLUnavailableError)
  assert.equal(requests.length, 1)
})

test('reports a browser context creation error with its cause', () => {
  const cause = new DOMException('Context blocked', 'SecurityError')
  const canvas = {getContext() { throw cause }}
  assert.throws(() => selectWebGLContext(canvas), {name: 'WebGLUnavailableError', cause})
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

test('lowers GPU resolution in the first slow window when no effect can be reduced', () => {
  const controller = createRenderScale(false, false)
  const withEffects = createRenderScale(false)
  assert.equal(sample(controller, 18, 27), 1)
  assert.ok(sample(controller, 18, 1) < 1)
  assert.equal(sample(withEffects, 18, 28), 1)
  assert.equal(withEffects.detailReduced, true)
})

test('reacts when missed refreshes recur across sampling windows', () => {
  const controller = createRenderScale(true)
  for(let frame = 0; frame < 500; frame++) controller.sample(frame % 45 === 44 ? 33.3 : 16.7)
  assert.ok(controller.scale < 1)
})

test('uses CPU draw time to restore sharpness on a 60 Hz display', () => {
  const fast = createRenderScale(true)
  const busy = createRenderScale(true)
  fast.reset(.6)
  busy.reset(.6)
  for(let frame=0;frame<100;frame++){
    fast.sample(1000/60,10)
    busy.sample(1000/60,14)
  }
  assert.ok(fast.scale > busy.scale)
  assert.equal(busy.scale,.6)
})

test('backs out a sharpness probe to the previous stable scale', () => {
  const controller = createRenderScale(true)
  controller.reset(.34)
  for(let frame=0; frame<360 && controller.scale===.34; frame++) controller.sample(16.7)
  assert.ok(controller.scale > .34)
  assert.equal(sample(controller, 33.3, 16), .34)
  assert.equal(sample(controller, 16.7, 270), .34)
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

test('software lighting densifies a broad flat surface while preserving its bounds and texture', () => {
  const scene = new T.Scene()
  const map = new T.Texture()
  const material = new T.MeshPhongMaterial({map, specular: 0x595453})
  const geometry = new T.PlaneGeometry(12, 8)
  const originalUv = geometry.attributes.uv.array.slice()
  const floor = new T.Mesh(geometry, material)
  const prop = new T.Mesh(new T.BoxGeometry(.5, .5, .5), material)
  scene.add(floor, prop)
  geometry.computeBoundingBox()

  softwareLighting(scene)

  assert.ok(floor.geometry.index.count > geometry.index.count)
  assert.deepEqual(floor.geometry.attributes.uv.array.slice(0, originalUv.length), originalUv)
  floor.geometry.computeBoundingBox()
  assert.ok(floor.geometry.boundingBox.equals(geometry.boundingBox))
  assert.equal(floor.material.map, map)
  assert.ok(floor.material.specular.equals(material.specular))
  assert.equal(prop.material, material)
  assert.notEqual(floor.material.customProgramCacheKey(), prop.material.customProgramCacheKey())
})

test('software lighting keeps shared actor atlas materials local to the scene', () => {
  const scene = new T.Scene()
  const map = new T.Texture()
  const shared = new T.MeshPhongMaterial({map, emissiveMap: map, vertexColors: true})
  shared.onBeforeCompile = shader => { shader.vertexShader += '\n// custom joints' }
  shared.customProgramCacheKey = () => 'custom-joints'
  const originalKey = shared.customProgramCacheKey()
  const figure = new T.Mesh(new T.BoxGeometry(), [shared, shared])
  scene.add(figure)

  softwareLighting(scene)

  assert.notEqual(figure.material[0], shared)
  assert.equal(figure.material[0], figure.material[1])
  assert.equal(figure.material[0].map, map)
  assert.equal(figure.material[0].emissiveMap, map)
  assert.ok(figure.material[0].vertexColors)
  assert.equal(shared.customProgramCacheKey(), originalKey)
  const shader = {vertexShader: '', fragmentShader: ''}
  figure.material[0].onBeforeCompile(shader)
  assert.match(shader.vertexShader, /custom joints/)
  assert.notEqual(figure.material[0].customProgramCacheKey(), originalKey)
  assert.match(figure.material[0].customProgramCacheKey(), /custom-joints/)
})
