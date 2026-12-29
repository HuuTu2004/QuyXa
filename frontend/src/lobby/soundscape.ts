import {rand, type HorrorSound} from '../audio/sound.ts'
import {ambience} from '../audio/ambience.ts'

export function createHallAudio(sound: HorrorSound) {
  if (!sound.ready) return
  sound.samples.preload(['keeper','rain','veil','wood'])
  const {bed: mix,left,right} = ambience(sound, {
    wet:1.1, rain:.16, cutoff:720, rate:.71, offset:12, tone:.34
  })
  // A repeating double pulse with slightly irregular gaps.
  const rate = sound.ctx.sampleRate
  const buffer = sound.ctx.createBuffer(1, Math.round(3.24 * rate), rate)
  const samples = buffer.getChannelData(0)
  for (const start of [.09, .96, 1.76, 2.53]) {
    for (const delay of [0, .157]) {
      const offset = Math.floor((start + delay) * rate)
      for (let i = 0; i < rate * .26; i++) {
        const t = i / rate
        const pulse = Math.sin(2 * Math.PI * t * ((delay ? 89 : 72) - 92 * t))
        samples[offset + i] += pulse * Math.min(1, t * 72) * Math.exp(-29 * t) * (delay ? .091 : .15)
      }
    }
  }
  sound.loop(mix, sound.ctx.currentTime, buffer)
  sound.samples.play('wood', right, {offset:1.24, rate:.62, gain:.79})
  const wood = sound.filter(left, 'lowpass', 1200, .4)
  const hinge = sound.layer(wood, .38, 3.56, .038, 273, 95, 'sawtooth', .47, .86)
  sound.modulate(hinge.frequency, 13.7, 6)
  sound.layer(wood, .51, 2.6, .021, 582, 254, 'triangle', .48, .58)
  for (const t of [.52, .68, .79, 1.4, 1.58, 1.92, 2.46]) {
    sound.knock(wood, t, .049, rand(.56, .86))
  }
}

export function guestStep(sound: HorrorSound,pan:number,distance:number,stride:number){
  if(sound.paused || !sound.active || distance>=6) return
  const level = (.064 + .026*stride) * (1 - distance/6) ** 1.4
  const out = sound.at(pan*.9, .73, sound.active.mix)
  sound.layer(out, 0, .22, level, rand(88,126), 49, 'sine')
  sound.layer(out, .019, .26, level*2, rand(460,1030), 140, 'lowpass', .008, .007)
  sound.layer(out, .071, .23, level*.64, 2130, 530, 'bandpass', .033)
}
