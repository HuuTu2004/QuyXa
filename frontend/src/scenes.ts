import type {HorrorSound} from './audio/sound.ts'
import type {Controls} from './core/controls.ts'
import {selectWebGLContext,WebGLUnavailableError} from './core/renderQuality.ts'
import type {Screen} from './core/screen.ts'
import type {Settings} from './ui/preferences.ts'

export interface GameScene {
  update(dtSeconds: number, controls: Controls): void
  turn(yaw: number, pitch: number): void
  dispose(): void
  use?(): void
  action?(key: string): void
  suspend?(): void
  pointerLock?(locked: boolean): void
  readonly pause?: {title: string; description: string; leave: string}
}

export interface SceneContext {
  screen: Screen
  name: string
  settings: Settings
  audio: HorrorSound
  online: boolean
  go(id: SceneId): void
}

interface Entry {
  title: string
  touch: string
  captureMouse: boolean
  load(): Promise<{createScene(context: SceneContext): GameScene}>
}

// Only metadata and import functions belong here. Scenes own their assets and UI.
export const scenes = {
  prologue: {
    title: '', touch: 'storyTouch', captureMouse: true,
    load: () => import('./intro/firstPerson.ts')
  },
  hall: {
    title: 'Quỷ Xá', touch: 'hallTouch', captureMouse: false,
    load: () => import('./lobby/hall.ts')
  },
  estate: {
    title: 'Huyết Môn I · Khu biệt thự không người', touch: 'estateTouch', captureMouse: true,
    load: () => import('./estate/scene.ts')
  },
  reunited: {
    title: 'Trở về Quỷ Xá', touch: 'hallTouch', captureMouse: false,
    load: async () => ({createScene: (await import('./lobby/hall.ts')).returnTogether})
  },
  returned: {
    title: 'Trở về Quỷ Xá', touch: 'hallTouch', captureMouse: false,
    load: async () => ({createScene: (await import('./lobby/hall.ts')).returnToHall})
  }
} satisfies Record<string, Entry>

export type SceneId = keyof typeof scenes

// One screen per page, one scene at a time. An import may finish after pagehide
// or a later transition. Never let that import mount a scene or reopen a socket.
export function createSceneHost(canvas: HTMLCanvasElement, shared: Omit<SceneContext, 'screen' | 'name'>) {
  let screen: Promise<Screen> | undefined
  let current: GameScene | undefined
  let generation = 0

  function close() {
    generation++
    const previous = current
    current = undefined
    try {
      previous?.dispose()
    } finally {
      shared.audio.stop()
    }
  }

  function openScreen() {
    return screen??=(async()=>{
      let context
      try{
        context=selectWebGLContext(canvas)
      }catch(error){
        if(!(error instanceof WebGLUnavailableError))throw error
      }
      const {createScreen}=await import('./core/screen.ts')
      return createScreen(canvas,shared.settings,context)
    })().catch(error=>{
      screen=undefined
      throw error
    })
  }

  async function open(id: SceneId, name: string) {
    close()
    const ticket = generation
    try {
      const [activeScreen,module] = await Promise.all([openScreen(),scenes[id].load()])
      if (ticket !== generation) return false
      current = module.createScene({
        ...shared, name, screen:activeScreen,
        go(next) {
          if (current && ticket === generation) shared.go(next)
        }
      })
      return true
    } catch (error) {
      if (ticket !== generation) return false
      close()
      throw error
    }
  }

  return {open, close, get current() { return current }}
}
