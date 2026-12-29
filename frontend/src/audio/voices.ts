import {rand, type HorrorSound} from './sound.ts'

export function whisper(sound:HorrorSound, out:AudioNode) {
  sound.breathe(out, 0, .38, 1.25)
  sound.layer(out, .24, .42, .086, 3350, 2260, 'bandpass', .085, .025, 2.4)
  sound.layer(out, .62, .53, .2, 1940, 1230, 'bandpass', .05, .03, 4)
  sound.layer(out, .87, .54, .13, 1300, 2410, 'bandpass', .093, .045, 2)
  sound.layer(out, 1.07, .8, .062, 4300, 2600, 'bandpass', .055, .12, 2)
}

// Unstable glottal buzz through three vowel formants, with a second
// dissonant voice underneath. Keep the scream below the impact peak.
export function scream(sound:HorrorSound, out:AudioNode, long:boolean) {
  const span = long ? 1.62 : .87
  const mouth = sound.ctx.createGain()
  for (const [freq, gain] of [[830, .67], [1220, .54], [2630, .31]]) {
    mouth.connect(sound.filter(sound.gain(out, gain), 'bandpass', freq, 4.2))
  }
  const voice = sound.layer(mouth, 0, span, .25, 310, 131, 'sawtooth', .035, span * .43)
  const t = sound.ctx.currentTime
  voice.frequency.cancelScheduledValues(t)
  voice.frequency.setValueAtTime(206, t)
  for (let s = .014; s < span; s += .014) {
    const pitch = 455 - 249 * s / span + Math.sin(53 * s) * 26 + rand(-13, 13)
    voice.frequency.linearRampToValueAtTime(pitch, t + s)
  }
  sound.layer(mouth, 0, span, .21, 229, 76, 'sawtooth', .043, span * .3)
  sound.layer(mouth, 0, span, .39, 3900, 1600, 'lowpass', .022, span * .42)
  sound.layer(out, 0, span, .19, 128, 29, 'triangle', .004, .046)
  sound.layer(out, 0, .6, .47, 1240, 142, 'lowpass')
  if (long) sound.breathe(out, .98, .54, 1.55)
}
