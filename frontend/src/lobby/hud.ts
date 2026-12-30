import {element as $} from '../ui/dom.ts'
export interface Prompt {
  floor:string
  line?:string
  verb?:string
  label?:string
  replay?:boolean
  talking?:boolean
  end?:boolean
  passage?:boolean
  fade?:number
}
export function hud(){
  const section=$('hall')
  const floorName=$('floorName'),hallLine=$('hallLine'),speaker=$('speaker'),hallVerb=$('hallVerb')
  const use=$('hallUse'),restart=$('replay'),alternate=$('hallAlternate'),shade=$('hallShade')
  function text(e:HTMLElement,value=''){
    if(e.textContent!==value)e.textContent=value
  }
  return ({floor,line,verb,label,replay,talking,end,passage,fade=0}:Prompt)=>{
    text(floorName,floor)
    text(hallLine,line)
    text(speaker,label)
    text(hallVerb,verb)
    if(use.hidden!==!verb)use.hidden=!verb
    if(restart.hidden!==!replay)restart.hidden=!replay
    text(alternate,end?'Ở lại Quỷ Xá':'Nghe lời dặn')
    const dialogue=String(!!talking),ended=String(!!end),opacity=String(fade)
    if(section.dataset.dialogue!==dialogue)section.dataset.dialogue=dialogue
    if(section.dataset.end!==ended)section.dataset.end=ended
    if(section.dataset.passage!==String(!!passage))section.dataset.passage=String(!!passage)
    if(shade.style.opacity!==opacity)shade.style.opacity=opacity
  }
}
