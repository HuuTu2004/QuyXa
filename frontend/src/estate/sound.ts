import type {Camera} from 'three'
import {attackAudio,type AttackSound} from '../audio/attack.ts'
import {play} from '../audio/effects.ts'
import type {HorrorSound} from '../audio/sound.ts'
import {bearing} from '../audio/spatial.ts'
import type {Walker} from './walking.ts'
import type {Pose} from './layout.ts'

export type Noise='footfalls'|'rustle'|'long'|'short'|'engine'|'bell'|'falseBell'|'latch'|'door'|'cut'|'wind'|'bang'|'paper'|'attack'|'cry'|'sigh'|'horn'|'knock'|'drop'|'snap'
  |AttackSound
export function estateAudio(s:HorrorSound,p:Pose,camera:Camera){
  function listener(){
    return {x:camera.position.x,z:camera.position.z,yaw:camera.rotation.y}
  }
  const channel=s.ready?s.begin(.45):undefined
  const rain=channel&&s.samples.bed('rain',channel.bed,{gain:0,rate:.86},channel.sources)
  if(channel){
    s.samples.preload(['breath','wood','claws','slam','wail','throat','horn','glass','engine'])
    const vent=s.filter(channel.bed,'bandpass',106,1.8)
    s.loop(s.gain(vent,.105))
    s.modulate(vent.frequency,.091,22)
  }
  const attack=attackAudio(s)
  function effect(kind:Noise,x=p.x,z=p.z){
    if(!channel)return
    const {pan,dist}=bearing(listener(),{x,z})
    const out=s.gain(s.at(pan*.94,.59,channel.mix),Math.min(1,4/dist+.28))
    switch(kind){
      case 'footfalls':
        for(let i=0;i<4;i++)s.knock(out,i*.36,.154-i*.033,.54-i*.047)
        break
      case 'rustle':
        s.layer(out,0,.63,.115,730,178,'bandpass',.047,.57)
        s.knock(out,.18,.048,.54)
        break
      case 'engine':s.samples.play('engine',out,{gain:.63,rate:.82,length:7,tail:1.68});break
      case 'short':case 'long':
        s.knock(out,0,.16,.97)
        for(const hz of [1187,2221])s.layer(out,0,kind==='short'?.21:1.36,.055,hz,hz-9,'sine',.003,.09)
        break
      case 'bell':case 'falseBell':{
        const real=kind==='bell'
        for(const [start,length] of real?[[0,.23],[.32,.23],[.78,1.39]]:[[0,1.16],[1.32,.22],[1.64,.22]]){
          for(const [hz,a] of [[1187,.067],[2221,.029],[3268,.016]])
            s.layer(out,start,length,a,hz,real?hz-9:hz*.84,'sine',.003,.13)
        }
        break
      }
      case 'door':case 'paper':play(s,kind,pan);break
      case 'attack':play(s,'scare');s.layer(out,0,1.4,.48,160,28,'sine');break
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
      case 'sigh':play(s,'whisper',pan);break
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
      default:attack(kind);break
    }
  }
  function step(a:Walker){
    if(!channel||s.paused)return
    const {pan,dist}=bearing(listener(),a)
    const out=s.at(pan*.85,.29,channel.mix)
    const gain=(.034+.024*a.effort)/Math.max(1,dist*.76)
    s.layer(out,0,.13,gain,144-a.index*5,52,'sine',.004,.019)
    s.layer(out,.013,.162,gain*1.68,a.level?686:947,164,'lowpass',.004,.023)
    if(a.index===6)s.layer(out,0,.073,gain*.66,1421,631,'bandpass',.002,.017)
  }
  let wet=-1
  return {effect,step,weather(level:number){
    if(rain&&level!==wet){wet=level;s.smooth(rain.level,level,.69)}
  }}
}
