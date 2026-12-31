// Track pointer IDs independently so movement, aim and fire work at the same time.
export function rangeInput(surface,actions){
 const $=id=>document.getElementById(id)
 const keys=new Set(),held=new Map(),stick=$('drivePad'),thumb=$('driveThumb')
 const input={x:0,y:0,pressed:false,jump:false}
 const down=(...codes)=>codes.some(c=>keys.has(c))
 const has=action=>Array.from(held.values()).includes(action)
 const clearPad=()=>{input.x=input.y=0;thumb.style.transform=''}
 function release(){
  keys.clear();held.clear();clearPad();input.jump=input.pressed=false
  for(const n of document.querySelectorAll('#arena .held'))n.classList.remove('held')
 }
 function bindHold(id,action){
  const el=$(id)
  el.onpointerdown=e=>{
   if(e.button!==0)return
   e.preventDefault();el.setPointerCapture(e.pointerId)
   held.set(e.pointerId,action);el.classList.add('held')
   if(action==='fire')input.pressed=true
   if(action==='jump')input.jump=true
  }
  el.onpointercancel=el.onpointerup=el.onlostpointercapture=e=>{
   held.delete(e.pointerId)
   if(!has(action))el.classList.remove('held')
  }
  el.onclick=e=>{if(!e.detail){if(action==='jump')input.jump=true;if(action==='fire')input.pressed=true}}
 }
 bindHold('shoot','fire')
 bindHold('leap','jump')
 const handleStick=e=>{
  const box=stick.getBoundingClientRect(),radius=box.width*.34
  const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
  const size=Math.max(radius,Math.hypot(x,y))
  input.x=x/size;input.y=-y/size
  thumb.style.transform='translate('+input.x*radius+'px,'+(-input.y*radius)+'px)'
 }
 stick.onpointerdown=e=>{
  if(has('stick'))return
  held.set(e.pointerId,'stick');stick.setPointerCapture(e.pointerId);handleStick(e)
 }
 stick.onpointermove=e=>{if(held.get(e.pointerId)==='stick')handleStick(e)}
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
  if(held.get(e.pointerId)==='stick'){held.delete(e.pointerId);clearPad()}
 }
 window.addEventListener('keydown',e=>{
  if(document.getElementById('results').open||!actions.active()||e.ctrlKey||e.metaKey||e.altKey)return
  const k=e.code
  if(k==='Escape'){if(document.pointerLockElement!==surface)actions.exit();return}
  if(e.target.tagName==='SELECT')return
  if(['Space','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
  keys.add(k)
  if(e.repeat)return
  if(k==='Space')input.jump=true
  if(k==='KeyF')input.pressed=true
  if(k==='KeyQ'||k==='KeyE')actions.cycle(k==='KeyE'?1:-1)
  if(/^Digit[0-8]$/.test(k))actions.choose(+k.slice(-1))
  if(k==='KeyR')actions.reset()
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',release)
 return {release,held,tap(){input.pressed=true},read(){
  const x=input.x+Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'))
  const y=input.y+Number(down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown'))
  const sprint=down('ShiftLeft','ShiftRight')||Math.hypot(input.x,input.y)>.8
  const fire=down('KeyF')||has('fire')||input.pressed
  const jump=input.jump
  input.jump=input.pressed=false
  return {x,y,sprint,fire,jump}
 }}
}
