import type {HorrorSound} from '../audio/sound.ts'
import type {Clip,Playback} from '../audio/samples.ts'
import {scream} from '../audio/voices.ts'
import {play, type Effect as CommonEffect} from '../audio/effects.ts'
import type {Ambience} from '../audio/ambience.ts'
import type {Place} from './stage.ts'

type Bed = Ambience['rain']
export interface Mix extends Ambience {
  name: Place
  crawler?:{pan:StereoPannerNode; air:BiquadFilterNode; mouth:GainNode}
  drive?:{bed:GainNode;engine:OscillatorNode;motor:Bed}
  chase?:GainNode; idle?:Bed
}

function echo(sound:HorrorSound,to:AudioNode,time:number,level:number){
  const node=sound.ctx.createDelay(1)
  node.delayTime.value=time
  node.connect(sound.gain(to,level))
  return node
}
export function streetNoise(sound:HorrorSound,scene:Mix,inside:boolean){
  const mix=scene.bed
  const rain=sound.filter(mix,'lowpass',inside?1720:6340,.14)
  for(const side of [-1,1]){
    const out=sound.at(side*.68,0,rain)
    sound.loop(sound.gain(out,inside?.007:.013))
    const runoff=sound.filter(out,'bandpass',side===1?870:1240,1)
    sound.loop(sound.gain(runoff,inside?.009:.019))
    sound.modulate(runoff.frequency,.27,104)
  }
  if(!inside){
    scene.idle=sound.samples.bed('engine',sound.filter(mix,'lowpass',1240,.2),
      {gain:.19,offset:6.1,rate:.58},scene.sources)
    const motor=sound.filter(mix,'lowpass',186,.06)
    const idle=sound.gain(motor,.029)
    sound.modulate(idle.gain,13,.012)
    sound.modulate(idle,39,1,'sawtooth')
  }
}
export function diesel(sound:HorrorSound,scene:Mix){
  const mix=scene.bed
  const bed=sound.gain(mix,.91)
  const motor=sound.filter(bed,'lowpass',286,0)
  const idle=sound.gain(motor,.036)
  sound.modulate(idle.gain,16.4,.019)
  const engine=sound.modulate(idle,39,1,'sawtooth')
  sound.modulate(engine.frequency,1.15,1.4)
  const start=sound.ctx.currentTime
  engine.frequency.setValueAtTime(39,start)
  engine.frequency.linearRampToValueAtTime(81,start+2.33)
  engine.frequency.linearRampToValueAtTime(65,start+3.41)
  const road=sound.filter(bed,'bandpass',154,.65)
  sound.loop(sound.gain(road,.15))
  sound.modulate(road.frequency,.47,35)
  const hiss=sound.filter(bed,'bandpass',617,1.8)
  sound.loop(sound.gain(hiss,.036))
  sound.modulate(hiss.frequency,.131,384)
  const recording=sound.samples.bed('engine',bed,{gain:.66,rate:.65,offset:2.53},scene.sources)
  scene.drive={bed,engine,motor:recording}
}
export type Effect =
  | CommonEffect | 'ambush' | 'pound'
  | 'splinter' | 'pursuit' | 'scramble' | 'grab' | 'pulse' | 'writing'
  | 'tension' | 'ink' | 'fabric' | 'horn' | 'roof' | 'gasp'
  | 'rattle' | 'crawl' | 'lunge' | 'snarl' | 'reach' | 'shock'
  | 'scrape' | 'glass' | 'shatter' | 'silence' | 'swish' | 'swerve'
  | 'brakes'

export function playEffect(sound:HorrorSound,scene:Mix,name:Effect,pan:number) {
  if(name==='door') return play(sound,name,pan,scene.name==='bus'?'metal':scene.name==='villa'?'heavy':'wood')
  if(name==='paper'||name==='whisper'||name==='scare') return play(sound,name,pan)
  const out=sound.at(pan, .58, scene.mix)
  const line=sound.layer.bind(sound,out)
  const now=sound.ctx.currentTime
  const drive=scene.drive
  const mouth=scene.crawler?.mouth||out
  const sample=(key:Clip,options:Playback,channel:AudioNode=out)=>sound.samples.play(key,channel,options)
  switch(name){
    case 'ambush':
      // Play the first sharp transient on contact, with no slow ramp in.
      sound.knock(out,0,.23,.64)
      line(.002,.72,.23,124,39,'sine',.003,.025)
      sample('glass',{offset:.124,length:.45,gain:.42,rate:1.23})
      if(!sample('wail',{offset:.219,rate:.78,length:1.12,gain:.68,tail:.38}))scream(sound,out,false)
      break
    case 'pound':
      sound.knock(out,0,.207,.82)
      sample('wood',{offset:1.64,gain:.81,rate:.69})
      sample('glass',{offset:.113,length:.66,gain:.44,rate:.87})
      line(.028,.4,.14,3830,465,'bandpass')
      break
    case 'splinter':
      sample('glass',{offset:.094,rate:.92,gain:.95})
      sample('claws',{offset:.61,gain:.54,length:1.62,rate:1.18,delay:.13})
      sample('wail',{offset:1.65,length:1.57,gain:.41,rate:.69,delay:.067,tail:.38})
      line(0,.9,.26,132,37,'sine',.005,.075)
      line(0,.91,.32,4660,375,'lowpass',.003,.047)
      break
    case 'pursuit':
      if(scene.chase)sound.smooth(scene.chase.gain,0,.022)
      scene.chase=sound.gain(scene.mix,1)
      sample('pursuit',{gain:.81,rate:.94},scene.chase)
      break
    case 'scramble':
      sample('claws',{offset:.53,gain:.79,rate:1.19,length:2.37})
      sample('throat',{offset:.26,length:1.61,rate:.78,gain:.57,delay:.57})
      sound.knock(out,.03,.17,.56)
      sound.knock(out,.36,.108,.64)
      break
    case 'grab':
      sample('wail',{offset:.229,length:1.02,gain:.71,rate:1.03,tail:.41})
      sample('throat',{offset:2.79,length:.95,gain:.59,rate:.75,tail:.45})
      sound.knock(out,0,.23,.49)
      line(0,1.01,.24,117,28,'sine',.005,.11)
      break
    case 'pulse':
      line(0,.38,.137,74,32,'sine',.012)
      line(.17,.27,.102,84,41,'triangle',.011)
      break
    case 'writing':
      sample('rise',{offset:.29,length:3.71,rate:.57,gain:.17,fade:.56,tail:.67},scene.bed)
      break
    case 'tension':
      sample('rise',{offset:.13,gain:.385,rate:.992,fade:.73,tail:.024},scene.bed)
      break
    case 'ink':{
      // A watery pop and the fibres of wet paper pulling apart.
      const pitch=.86+Math.random()*.36
      line(.036,.15,.032,420*pitch,1150*pitch,'sine',.004)
      line(.29,.23,.028,223*pitch,633*pitch,'sine',.009)
      line(.3,.36,.087,2010,570,'bandpass',.017,.015,1.4)
      line(0,.098,.067,2650,680,'bandpass')
      line(.11,.44,.072,1990,776,'bandpass',.058,.1,4)
      break
    }
    case 'fabric':
      if(!sample('breath',{offset:2.22,length:1.03,gain:1.05,rate:1.23}))sound.breathe(out,0,.152,.89)
      line(.12,.622,.17,2260,376,'bandpass',.144,.062)
      line(.08,.521,.126,121,52,'sine',.084)
      line(.24,.861,.031,394,174,'triangle',.084,.086)
      break
    case 'horn':{
      // The first pair comes through the apartment window. The driverless
      // bus calls again in the street, brighter and closer to the listener.
      const close=scene.name==='street'
      const air=sound.filter(out,'lowpass',close?6200:2320,-.6)
      air.connect(echo(sound,out,close?.072:.116,close?.1:.18))
      if(scene){
        scene.bed.gain.setTargetAtTime(.43,now,.018)
        scene.bed.gain.setTargetAtTime(1,now+.74,.2)
      }
      const pair=close
        ? {offset:1.056,rate:.97,gain:1.47}
        : {offset:.032,length:.86,rate:.91,gain:1.25}
      if(sample('horn',pair,air))break
      // Preserve the two distinct attacks if decoding is slow or unavailable.
      for(const [t,d] of [[0,close?.23:.14],[close?.43:.29,.28]]){
        for(const pitch of [372,456]){
          const hz=pitch*pair.rate
          const src=sound.layer(air,t,d+.086,.127,hz*.94,hz,'sawtooth',.012,d-.012)
          src.frequency.linearRampToValueAtTime(hz,now+t+.018)
          src.frequency.setValueAtTime(hz,now+t+d)
          src.frequency.linearRampToValueAtTime(hz*.96,now+t+d+.06)
        }
        sound.layer(air,t,d+.09,.073,1330,717,'bandpass',.01,d-.01)
      }
      break
    }
    case 'roof':{
      sample('slam',{rate:drive?.72:1.07,gain:drive?.67:.51,offset:.062})
      sound.knock(out,.039,.156,.62)
      line(0,.91,.151,116,32,'sine')
      break
    }
    case 'gasp':
      if(!sample('breath',drive ?
        {offset:3.29,length:3.14,gain:1.13,rate:.94} :
        {offset:2.19,length:2.97,gain:1.24,rate:1.13}))sound.breathe(out,0,.26,1.1)
      break
    case 'rattle':
      sample('claws',{offset:3.06,length:.93,rate:.72+Math.random()*.48,gain:.22})
      sound.metal(out,.05,.031,.31)
      break
    case 'crawl':
      sample('claws',{offset:1.45,length:1.79,gain:.75,rate:1.21},mouth)
      break
    case 'lunge':
    case 'snarl':{
      const front=name==='lunge'
      if(!sample('throat',front?
        {offset:1.12,length:.75,rate:.69,gain:.68,tail:.093}:
        {offset:.24,length:1.64,rate:.71+Math.random()*.31,gain:.58,tail:.24},mouth)){
        sound.breathe(mouth,0,.26,.79)
      }
      break
    }
    case 'reach':
      sample('claws',{offset:1.54,length:1.51,rate:.75,gain:.42},mouth)
      line(.03,.7,.063,1640,351,'bandpass',.09,.05)
      break
    case 'shock':
      sample('rise',{offset:7.47,length:2.32,gain:.32,rate:.58,tail:1.45})
      sample('throat',{offset:3.05,length:1.88,gain:.34,rate:.59,tail:.47})
      line(0,1.54,.19,109,32,'sine',.027,.061)
      line(.03,1.67,.32,1380,107,'bandpass',.028,.05)
      break
    case 'scrape':{
      const speed=.85+Math.random()*.27
      if(!sample('claws',{offset:.43,length:3.33,rate:speed,gain:.84},mouth))sound.breathe(out,.08,.21,.76)
      for(const [j,f] of [927,1293,1608].entries()){
        const r=line(j*.034,.81,.014,f,f*.39,'triangle',.074,.16)
        r.frequency.setValueAtTime(f,now+.12)
        r.frequency.linearRampToValueAtTime(f*.66,now+.257)
        r.frequency.linearRampToValueAtTime(f*.77,now+.39)
        r.frequency.linearRampToValueAtTime(f*.31,now+.77)
      }
      line(.12,.72,.116,4970,1100,'bandpass',.051,.182,5)
      break
    }
    case 'glass':
    case 'shatter':{
      const broken=name==='shatter'
      if(broken&&drive)sound.smooth(scene.bed.gain,1,.017)
      const rate=.74+Math.random()*.61
      const recorded=sample('glass',broken?
        {offset:.092,rate:.96,gain:.81}:
        {offset:.15+Math.random()*.25,length:.34,rate:rate*1.22,gain:.24,tail:.13})
      const h=broken?(recorded?.58:1):.33+Math.random()*.18
      sound.knock(out,0,h*.32,.72+Math.random()*.55)
      line(.008,broken?.45:.16,(broken?.42:.28)*h,5030*rate,1240,'bandpass',.002,.01)
      if(!broken)line(0,.26,.068,630*rate,287*rate,'triangle',.002,.009)
      line(.025,broken?.87:.31,.21*h,118,37,'sine',.003,.023)
      for(let i=0;i<(recorded?(broken?11:4):(broken?39:8));i++){
        const start=.008+Math.random()**2*(broken?.89:.183)
        const hz=1460+Math.random()*5920
        line(start,.082+Math.random()*.32,h*.021,hz,hz*.91,'sine',.002)
        line(start,.091,h*.09,hz,hz*.57,'bandpass',.001,.01,6)
      }
      if(broken){
        line(0,1.55,.235,7200,145,'lowpass',.003,.069)
        line(0,1.27,.2,86,29,'sine',.008,.033)
        if(!sample('throat',{offset:1.98,gain:.76,rate:.71,delay:.095},mouth))scream(sound,out,true)
      }
      break
    }
    case 'silence':
      if(drive)sound.smooth(scene.bed.gain,.012,.039)
      break
    case 'swish':
      line(.005,.58,.39,442,3071,'bandpass',.067,.017)
      if(!sample('breath',{offset:5.42,length:1.01,rate:1.21,gain:1.14,delay:.091}))sound.breathe(out,.14,.34,.62)
      break
    case 'swerve':
      if(drive){
        const pitch=drive.engine.frequency
        pitch.setValueAtTime(66,now)
        pitch.linearRampToValueAtTime(102,now+1.03)
        pitch.linearRampToValueAtTime(72,now+2.21)
      }
      sample('claws',{offset:1.5,length:2.6,rate:1.35,gain:.75})
      line(0,1.35,.042,720,382,'triangle',.11,.38)
      line(0,1.69,.31,2313,379,'bandpass',.096,.35)
      sound.metal(out,.11,.16,.63)
      sound.knock(out,.36,.22,.58)
      break
    case 'brakes':
      if(drive){
        drive.engine.frequency.linearRampToValueAtTime(37,now+2.58)
        sound.smooth(drive.bed.gain,.32,.47)
        line(.18,2.34,.038,1640,214,'triangle',.63,.35)
        sound.metal(out,2.24,.107,.68)
      }
      line(drive?1.49:0,1.681,.24,3097,451,'bandpass',.065,.34)
      sound.metal(out,.077,.08,.47)
      break
  }
}
