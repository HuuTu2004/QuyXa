import {play} from '../audio/effects.ts'
import type {HorrorSound} from '../audio/sound.ts'
import {bearing} from '../audio/spatial.ts'
import type {Pose} from './layout.ts'

export type Noise='latch'|'door'|'cut'|'wind'|'bang'|'paper'|'gasp'|'attack'|'cry'|'pulse'|'sigh'|'horn'|'knock'|'drop'|'snap'
  |'snare'|'fall'|'bite'|'tear'|'exhale'|'inhale'
export function estateAudio(s:HorrorSound,p:Pose){
  const channel=s.ready?s.begin(.45):undefined
  const rain=channel&&s.samples.bed('rain',channel.bed,{gain:0,rate:.86},channel.sources)
  if(channel){
    s.samples.preload(['breath','wood','claws','slam','wail','throat','horn','glass'])
    const vent=s.filter(channel.bed,'bandpass',106,1.8)
    s.loop(s.gain(vent,.105))
    s.modulate(vent.frequency,.091,22)
  }
  let jawSide=1
  function effect(kind:Noise,x=p.x,z=p.z){
    if(!channel)return
    const {pan,dist}=bearing(p,{x,z})
    const out=s.gain(s.at(pan*.94,.59,channel.mix),Math.min(1,4/dist+.28))
    switch(kind){
      case 'door':case 'paper':play(s,kind,pan);break
      case 'attack':play(s,'scare');s.layer(out,0,1.4,.48,160,28,'sine');break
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
      case 'bite':{
        const near=s.at((jawSide*=-1)*.38,.18,channel.mix)
        s.knock(near,0,.31,1.35)
        s.layer(near,.01,.35,.36,716,181,'lowpass',.009,.05,3)
        for(let i=0;i<6;i++)
          s.layer(near,.019*i,.065,.23,3100+Math.random()*940,312,'bandpass')
        break
      }
      case 'tear':{
        const near=s.at(jawSide*.55,.14,channel.mix)
        s.samples.play('throat',near,{gain:.36,length:.53,offset:2,rate:.78+Math.random()*.28})
        s.layer(near,0,.44,.31,500,2084,'bandpass',.034,.17,2)
        for(let i=0;i<11;i++)
          s.layer(near,i*.021,.09,.14,860+Math.random()*3102,434,'lowpass',.006)
        break
      }
      case 'exhale':
        s.layer(out,0,1.92,.35,823,124,'bandpass',.126,.27)
        s.samples.play('breath',out,{gain:.48,length:1.4,offset:5.3,rate:.7})
        break
      case 'inhale':
        s.breathe(out,0,.46,.83)
        s.samples.play('breath',out,{gain:.88,length:1.08,offset:5.02,rate:1.12})
        s.layer(out,.21,.31,.36,96,43,'sine',.02)
        break
      case 'latch':s.metal(out,0,.081,1.42);s.knock(out,.12,.113,.86);break
      case 'cut':
        s.metal(out,0,.095,1.62);s.metal(out,.36,.083,1.17)
        s.layer(out,.17,.716,.22,1270,4300,'bandpass',.117,.075,8)
        s.layer(out,.49,.28,.015,1966,2133,'triangle',.076)
        break
      case 'wind':s.layer(out,0,3.7,.59,811,219,'lowpass',.349,.6);break
      case 'bang':
        s.samples.play('slam',out,{gain:.64,length:1.9})
        s.knock(out,0,.51,.59);s.layer(out,.03,2.45,.32,128,33,'sine');break
      case 'gasp':s.breathe(out,0,.36,1.15);s.samples.play('breath',out,{gain:.65,length:1.39,offset:5});break
      case 'sigh':play(s,'whisper',pan);break
      case 'pulse':s.layer(out,0,.325,.24,93,41,'sine',.017);s.layer(out,.19,.22,.16,77,42,'sine',.022);break
      case 'cry':
        if(!s.samples.play('wail',out,{gain:.68,rate:1.13,length:2.3}))play(s,'scare',pan)
        break
      case 'horn':
        if(!s.samples.play('horn',out,{gain:.75,length:2.71})){
          for(const f of [172,214])s.layer(out,0,1.79,.045,f,f-2,'sawtooth',.06,.86)
        }
        break
      case 'knock':s.knock(out,0,.15,.56);s.knock(out,.71,.07,.49);break
      case 'drop':s.layer(out,0,.128,.06,467,822,'sine',.007);break
      case 'snap':s.layer(out,0,.12,.44,3702,257,'bandpass');s.knock(out,.05,.19,1.3);break
    }
  }
  let wet=-1
  return {effect,weather(level:number){
    if(rain&&level!==wet){wet=level;s.smooth(rain.level,level,.69)}
  }}
}
