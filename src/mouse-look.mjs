// Request pointer lock on the gesture that opens the arena. In embedded viewers
// without pointer lock, movement inside the canvas still turns the camera.
export function mouseLook(canvas,button,input,active,turn){
 let aiming=false,drag=null,wasLocked=false,pending=false
 const locked=()=>document.pointerLockElement===canvas
 function label(){
  button.textContent=aiming?'Esc · Cursor':'Mouse look'
  button.setAttribute('aria-pressed',String(aiming))
  button.title=aiming?'Release cursor (Esc or M)':'Resume mouse look (M)'
 }
 function release(){
  aiming=false;pending=false;drag=null;input.release()
  if(locked())document.exitPointerLock()
  label()
 }
 function capture(event){
  if(!active()||event?.pointerType==='touch'||event?.sourceCapabilities?.firesTouchEvents)return
  if(!event?.pointerType&&matchMedia('(pointer:coarse)').matches)return
  aiming=true;label()
  if(!locked()&&canvas.requestPointerLock){
   // Ignore the synthetic mouse move sent when the browser recentres the pointer.
   pending=true
   try{canvas.requestPointerLock()?.catch(()=>{pending=false})}catch{pending=false}
  }
 }
 function toggle(e){if(aiming)release();else capture(e)}
 button.onclick=toggle
 document.addEventListener('pointerlockerror',()=>{pending=false})
 document.addEventListener('pointerlockchange',()=>{
  pending=false
  if(locked()){
   if(!active()||!aiming){document.exitPointerLock();return}
   wasLocked=true
  }else if(wasLocked){
   wasLocked=false;aiming=false;input.release()
  }
  label()
 })
 document.addEventListener('mousemove',e=>{
  if(active()&&aiming&&!pending&&(locked()||e.target===canvas))turn(e.movementX,e.movementY)
 })
 window.addEventListener('keydown',e=>{
  if(!active()||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='KeyM')toggle(e)
 })
 window.addEventListener('blur',()=>{if(active())release()})
 canvas.addEventListener('mousedown',e=>{
  if(!active()||e.button!==0||e.sourceCapabilities?.firesTouchEvents)return
  if(!aiming){capture(e);return}
  input.held.set('mouse','fire');input.tap()
 })
 window.addEventListener('mouseup',e=>{if(e.button===0)input.held.delete('mouse')})
 canvas.addEventListener('pointerdown',e=>{
  if(!active()||e.pointerType==='mouse')return
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
 })
 canvas.addEventListener('pointermove',e=>{
  if(!active()||drag?.id!==e.pointerId)return
  turn(e.clientX-drag.x,e.clientY-drag.y)
  drag.x=e.clientX;drag.y=e.clientY
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null})
 }
 label()
 return {capture,release,enabled:()=>aiming}
}
