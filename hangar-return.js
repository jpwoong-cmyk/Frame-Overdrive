// Preserve the original standalone garage and field entry points.
(()=>{
 const url=new URL(location.href)
 if(url.searchParams.get('via')!=='hangar'||url.searchParams.get('mode')==='valley')return
 const test=url.searchParams.has('test'),equipment=url.searchParams.has('equipment')
 url.searchParams.delete('test');url.searchParams.delete('equipment')
 if(location.protocol!=='file:')history.replaceState(null,'',url)
 const header=document.querySelector('#studio header')
 const back=document.createElement('button')
 back.textContent='‹  Hangar'
 back.id='toHangar'
 back.style.cssText='pointer-events:auto;padding:6px 9px;color:white;background:#24333f;border-left:3px solid #ff803f;margin-top:8px;font-size:12px'
 const home=new URL('login.html#hangar',url)
 if(url.searchParams.has('build'))home.searchParams.set('build',url.searchParams.get('build'))
 back.onclick=()=>location.replace(home.href)
 header.append(back)
 const launch=document.getElementById('launchField')
 function ready(){
  if(launch.disabled)return
  observer.disconnect()
  if(equipment)document.getElementById('showStorage').click()
  if(test)document.getElementById('enter').click()
 }
 const observer=new MutationObserver(ready)
 observer.observe(launch,{attributes:true,attributeFilter:['disabled']})
 ready()
})()
