import {icon,type Icon} from './icons.ts'

export const button=(action:string,text:string,css='btn',i?:Icon)=>'<button class="'+css+'" data-do="'+action+'">'+(i?icon(i):'')+text+'</button>'
export const choice=(action:string,text:string)=>button(action,text+icon('arrow'),'choice')
export const actions=(...list:string[])=>'<div class="actions">'+list.join('')+'</div>'
export const back=button('back','Quay lại','plain','back')
export const title=(tag:string,name:string)=>'<div class="tag">'+tag+'</div><h2>'+name+'</h2>'
