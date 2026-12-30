import './ui/style.css'
import {HorrorSound} from './audio/sound.ts'
import {createControls} from './core/controls.ts'
import {WebGLUnavailableError} from './core/renderQuality.ts'
import {createSceneHost, scenes, type SceneId} from './scenes.ts'
import {element as $} from './ui/dom.ts'
import {embers} from './ui/embers.ts'
import {paint} from './ui/icons.ts'
import {isErrorPanel, panel, type Panel} from './ui/panels.ts'
import {createPreferences} from './ui/preferences.ts'
import {bindProfile} from './ui/profile.ts'

type Mode = 'home' | 'register' | 'load' | 'play' | Panel

const canvas = $<HTMLCanvasElement>('world')
const stick = $('stick')
const veil = $('veil')
const audio = new HorrorSound()
const history: Mode[] = []
let mode: Mode = 'home'
let last = 0

paint()
const preferences = createPreferences(canvas, audio)
const {settings} = preferences
const host = createSceneHost(canvas, {audio, settings, online: location.protocol !== 'file:', go: openScene})
const active = () => mode === 'play' ? host.current : undefined
const {input, clearInput, lock, release} = createControls(canvas, stick, settings, active)
const player = bindProfile({
  editing(value) { mode = value ? 'register' : 'home' },
  saved() { openScene('prologue') }
})

function clearOverlay() {
  $('overlay').hidden = true
  $('panel').replaceChildren()
}

function resetView() {
  clearInput()
  history.length = 0
  stick.hidden = true
  clearOverlay()
}

async function openScene(id: SceneId) {
  if (!player.name) return player.edit(true)
  if (mode === 'load') return
  const entry = scenes[id]
  mode = 'load'
  resetView()
  $('home').hidden = true
  veil.textContent = entry.title
  veil.hidden = false
  audio.start()
  audio.pause(document.hidden)
  if (entry.captureMouse) lock()
  try {
    if (!await host.open(id, player.name)) return
    $(entry.touch).append(stick)
    stick.hidden = false
    host.current?.pointerLock?.(!!document.pointerLockElement)
    mode = 'play'
    last = performance.now()
    veil.hidden = true
  } catch (error) {
    sceneError(error)
  }
}

function sceneError(error: unknown) {
  console.error(error)
  host.close()
  veil.hidden = true
  show(error instanceof WebGLUnavailableError ? 'webgl-error' : 'error')
}

function show(name: Panel) {
  active()?.suspend?.()
  history.push(mode)
  mode = name
  clearInput()
  release()
  audio.pause(true)
  panel(name, settings, host.current?.pause)
}

function back() {
  const previous = history.pop()
  if (!previous || previous === 'home') return menu()
  mode = previous
  if (previous === 'play') {
    clearOverlay()
    audio.pause(document.hidden)
    last = performance.now()
  } else if (previous === 'pause') panel(previous, settings, host.current?.pause)
}

function menu() {
  const recoverFocus = isErrorPanel(mode)
  mode = 'home'
  host.close()
  resetView()
  release()
  veil.hidden = true
  $('home').hidden = false
  if (recoverFocus) $('start').focus()
  audio.pause(true)
}

function action(key: string) {
  if (mode === 'load') return
  audio.start()
  audio.click()
  switch (key) {
    case 'start': return openScene('prologue')
    case 'nextScene': return active()?.use?.()
    case 'hallMenu': if (active()?.pause) show('pause'); return
    case 'menu': return menu()
    case 'back': return back()
    case 'guide': case 'settings': return show(key)
    case 'defaults': preferences.reset(); return panel('settings', settings)
    case 'audio': return preferences.toggleAudio()
    case 'fullscreen': return preferences.fullscreen()
    default: return active()?.action?.(key)
  }
}

document.addEventListener('click', event => {
  if (!(event.target instanceof Element)) return
  const key = event.target.closest<HTMLButtonElement>('button[data-do]')?.dataset.do
  if (key) action(key)
  else if (event.target === $('overlay') && !isErrorPanel(mode)) back()
})
document.addEventListener('pointerlockchange', () => {
  const locked = !!document.pointerLockElement
  const scene = active()
  if (locked && !scene && mode !== 'load') return release()
  scene?.pointerLock?.(locked)
  if (!locked && scene?.pause && !settings.mobile) show('pause')
})
document.addEventListener('keydown', event => {
  if (event.isComposing || mode === 'load') return
  const {code, key, repeat} = event
  if (mode === 'register') {
    if (key === 'Escape' && player.name) player.edit(false)
    return
  }
  if (mode === 'home') {
    if (code === 'ArrowDown' || code === 'ArrowUp') {
      event.preventDefault()
      const nav = [...document.querySelectorAll<HTMLButtonElement>('.menuBtn:not([hidden])')]
      const i = nav.findIndex(btn => btn === document.activeElement)
      nav[(i + (code === 'ArrowDown' ? 1 : nav.length - 1)) % nav.length].focus()
    }
    if (key === 'Enter' && document.activeElement === document.body && !repeat) action('start')
    return
  }
  const scene = active()
  if (scene && (code.startsWith('Arrow') || code === 'F3')) event.preventDefault()
  if (repeat) return
  if (scene) {
    if (scene.pause && (key === 'Escape' || code === 'KeyP')) return show('pause')
    if (key === 'Escape' && !document.pointerLockElement) return menu()
    const onButton = event.target instanceof Element && event.target.closest('button')
    if (scene.use && (code === 'KeyE' || (!onButton && (code === 'Enter' || code === 'Space')))) {
      event.preventDefault()
      scene.use()
    } else scene.action?.(code)
  } else if (key === 'Escape') {
    if (isErrorPanel(mode)) menu()
    else back()
  }
})
document.addEventListener('mousemove', event => {
  if ((mode === 'home' || mode === 'register') && !settings.reduced) {
    $('backdrop').style.translate = ((.5 - event.clientX / innerWidth) * .9) + '% ' + ((.5 - event.clientY / innerHeight) * .9) + '%'
  }
})
addEventListener('blur', clearInput)
addEventListener('pagehide', () => { if (host.current || mode === 'load') menu() })
document.addEventListener('visibilitychange', () => {
  clearInput()
  last = performance.now()
  if (document.hidden) active()?.suspend?.()
  audio.pause(document.hidden || (!active() && mode !== 'load'))
})

function frame(now: number) {
  requestAnimationFrame(frame)
  if (document.hidden) return
  if (!$('home').hidden) return embers(now, settings.reduced)
  const scene = active()
  if (!scene) return
  const dt = Math.min(.15, Math.max(0, (now - last) / 1000))
  last = now
  try {
    scene.update(dt, input(dt))
  } catch (error) {
    sceneError(error)
  }
}
requestAnimationFrame(frame)
