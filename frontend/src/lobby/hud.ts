import {element as $} from '../ui/dom.ts'
export interface Prompt {
  floor:string
  line?:string
  verb?:string
  label?:string
  replay?:boolean
  talking?:boolean
  end?:boolean
  fade?:number
}
export function hud(){
  const section=$('hall')
  function text(id:string,value=''){
    const e=$(id)
    if(e.textContent!==value)e.textContent=value
  }
  return ({floor,line,verb,label,replay,talking,end,fade=0}:Prompt)=>{
    text('floorName',floor)
    text('hallLine',line)
    text('speaker',label)
    text('hallVerb',verb)
    $('hallUse').hidden=!verb
    $('replay').hidden=!replay
    text('hallAlternate',end?'Ở lại Quỷ Xá':'Nghe lại')
    if(section.dataset.dialogue!==String(!!talking))section.dataset.dialogue=String(!!talking)
    if(section.dataset.end!==String(!!end))section.dataset.end=String(!!end)
    $('hallShade').style.opacity=String(fade)
  }
}
