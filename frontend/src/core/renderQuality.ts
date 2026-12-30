const softwareRenderer = /swiftshader|llvmpipe|softpipe|lavapipe|software|microsoft basic render|\bwarp\b/i

export class WebGLUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('WebGL 2 unavailable', options)
    this.name = 'WebGLUnavailableError'
  }
}

export function selectWebGLContext(canvas: Pick<HTMLCanvasElement, 'getContext'>) {
  let gl: WebGL2RenderingContext | null
  try {
    gl = canvas.getContext('webgl2', {
      alpha: false, antialias: false,
      powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true
    })
  } catch (cause) {
    throw new WebGLUnavailableError({cause})
  }
  if (!gl) throw new WebGLUnavailableError()

  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const unmasked = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null
  const software = softwareRenderer.test(unmasked || gl.getParameter(gl.RENDERER))
  return {gl, software}
}

export function createRenderScale(software: boolean) {
  const normalFloor = software ? .26 : .38
  const minimum = software ? .22 : normalFloor
  const targetMs = 1000 / 60
  const deadlineMs = targetMs + .25
  const lateMs = targetMs * 1.12
  let scale = 1
  let detailReduced = false
  let elapsed = 0, frames = 0, overBudget = 0, late = 0
  let measuredWork = 0, workWithHeadroom = 0
  let recentMisses = 0, stableWindows = 0
  let probeFrom: number | undefined
  let probeWindows = 0, recoveryDelay = 0

  function clearWindow() {
    elapsed = frames = overBudget = late = 0
    measuredWork = workWithHeadroom = 0
  }

  return {
    get scale() { return scale },
    get detailReduced() { return detailReduced },
    reset(initialScale = 1) {
      scale = Math.max(minimum, Math.min(1, initialScale))
      detailReduced = false
      recentMisses = stableWindows = 0
      probeFrom = undefined
      probeWindows = recoveryDelay = 0
      clearWindow()
    },
    sample(ms: number, workMs?: number) {
      if (!Number.isFinite(ms) || ms <= 0) return scale
      // Count long frames without letting one stall represent a whole window.
      elapsed += Math.min(ms, 125)
      frames++
      if (ms > deadlineMs) overBudget++
      if (ms > lateMs) late++
      if (workMs !== undefined && Number.isFinite(workMs) && workMs > 0) {
        measuredWork++
        // Keep room for scene updates and browser presentation before probing.
        if (workMs <= targetMs * .72) workWithHeadroom++
      }
      if (elapsed < 500 || frames < 4) return scale

      const mean = elapsed / frames
      // Accumulate spaced-out misses while letting isolated stalls decay.
      recentMisses = recentMisses * .8 + (mean > deadlineMs ? late : 0)
      const missedRefreshes = late >= Math.max(2, frames * .05) && mean > targetMs
      const slowCadence = overBudget >= frames * .6 && mean > deadlineMs
      if (missedRefreshes || slowCadence || recentMisses >= 2.2) {
        // Give software effects a window to recover. On GPU, sustained slow
        // cadence needs a resolution step even where there are no effects to cut.
        if (probeFrom !== undefined) {
          scale = probeFrom
          probeFrom = undefined
          recoveryDelay = 12
        } else if (detailReduced || (!software && slowCadence)) {
          const step = Math.max(.68, Math.min(.94, Math.sqrt(targetMs / mean)))
          // On the smallest buffers, take finer steps to retain readable detail.
          scale = scale > normalFloor ? Math.max(normalFloor, scale * step) : Math.max(minimum, scale * .94)
        }
        detailReduced = true
        recentMisses = stableWindows = 0
      } else {
        stableWindows = late === 0 && mean <= deadlineMs ? stableWindows + 1 : 0
        if (probeFrom !== undefined && ++probeWindows >= 3) probeFrom = undefined
        if (recoveryDelay > 0) recoveryDelay--
        // At 60 Hz, RAF measures the refresh period even when CPU drawing
        // finishes early. For the synchronous CPU renderer use its work time.
        const cpuHeadroom = measuredWork >= frames * .9 && workWithHeadroom >= measuredWork * .9
        const hasHeadroom = cpuHeadroom || mean < targetMs * .85
        // Probe slowly once the browser has held its cadence for several seconds.
        if (probeFrom === undefined && recoveryDelay === 0 && stableWindows >= (hasHeadroom ? 3 : 9)) {
          if (scale < 1) {
            probeFrom = scale
            probeWindows = 0
            scale = Math.min(1, hasHeadroom ? scale * 1.12 : scale + .035)
          } else detailReduced = false
          stableWindows = 0
        }
      }
      clearWindow()
      return scale
    }
  }
}
