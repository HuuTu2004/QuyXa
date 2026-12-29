import {element as $} from './dom.ts'
const cleanName = (value:string|null) => (value || '').normalize('NFC').replace(/\p{C}/gu,'').replace(/\s+/gu,' ').trim()

function readName(){
  try {
    const name = cleanName(localStorage.getItem('qx-name'))
    if(name.length <= $<HTMLInputElement>('nameInput').maxLength) return name
  } catch { /* Storage may be unavailable for local files or private windows. */ }
  return ''
}

function saveName(){
  const input = $<HTMLInputElement>('nameInput')
  const name = cleanName(input.value)
  if(!name || !/[^\p{C}\p{Z}\p{M}]/u.test(name)){
    input.setAttribute('aria-invalid','true')
    $('nameError').textContent = 'Hãy nhập tên của bạn để ghi danh.'
    input.focus()
    return ''
  }
  try {
    localStorage.setItem('qx-name',name)
    $('storageWarning').hidden = readName() === name
  } catch {
    $('storageWarning').hidden = false
  }
  return name
}

function profile(name:string,editing:boolean){
  $('playerName').textContent = name
  $('registration').hidden = !editing
  $('editName').hidden = $('menuNav').hidden = editing
  $<HTMLInputElement>('nameInput').value = name
  $<HTMLInputElement>('nameInput').removeAttribute('aria-invalid')
  $('nameError').textContent = ''
  $('cancelName').hidden = !name
  $('register').querySelector('span')!.textContent = name ? 'Lưu và bắt đầu' : 'Ghi danh'
  if(editing && (name || !matchMedia('(pointer: coarse)').matches)){
    $<HTMLInputElement>('nameInput').focus({preventScroll:true})
    $<HTMLInputElement>('nameInput').select()
  }
}

interface ProfileEvents {
  editing(value: boolean): void
  saved(firstVisit: boolean): void
}

export function bindProfile(events: ProfileEvents) {
  let name = readName()
  let editing = false

  function edit(value: boolean) {
    editing = value
    profile(name, value)
    events.editing(value)
  }

  edit(!name)
  $('editName').addEventListener('click', () => edit(true))
  $('cancelName').addEventListener('click', () => edit(false))
  $('nameInput').addEventListener('input', () => {
    $('nameInput').removeAttribute('aria-invalid')
    $('nameError').textContent = ''
  })
  $('registration').addEventListener('submit', event => {
    event.preventDefault()
    if (!editing) return
    const next = saveName()
    if (!next) return
    const firstVisit = !name
    name = next
    edit(false)
    events.saved(firstVisit)
  })
  return {edit, get name() { return name }}
}
