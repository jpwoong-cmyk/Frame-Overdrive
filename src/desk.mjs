import {profiles,verbs} from './crew.mjs'
export const status=a=>a.post?'Posted · '+a.post:a.failed?'Save failed':a.goal?.kind==='repair'?'Walking to repairs':a.goal?.kind==='train'?'Going to practice':a.goal?'On the move':a.chat?'Chatting with '+profiles[a.chat.with].name:a.kind==='repair'?(a.condition>=100?'Ready':'Repairing '+Math.floor(a.service*100)+'%'):verbs[a.kind]
export function crewDesk(hud,crew,onChange,go,onRepair,observe,deploy){
 const dialog=document.createElement('dialog')
 dialog.id='personnel';dialog.setAttribute('aria-labelledby','deskName')
 dialog.innerHTML='<div class="deskhead"><div><b>PERSONNEL</b><h2 id="deskName"></h2></div><button id="closeDesk" aria-label="Close">×</button></div><p id="blurb"></p><div id="list"></div><p id="message" role="status"></p>'
 hud.append(dialog)
 const find=s=>dialog.querySelector(s)
 find('#closeDesk').onclick=()=>dialog.close()
 let current,stamp=''
 function draw(){
  const hiring=current==='recruit',service=current==='repair'
  const n=crew.actors.length,active=crew.servicing()
  find('#deskName').textContent=hiring?'Starter companion':service?'Companion repairs':'Off duty'
  find('#blurb').textContent=hiring?(n?'Your starter is already assigned. Additional recruitment is closed.':'One Steel companion is ready to join you.'):service?'Select a companion for a diagnostic scan and repair. One Frame at a time.':'Select a companion to go and see what they’re doing.'
  const list=find('#list'),focusId=document.activeElement?.dataset.crew
  list.replaceChildren()
  if(!n&&!hiring){
   const msg=document.createElement('p');msg.textContent='Your crew is empty. Claim your starter at the Recruit terminal.'
   const b=document.createElement('button');b.textContent='Walk to crew terminal';b.onclick=()=>{dialog.close();go('recruit')}
   list.append(msg,b)
  }
  for(const [id,p] of profiles.entries()){
   const a=crew.actors.find(o=>o.id===id)
   if(hiring?id!==crew.starterId:!a)continue
   const row=document.createElement('div')
   row.className='person';row.style.setProperty('--tone',p.color)
   row.innerHTML='<div><strong>'+p.name+'</strong> <small>'+p.type+'</small><p>'+(hiring?p.intro:status(a))+'</p><span>Condition '+(a?.condition??100)+'%</span></div>'
   const btn=document.createElement('button')
   btn.dataset.crew=id;btn.textContent=hiring?a?a.post?'Posted':'Joined':'Claim':a.post?'Deploy':service?a.condition===100?'Ready':a===active?'In service':'Repair':'Find'
   btn.disabled=hiring?!!a:!a.post&&service&&(a.condition===100||!!active||crew.busy(a))
   btn.onclick=()=>{
    if(!hiring&&a.post){dialog.close();deploy();return}
    if(!hiring&&!service){dialog.close();go(a);return}
    try{
     if(hiring){if(!crew.recruit(id))return;find('#message').textContent=p.name+' joined the crew.'}
     else{if(!crew.request(id)){find('#message').textContent='Waiting for the cradle to clear.';return}dialog.close();onRepair(a);return}
     onChange();draw()
    }catch{find('#message').textContent='Could not save this crew on the device.'}
   }
   if(!hiring&&!service&&a.drilling){btn.textContent='Watch';btn.onclick=()=>{dialog.close();observe()}}
   row.append(btn);list.append(row)
  }
  if(focusId!=null){
   const next=list.querySelector('[data-crew="'+focusId+'"]:enabled')||list.querySelector('button:enabled')||find('#closeDesk')
   next.focus({preventScroll:true})
  }
  stamp=key()
 }
 function key(){return crew.actors.map(a=>a.id+status(a)+a.condition+String(a.drilling)).join('/')}
 return {show(id){current=id;find('#message').textContent='';draw();dialog.showModal()},
  update(){if(dialog.open&&current!=='recruit'&&stamp!==key())draw()},dialog}
}
