const shapes = {
  villa:'<path d="M2 21h20M3 21V10l4-4v15m10 0V6l4 4v11M6 9l6-7 6 7M10 21v-7h4v7M12 6v4m-2-2h4M5 13v2m14-2v2"/>',
  people:'<circle cx="9" cy="8" r="3.4"/><path d="M2 20v-1a7 5 0 0 1 14 0v1m-1-15a3.4 3.4 0 0 1 0 6.5m3 3c3 1 4 3 4 5"/>',
  letter:'<path d="M2 5h20v14H2zM2 5l10 9L22 5M2 19l7-7m6 0 7 7"/>',
  feather:'<path d="M3 21 16 8m-9 9 1-6 7-8a4.3 4.3 0 0 1 6 6l-3 3h-4l2 2-3 3Z"/>',
  pen:'<path d="m4 16 13-13 4 4-13 13-5 1zM14 6l4 4"/>',
  skip:'<path d="m4 6 6 6-6 6m9-12 6 6-6 6"/>',
  play:'<path d="M5.5 3.5 20 12 5.5 20.5Z" fill="currentColor" stroke-linejoin="round"/>',
  book:'<path d="M12 6c-3-2-7-2-10-1v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14"/>',
  gear:'<path d="m10 2-.6 2.6-2.1 1.2-2.6-.7-2.1 3.6L4.5 11v2l-1.9 2.3 2.1 3.6 2.6-.7 2.1 1.2.6 2.6h4l.6-2.6 2.1-1.2 2.6.7 2.1-3.6-1.9-2.3v-2l1.9-2.3-2.1-3.6-2.6.7-2.1-1.2L14 2Z"/><circle cx="12" cy="12" r="3.3"/>',
  phones:'<path d="M3 16v-4a9 9 0 0 1 18 0v4"/><rect x="3" y="12" width="4.5" height="9" rx="2"/><rect x="16.5" y="12" width="4.5" height="9" rx="2"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  shrink:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  sound:'<path d="M2 9h4l6-5v16l-6-5H2ZM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute:'<path d="M2 9h4l6-5v16l-6-5H2ZM16 9l6 6m0-6-6 6"/>',
  jade:'<path d="M12 1 20 12 12 23 4 12Z"/><path d="m12 5 4.5 7-4.5 7L7.5 12Z" fill="currentColor"/>',
  pause:'<path stroke-width="3" d="M8 5v14m8-14v14"/>',
  hand:'<path d="M7 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v8-5a1.5 1.5 0 0 1 3 0v9a6 6 0 0 1-6 6h-1c-3 0-4-1-6-4l-3-5c-1-2 1-3 2-2l2 2Z"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  arrow:'<path d="M2 12h19m-7-7 7 7-7 7"/>',
  back:'<path d="M22 12H3m7-7-7 7 7 7"/>'
}
export type Icon = keyof typeof shapes
export function icon(key:Icon) {
  return '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65">'+shapes[key]+'</svg>'
}
export function paint() {
  for(const el of document.querySelectorAll<HTMLElement>('[data-i]')) el.innerHTML=icon(el.dataset.i as Icon)
  const brush=document.createElement('canvas')
  brush.width=960; brush.height=190
  const c=brush.getContext('2d')!
  const rand=Math.random
  c.translate(0,14);c.transform(1,-.016,0,1,0,0)
  for(let j=0;j<1800;j++){
    let y=(rand()-.5)*147, a=Math.abs(y)/74
    let x=23+rand()*70 + 50*a*a-20*Math.sin(y/23), r=810+rand()*110-210*a*a
    c.lineWidth=rand()*4
    c.strokeStyle='rgba('+(100+Math.floor(rand()*70))+',14,13,'+(.14+rand()*.48)*(1-a*.72)+')'
    c.beginPath();c.moveTo(x,y+89);c.quadraticCurveTo(330,y+73+rand()*11,r,86+y*.89+8*Math.cos(y*.123)+rand()*9);c.stroke()
  }
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<11500;i++) {
    c.fillStyle='rgba(0,0,0,'+Math.pow(rand(),3)+')'
    c.fillRect(rand()*960,rand()*170,rand()**6*10+1,rand()*2)
  }
  document.documentElement.style.setProperty('--brush','url('+brush.toDataURL()+')')
}
