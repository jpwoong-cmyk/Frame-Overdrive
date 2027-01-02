// Measure the actual play area, including split-screen and the fullscreen host.
export const portrait=()=>window.innerHeight>=window.innerWidth

function prompt(turnBack){
 const box=document.createElement('dialog')
 box.id='rotateFrame'
 box.setAttribute('aria-labelledby','rotateTitle')
 box.innerHTML='<small>FRAME OVERDRIVE</small><h2 id="rotateTitle">Rotate to landscape</h2><p></p>'
 box.querySelector('p').textContent=turnBack?'Turn your device sideways to enter the garage.':'Gameplay paused. Turn your device sideways to continue.'
 if(turnBack){
  const button=document.createElement('button')
  button.textContent='Back to welcome'
  button.onclick=turnBack
  box.append(button)
 }
 box.oncancel=e=>{e.preventDefault();turnBack?.()}
 // The modal blocks pointer input. Also stop global game shortcuts while paused.
 box.onkeydown=e=>e.stopPropagation()
 document.body.append(box)
 box.showModal()
 return ()=>{box.close();box.remove()}
}

export function waitForLandscape(canCancel=false){
 if(!portrait())return Promise.resolve(true)
 return new Promise(resolve=>{
  const close=prompt(canCancel?()=>done(false):null)
  function resize(){if(!portrait())done(true)}
  function done(ok){
   window.removeEventListener('resize',resize)
   close()
   resolve(ok)
  }
  window.addEventListener('resize',resize)
 })
}

export function watchLandscape(clearInput,signal){
 let close=null
 function resize(){
  if(portrait()===!!close)return
  clearInput()
  if(close){close();close=null}
  else close=prompt(null)
 }
 window.addEventListener('resize',resize,{signal})
 signal?.addEventListener('abort',()=>close?.(),{once:true})
 resize()
 return ()=>!!close
}
