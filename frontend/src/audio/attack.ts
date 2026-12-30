import type {HorrorSound} from './sound.ts'
export type AttackSound='snare'|'fall'|'bite'|'tear'|'exhale'|'inhale'|'pulse'|'gasp'

// The letter and the manor share the sound of physical contact. Use whichever
// scene currently owns the audio graph so a reset cuts off the previous tail.
export function attackAudio(s:HorrorSound){
  let jawSide=1
  return (kind:AttackSound,pan=0,gain=1)=>{
    const channel=s.active
    if(!channel)return
    if(kind==='bite')jawSide*=-1
    const side=kind==='bite'?jawSide*.38:kind==='tear'?jawSide*.55:0
    const wet=kind==='bite'?.18:kind==='tear'?.14:.22
    const bus=s.at(pan+(1-Math.abs(pan))*side,wet,channel.mix)
    const out=gain<1?s.gain(bus,gain):bus
    switch(kind){
      case 'gasp':s.breathe(out,0,.36,1.15);s.samples.play('breath',out,{gain:.65,length:1.39,offset:5});break
      case 'pulse':s.layer(out,0,.325,.24,93,41,'sine',.017);s.layer(out,.19,.22,.16,77,42,'sine',.022);break
      case 'snare':
        s.samples.play('claws',out,{gain:.36,length:.52,rate:1.22})
        s.layer(out,0,.47,.34,3620,349,'bandpass',.04,.13)
        s.knock(out,.12,.21,1.09)
        break
      case 'fall':
        s.knock(out,0,.56,.68);s.knock(out,.14,.17,.87)
        s.layer(out,.015,1.07,.4,197,31,'lowpass',.015,.056)
        s.layer(out,.01,1.6,.019,2600,2380,'sine',.061)
        break
      case 'bite':
        s.knock(out,0,.31,1.35)
        s.layer(out,.01,.35,.36,716,181,'lowpass',.009,.05,3)
        for(let i=0;i<6;i++)
          s.layer(out,.019*i,.065,.23,3100+Math.random()*940,312,'bandpass')
        break
      case 'tear':
        s.samples.play('throat',out,{gain:.36,length:.53,offset:2,rate:.78+Math.random()*.28})
        s.layer(out,0,.44,.31,500,2084,'bandpass',.034,.17,2)
        for(let i=0;i<11;i++)
          s.layer(out,i*.021,.09,.14,860+Math.random()*3102,434,'lowpass',.006)
        break
      case 'exhale':
        s.layer(out,0,1.92,.35,823,124,'bandpass',.126,.27)
        s.samples.play('breath',out,{gain:.48,length:1.4,offset:5.3,rate:.7})
        break
      case 'inhale':
        s.breathe(out,0,.46,.83)
        s.samples.play('breath',out,{gain:.88,length:1.08,offset:5.02,rate:1.12})
        s.layer(out,.21,.31,.36,96,43,'sine',.02)
        break
    }
  }
}
