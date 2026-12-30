import type {Camera} from 'three'
import {attackAudio,type AttackSound} from '../audio/attack.ts'
import {playThrough} from '../audio/effects.ts'
import type {HorrorSound} from '../audio/sound.ts'
import {bearing,type Listener} from '../audio/spatial.ts'
import type {Walker} from './walking.ts'
import {elevation,type Pose} from './layout.ts'
import {seatKnockPattern} from './finale.ts'

export type Noise='footfalls'|'rustle'|'long'|'short'|'bell'|'falseBell'|'latch'|'door'|'cut'|'wind'|'bang'|'paper'|'attack'|'cry'|'sigh'|'horn'|'knock'|'drop'|'snap'|'crockery'
  |'coachDoor'|'coachLatch'|'coachBrake'|'farHorn'|'nearHorn'|'seat'|'seatKnocks'|'ticket'
  |'pursuerStep'|'pursuerClose'|'gateScrape'|'weakBell'|'faintBell'|'bellDrop'|'strike'|AttackSound
export function estateAudio(s:HorrorSound,p:Pose,camera:Camera,seatListener:()=>Listener|undefined){
  function listener():Listener & {y:number}{
    const seat=seatListener()
    if(seat?.y!==undefined)return {...seat,y:seat.y}
    const {x,y,z}=camera.position
    // Restored chapters can play a cue before the camera's first update.
    return y===0?{x:p.x,y:elevation(p)+1.603,z:p.z,yaw:p.yaw}:{x,y,z,yaw:camera.rotation.y}
  }
  const channel=s.ready?s.begin(.45):undefined
  const shelter=channel&&s.filter(channel.bed,'lowpass',3650,.35)
  const rain=channel&&shelter&&s.samples.bed('rain',shelter,{gain:0,rate:.86},channel.sources)
  let rainLevel=0,rainCutoff=3650,closedRoom=false
  let motor:ReturnType<typeof s.samples.bed>|undefined
  let otherMotor:ReturnType<typeof s.samples.bed>|undefined
  let otherPan:StereoPannerNode|undefined
  let otherFilter:BiquadFilterNode|undefined
  let roadPan=.64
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
    const incoming=kind==='farHorn'||kind==='nearHorn'
    const pan=incoming?roadPan:(position?.pan??0)*.94,dist=position?.dist??0
    const gain=dist>4?Math.min(1,4/dist+.28):1
    switch(kind){
      case 'snare':case 'fall':case 'bite':case 'tear':case 'exhale':case 'inhale':case 'pulse':case 'gasp':
        attack(kind,pan,gain)
        return
    }
    const bus=s.at(pan,incoming?.12:kind==='sigh'?.24:.59,channel.mix)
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
      case 'coachDoor':
        s.layer(out,0,.77,.24,1890,540,'bandpass',.055,.14,1.1)
        s.metal(out,.24,.13,.93);s.knock(out,.64,.22,.79)
        break
      case 'coachLatch':
        s.metal(out,0,.124,1.22);s.knock(out,.045,.32,1.18)
        break
      case 'coachBrake':
        s.layer(out,0,1.24,.37,2370,272,'bandpass',.067,.29,.82)
        s.layer(out,.062,.57,.26,168,57,'sine',.065)
        break
      case 'seat':
        s.layer(out,0,.67,.12,840,1540,'bandpass',.077,.17,2.8)
        s.knock(out,.15,.12,.36)
        break
      case 'ticket':
        s.layer(out,0,.42,.11,4730,895,'bandpass',.018,.11,1.12)
        s.layer(out,.13,.21,.055,3620,1450,'bandpass',.012,.078)
        break
      case 'seatKnocks':
        for(const [t,length] of seatKnockPattern){
          s.knock(out,t,length,.63)
          s.layer(out,t,length+.14,.06,438,361,'sine',.008,.02)
        }
        break
      case 'pursuerStep':case 'pursuerClose':
        s.knock(out,0,.245,.61);s.knock(out,.14,.176,.45)
        if(kind==='pursuerClose'){
          s.samples.play('claws',out,{gain:.16,length:.39,rate:.91})
          s.layer(out,.025,.43,.14,728,245,'bandpass',.055,.10)
        }
        break
      case 'gateScrape':
        s.samples.play('claws',out,{gain:.46,length:.68,rate:.84})
        s.layer(out,.036,.73,.2,2760,1430,'bandpass',.08,.18,2.3)
        break
      case 'weakBell':case 'faintBell':case 'bellDrop':
        if(kind==='bellDrop')s.knock(out,0,.23,.91)
        for(const [hz,level] of [[1187,.055],[2221,.021],[3268,.012]]){
          const strength=kind==='faintBell'?.43:kind==='bellDrop'?1.1:.79
          s.layer(out,0,kind==='bellDrop'?.52:.26,level*strength,hz,hz-12,'sine',.004,.052)
        }
        if(kind==='bellDrop')s.metal(out,.38,.075,.45)
        break
      case 'strike':
        s.layer(out,0,.28,.075,1740,567,'bandpass',.012,.095,1.87)
        break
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
      case 'crockery':
        s.knock(out,0,.1,.86)
        for(const [at,pitch,volume] of [[.012,2920,.21],[.046,4380,.097],[.124,5133,.059],[.214,3280,.039]]){
          s.layer(out,at,.22,volume,pitch,pitch*.78,'triangle',.002,.066)
        }
        break
      case 'horn':case 'farHorn':case 'nearHorn':{
        const far=kind==='farHorn'
        const air=incoming?s.filter(out,'lowpass',far?735:2550,.52):out
        const level=far?.42:kind==='nearHorn'?.89:.75
        const range=far?{offset:.032,length:.86,rate:.91}:{offset:1.056,length:1.68,rate:.97}
        if(!s.samples.play('horn',air,{...range,gain:level})){
          for(const [delay,length] of [[0,.22],[.34,.37]])for(const f of [372,456])
            s.layer(air,delay,length+.1,level*.14,f*.95,f,'sawtooth',.025,length-.035)
        }
        break
      }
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
  function coach(cabin:number,motion:number,approach:number,pan=0){
    if(!channel||channel!==s.active)return
    roadPan=pan
    if(!motor&&(cabin>0||approach>0)){
      motor=s.samples.bed('engine',s.filter(channel.bed,'lowpass',920,.46),{gain:0,rate:.62,offset:2.53},channel.sources)
      otherPan=s.at(0,0,channel.bed)
      otherFilter=s.filter(otherPan,'lowpass',580,.44)
      otherMotor=s.samples.bed('engine',otherFilter,{gain:0,rate:.78,offset:4.83},channel.sources)
    }
    if(!motor||!otherMotor||!otherFilter||!otherPan)return
    s.smooth(motor.level,cabin*(.21+.16*motion),.18)
    s.smooth(motor.rate,.58+.32*motion,.25)
    s.smooth(otherMotor.level,approach*.54,.23)
    s.smooth(otherMotor.rate,.72+.23*approach,.22)
    s.smooth(otherFilter.frequency,580+approach*2500,.23)
    s.smooth(otherPan.pan,pan,.15)
  }
  return {effect,step,coach,weather(level:number,outside:boolean,closed:boolean){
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
