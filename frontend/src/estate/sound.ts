import type {Camera} from 'three'
import {attackAudio,type AttackSound} from '../audio/attack.ts'
import {playThrough} from '../audio/effects.ts'
import type {HorrorSound} from '../audio/sound.ts'
import {bearing,type Listener} from '../audio/spatial.ts'
import type {Walker} from './walking.ts'
import {elevation,type Pose} from './layout.ts'

export type Noise='footfalls'|'rustle'|'long'|'short'|'engine'|'bell'|'falseBell'|'latch'|'door'|'cut'|'wind'|'bang'|'paper'|'attack'|'cry'|'sigh'|'horn'|'knock'|'drop'|'snap'
  |AttackSound
export function estateAudio(s:HorrorSound,p:Pose,camera:Camera){
  function listener():Listener & {y:number}{
    const {x,y,z}=camera.position
    // Restored chapters can play a cue before the camera's first update.
    return y===0?{x:p.x,y:elevation(p)+1.603,z:p.z,yaw:p.yaw}:{x,y,z,yaw:camera.rotation.y}
  }
  const channel=s.ready?s.begin(.45):undefined
  const shelter=channel&&s.filter(channel.bed,'lowpass',3650,.35)
  const rain=channel&&shelter&&s.samples.bed('rain',shelter,{gain:0,rate:.86},channel.sources)
  let rainLevel=0,rainCutoff=3650,closedRoom=false
  if(channel){
    s.samples.preload(['breath','wood','claws','slam','wail','throat','horn','glass','engine'])
    const vent=s.filter(channel.bed,'bandpass',106,1.8)
    s.loop(s.gain(vent,.105))
    s.modulate(vent.frequency,.091,22)
  }
  const attack=attackAudio(s)
  function effect(kind:Noise,x?:number,z?:number,y?:number){
    if(!channel||channel!==s.active)return
    const ear=listener()
    const position=x===undefined||z===undefined?undefined:bearing(ear,{x,y,z})
    const pan=(position?.pan??0)*.94,dist=position?.dist??0
    const gain=dist>4?Math.min(1,4/dist+.28):1
    switch(kind){
      case 'snare':case 'fall':case 'bite':case 'tear':case 'exhale':case 'inhale':case 'pulse':case 'gasp':
        attack(kind,pan,gain)
        return
    }
    const bus=s.at(pan,kind==='sigh'?.24:.59,channel.mix)
    let out:AudioNode=gain<1?s.gain(bus,gain):bus
    const behind=Math.max(0,-(position?.facing??0))
    const height=y===undefined?0:Math.abs(y-ear.y)
    const throughDoor=closedRoom&&x!==undefined&&(x>1.66)!==(ear.x>1.66)
    if(dist>3.8||behind>.38||height>2.07||throughDoor){
      const signal=kind==='bell'||kind==='falseBell'||kind==='short'||kind==='long'
      const cutoff=Math.max(signal?5300:1850,11800/(1+.093*dist+1.1*behind+.24*height+(throughDoor?.95:0)))
      out=s.filter(out,'lowpass',cutoff,.45)
    }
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
      case 'door':case 'paper':playThrough(s,kind,out);break
      case 'attack':playThrough(s,'scare',out);s.layer(out,0,1.4,.48,160,28,'sine');break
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
      case 'sigh':playThrough(s,'whisper',out);break
      case 'cry':
        if(!s.samples.play('wail',out,{gain:.68,rate:1.13,length:2.3}))playThrough(s,'scare',out)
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
  function step(a:Walker){
    if(!channel||channel!==s.active||s.paused)return
    const {pan,facing,dist}=bearing(listener(),{x:a.x,y:elevation(a)+.12,z:a.z})
    const out=s.at(pan*.85,.29,channel.mix)
    const gain=(.034+.024*a.effort)/Math.max(1,dist*.76)
    const focus=1-.26*Math.max(0,-facing)
    s.layer(out,0,.13,gain,144-a.index*5,52,'sine',.004,.019)
    s.layer(out,.013,.162,gain*1.68,(a.level?686:947)*focus,164,'lowpass',.004,.023)
    if(a.index===6)s.layer(out,0,.073,gain*.66,1421*focus,631,'bandpass',.002,.017)
  }
  return {effect,step,weather(level:number,outside:boolean,closed:boolean){
    closedRoom=closed
    if(!rain||!shelter||channel!==s.active)return
    const cutoff=outside?11200:closed?1420:3650
    if(cutoff!==rainCutoff){rainCutoff=cutoff;s.smooth(shelter.frequency,cutoff,.28)}
    if(Math.abs(level-rainLevel)>=.014||level===0&&rainLevel!==0){
      rainLevel=level
      s.smooth(rain.level,level,.69)
    }
  }}
}
