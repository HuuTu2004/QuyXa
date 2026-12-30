import {rand,type HorrorSound} from './sound.ts'
import {whisper,scream} from './voices.ts'
import type {Clip,Playback} from './samples.ts'

export type Effect = 'door' | 'paper' | 'whisper' | 'scare'
type Door = 'wood' | 'metal' | 'heavy'

export function play(sound: HorrorSound, name: Effect, pan=0, door:Door='wood') {
  const channel=sound.active
  if(channel)playThrough(sound,name,sound.at(pan,name==='whisper'?.24:.58,channel.mix),door)
}

export function playThrough(sound:HorrorSound,name:Effect,out:AudioNode,door:Door='wood') {
  const sample = (key:Clip, options:Playback) => sound.samples.play(key, out, options)
  switch (name) {
    case 'door':
      if (door === 'metal') {
        sound.metal(out, 0, .09, .62)
        sound.layer(out, .017, .81, .185, 3810, 390, 'bandpass', .028, .07)
        sound.knock(out, .12, .109, .55)
        break
      }
      sample('wood', {offset: door !== 'heavy' ? 1.02 : 1.31, rate:rand(.81,1.14), gain:.66})
      sound.metal(out, 0, .056, .73)
      sound.layer(out, .04, .79, .024, 294, 169, 'sawtooth', .11)
      sound.layer(out, .09, .91, .019, 607, 302, 'triangle', .13)
      sound.layer(out, .01, .87, .31, 758, 281, 'bandpass', .08)
      sound.knock(out, .64, .137, .75)
      break
    case 'paper':
      sound.layer(out,0,.46,.077,2930,710,'bandpass',.043,.026)
      for (let i = 0; i < 7; i++) {
        sound.layer(out, i * .043 + rand(0,.023), .16, rand(.039, .091), rand(1780, 3690), 1030, 'bandpass', .019)
      }
      break
    case 'whisper': {
      if (sample('breath', {offset:5.44, length:1.06, rate:.78, gain:1.14})) {
        whisper(sound,sound.gain(out,.41))
      } else whisper(sound,out)
      break
    }
    case 'scare': {
      const roar = sample('throat', {offset:1.97,length:1.05,gain:.73,rate:1.08})
      scream(sound,roar ? sound.gain(out,.43) : out,false)
      break
    }
  }
}
