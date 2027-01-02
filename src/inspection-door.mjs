import {page} from './pages.mjs'

// Keep the viewer's model cache and WebGL scene separate from the live pilot.
export function inspectionDoor(available,refresh){
 const door=document.createElement('dialog')
 door.id='framePreview'
 door.setAttribute('aria-label','FRAME viewer')
 door.style.cssText='inset:0;margin:0;padding:0;width:100%;height:100%;max-width:100%;max-height:100%;border:0;background:#0a1118'
 document.body.append(door)
 function close(){
  if(!door.open)return
  door.close()
  door.replaceChildren()
  refresh()
 }
 door.oncancel=e=>{e.preventDefault();close()}
 window.addEventListener('message',e=>{
  if(door.open&&e.source===door.firstChild?.contentWindow&&e.origin===location.origin&&e.data==='frame-viewer-close')close()
 })
 window.addEventListener('keydown',e=>{
  if(e.key!=='F8'&&!(e.key==='Escape'&&door.open))return
  if(!door.open&&!available())return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.repeat)return
  if(door.open)return close()
  const frame=document.createElement('iframe')
  frame.title='FRAME viewer'
  frame.style.cssText='display:block;width:100%;height:100%;border:0'
  frame.src=page('inspection.html')
  door.append(frame)
  door.showModal()
  window.dispatchEvent(new Event('blur'))
  refresh()
  frame.focus()
 },true)
 return door
}
