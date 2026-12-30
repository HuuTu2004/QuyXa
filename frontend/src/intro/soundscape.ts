import {rand,type HorrorSound} from '../audio/sound.ts'
import {ambience} from '../audio/ambience.ts'
import {diesel,streetNoise,playEffect,type Effect,type Mix} from './foley.ts'
import {bearing,type Point} from '../audio/spatial.ts'
import type {Phase,Place} from './stage.ts'
import {windowHits} from './windowTiming.ts'
import {brakeAt,breaksAt,endRide,hornAt,swerveAt} from './direction.ts'

const rise = (x:number, start:number, end:number) => Math.max(0, Math.min(1, (x-start)/(end-start)))
const acoustics = {
  // Room reflections, rain behind the walls, pitch and position in the drone.
  letter: {wet: .59, rain: .51, cutoff: 1860, rate: .93, offset: 0},
  street: {wet: .21, rain: 1.04, cutoff: 12400, rate: .84, offset: 15},
  bus:    {wet: .36, rain: .31, cutoff: 2150, rate: 1.12, offset: 8},
  villa:  {wet: .88, rain: .64, cutoff: 9800, rate: .78, offset: 1, exposed:true}
}

interface AudioFrame {
  x:number; z:number; yaw:number; phase:Phase; t:number; read:number; exitTime:number
  board:number; danger:number; duck:number; crawler:Point|null|void; intrusion:number; knock:number
}

export function createOpeningAudio(sound:HorrorSound) {
  let scene: Mix | undefined
  if (sound.ready) sound.samples.preload([
    'wood','rain','veil','breath','horn','glass','claws','throat','wail','pursuit','engine','slam'
  ])
  return {
    enter(name: Place) {
      if (!sound.ready) return
      scene = {name, ...ambience(sound, acoustics[name])}
      setup(sound, scene)
    },
    play(name: Effect, pan = 0) {
      if (scene) playEffect(sound, scene, name, pan)
    },
    footstep(speed: number) {
      const floor = scene?.name
      if (floor) sound.footstep(speed, floor === 'bus' ? 'metal' : floor === 'letter' ? 'wood' : 'gravel')
    },
    listen(frame: AudioFrame) {
      if (scene && !sound.paused) listen(sound, scene, frame)
    }
  }
}

function setup(sound:HorrorSound,scene:Mix) {
  const {name, mix, left, right} = scene
  if (name === 'bus') {
    const pan = sound.at(.82, .36, mix)
    const air = sound.filter(pan, 'lowpass', 2950, -.6)
    scene.crawler = {pan, air, mouth: sound.gain(air, .83)}
  }
  const echo = (out:AudioNode, delay:number, level:number) => {
    const node = sound.ctx.createDelay(4)
    node.delayTime.value = delay
    node.connect(sound.gain(out, level))
    return node
  }
  if (name === 'letter') {
    streetNoise(sound,scene,true)
    // The listener gradually comes to, with ringing and a pulse in the ears.
    sound.layer(mix,0,4.13,.012,2884,2430,'sine',.38,.56)
    // Shallow breathing before the eyes can focus.
    sound.samples.play('breath', mix, {offset:2.17, delay:.58, gain:.94, rate:.96})
    sound.breathe(mix,1.91,.093,1.48)
    for(const beat of [.04,.96,1.84,2.64,3.42]){
      sound.layer(mix,beat,.36,.127,76,32,'sine',.011)
      sound.layer(mix,beat+.16,.28,.09,84,42,'triangle',.011)
    }
    right.connect(echo(left, .084, .25))
    for (const t of [.22, .54]) {
      sound.samples.play('wood', right, {offset:1.64, length:.52, rate:rand(.82,1.07), delay:t, gain:.51})
      sound.knock(right, t, .124, rand(.92, 1.03))
      sound.layer(right, t, .087, .14, 2370, 890, 'bandpass')
    }
    for (let i = 0; i < 10; i++) {
      sound.layer(mix, 1.57 + i * .054, .19, rand(.029, .084), rand(1850, 4350), 940, 'bandpass', .021)
    }
  } else if (name === 'street') {
    streetNoise(sound,scene,false)
    sound.breathe(left,.39,.12,1.3)
  } else if (name === 'bus') {
    diesel(sound,scene)
    sound.knock(mix,.02,.12,.61)
    sound.samples.play('wood', right, {offset:1.29, gain:.52, rate:.87})
  }
}

// Follow the game clock and camera. These envelopes still line up if the
// player examines the letter for a minute or looks away from the windows.
export function listen(sound:HorrorSound, scene:Mix, frame:AudioFrame) {
  const {t, read, exitTime, board, danger, phase, duck, crawler} = frame
  const set = (param:AudioParam, value:number, lag = .075) => sound.smooth(param, value, lag)
  if (scene.name === 'letter') {
    // As the last line bleeds through, cut the room away under the horn.
    const writing = rise(read, 0, hornAt)
    const {intrusion = -1} = frame
    const shattered = rise(intrusion,windowHits[2],windowHits[2]+.21)
    if (intrusion >= 0) {
      const quiet = phase === 'caught'
      set(scene.bed.gain, quiet ? .055 : intrusion < windowHits[2] ? .11 : 1, .045)
      if (scene.chase) set(scene.chase.gain, quiet || phase === 'outside' ? 0 : 1, .085)
    }
    const hush = rise(read, hornAt-1.2, hornAt-.18) * (1-rise(read, hornAt+.31, hornAt+1.11))
    const outside = rise(exitTime, .31, 1.27)
    set(scene.tone.level, (.23 + .29 * writing) * (1 - .93*hush - .55*outside))
    set(scene.weather.frequency, 460 + 1770*rise(t, .19, 4.1) + 8500*Math.max(shattered,outside))
    set(scene.rain.level, .53 - .4*hush + .43*Math.max(shattered,outside))
  } else if (scene.name === 'street' && scene.idle) {
    set(scene.weather.frequency, 12400 - board*10400)
    set(scene.rain.level, 1.04 - board*.7)
    const approach = rise(6.1-frame.z, 0, 5.2)
    set(scene.idle.level, .18 + .68*approach)
    set(scene.idle.rate, .58 + .12*approach)
  } else if (scene.name === 'bus' && scene.drive) {
    const {drive} = scene
    const broken = rise(danger, breaksAt, breaksAt+.29)
    const braking = rise(danger, brakeAt, endRide)
    const clear = rise(danger, swerveAt+.65, brakeAt)
    const falter = rise(danger,.04,.36) * (1-rise(danger,.72,1.48))
    set(scene.tone.level, .15 + .24*broken - .33*clear)
    set(scene.tone.rate, 1.04 + broken*.21 - clear*.39, .17)
    set(scene.weather.frequency, 2150 + broken*(9090 - 4970*duck))
    set(scene.rain.level, .26 + broken*.79 - braking*.61)
    set(drive.motor.level, .66 - .38*falter, .055)
    set(drive.motor.rate, .65 + .4*rise(t, 0, 2.4) + .19*rise(danger,swerveAt,swerveAt+1.1) - .59*braking)
    if (crawler && scene.crawler) {
      const {pan, air, mouth} = scene.crawler
      const pos = bearing(frame, crawler)
      if (pan.pan) set(pan.pan, pos.pan*.92, .042)
      const behind = Math.max(0, -pos.facing)
      set(air.frequency, (3200 + 9500*broken) * (1 - behind*.61) * (1 - .47*duck))
      set(mouth.gain, Math.min(1, 1.6/pos.dist) * (1 - duck*.39), .052)
    }
  } else if (scene.name === 'villa') {
    set(scene.tone.level, .11)
    set(scene.rain.level, .64 - .58*rise(frame.knock,.18,.9))
  }
}
