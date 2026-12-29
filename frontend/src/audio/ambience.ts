import type {HorrorSound} from './sound.ts'

interface Acoustics {
  wet:number
  rain:number
  cutoff:number
  rate:number
  offset:number
  tone?:number
  exposed?:boolean
}

export function ambience(sound:HorrorSound, settings:Acoustics) {
  const channel = sound.begin(settings.wet)
  const {bed, sources} = channel
  const weather = sound.filter(bed, 'lowpass', settings.cutoff, -.8)
  const rain = sound.samples.bed('rain', weather, {
    gain: settings.rain, offset: settings.offset
  }, sources)
  const tone = sound.samples.bed('veil', bed, {
    gain: settings.tone ?? .19, rate: settings.rate, offset: settings.offset
  }, sources)
  const left = sound.at(-.54, 0, bed)
  const right = sound.at(.64, 0, bed)
  function wind(out:AudioNode, hz:number, volume:number, rate:number) {
    const filter = sound.filter(out, 'bandpass', hz, 1.8)
    sound.loop(sound.gain(filter, volume))
    sound.modulate(filter.frequency, rate, hz * .43)
  }
  wind(left, 152, settings.exposed ? .21 : .085, .107)
  wind(right, 710, settings.exposed ? .051 : .021, .069)
  return {...channel, left, right, weather, rain, tone}
}

export type Ambience = ReturnType<typeof ambience>
