import {moodOf} from './personality.mjs'
import {profiles,verbs} from './crew.mjs'
import {label,activate,inventory,validName} from './recovery.mjs'
import {repairCost,repairPrice} from './economy.mjs'
import {balance} from './wallet.mjs'
import {flush} from './cloud.mjs'
import {condition} from './integrity.mjs'
export const status=a=>a.post?'Posted · '+a.post:a.reserve?'In storage':a.condition<=1?'Repairs required':a.failed?'Save failed':a.goal?.kind==='repair'?'Walking to repairs':a.goal?.kind==='train'?'Going to practice':a.goal?'On the move':a.chat?'Chatting':a.kind==='repair'?(a.condition>=100?'Ready':'Repairing '+Math.floor(a.service*100)+'%'):verbs[a.kind]
export function crewDesk(hud,crew,onChange,go,onRepair,observe,deploy){
 const dialog=document.createElement('dialog')
 dialog.id='personnel';dialog.setAttribute('aria-labelledby','deskName')
 dialog.innerHTML='<div class="deskhead"><div><b>PERSONNEL</b><h2 id="deskName"></h2></div><button id="closeDesk" aria-label="Close">×</button></div><p id="blurb"></p><p id="message" role="status"></p><div id="list"></div>'
 hud.append(dialog)
 const find=s=>dialog.querySelector(s),list=find('#list'),message=find('#message')
 find('#closeDesk').onclick=()=>dialog.close()
 let current,stamp='',saving=false
 function node(parent,tag,text){
  const n=document.createElement(tag);n.textContent=text;parent.append(n);return n
 }
 function row(title,subtitle,description,tone){
  const r=node(list,'div','');r.className='person';r.style.setProperty('--tone',tone)
  const info=node(r,'div','')
  node(info,'strong',title);node(info,'small','  '+subtitle);node(info,'p',description)
  const actions=node(r,'div','');actions.className='crewActions'
  return {info,actions}
 }
 function button(parent,title,action){
  const b=node(parent,'button',title)
  b.onclick=async()=>{
   if(saving)return
   message.textContent=''
   try{await action()}catch(e){message.textContent=e.message||'Could not save this change.'}
  }
  return b
 }
 function naming(info,title,value=''){
  const input=node(info,'input','');input.placeholder='Companion name';input.value=value;input.maxLength=20
  input.setAttribute('aria-label',title+' name')
  return ()=>{
   const name=input.value.trim()
   if(!validName(name))throw Error('Use 1–20 letters, numbers, spaces, dots, underscores or dashes.')
   return name
  }
 }
 function refresh(){onChange();draw()}
 function draw(){
  const hiring=current==='recruit',service=current==='repair'
  const {pilot,storage,actors}=crew,n=actors.length,active=crew.servicing()
  find('#deskName').textContent=hiring?'Starter companion':service?'Repairs & chassis':'Crew'
  find('#blurb').textContent=hiring?crew.starterLost?'Starter lost on deployment. Recover a chassis in World.':'Name your starter here. Recover more chassis in World.':service?
   balance(pilot,storage)+' OD · Restore a recovered chassis for '+repairCost+' OD. FrameX or FrameZ armour adds 5 OD.':
   crew.activeCount()+' / 4 active · Stored Frames stay at HQ. Posted Frames fight independently.'
  const focusId=document.activeElement?.dataset.crew
  list.replaceChildren()
  if(service){
   const hulls=inventory(pilot,storage).chassis||[]
   node(list,'h3','Recovered chassis · '+hulls.length)
   for(const hull of hulls){
    const title='Frame'+hull.origin+' · '+hull.serial.slice(0,6)
    const {info,actions}=row(title,hull.parts[4]?'DISABLED':'WRECK',condition(hull.parts)+'% integrity · Traits revealed on activation','#ff985f')
    const read=naming(info,title)
    const choice=node(info,'select','')
    choice.setAttribute('aria-label',title+' armour')
    for(const [value,text] of [['','Steel · 25 OD'],['X','FrameX · 30 OD'],['Z','FrameZ · 30 OD']])choice.add(new Option(text,value))
    const b=button(actions,'Repair · '+repairCost+' OD',async()=>{
     const name=read()
     saving=true;b.disabled=true
     try{
      await flush()
      const a=activate(pilot,storage,hull.serial,name,Math.random,choice.value||null)
      crew.addRecovered(a);refresh()
      message.textContent=name+' restored. Open Crew to activate.'
      await flush()
     }finally{saving=false;b.disabled=false}
    })
    choice.onchange=()=>{
     const price=repairPrice(choice.value)
     b.textContent='Repair · '+price+' OD'
     b.disabled=balance(pilot,storage)<price
    }
    choice.onchange()
   }
   node(list,'h3','Service bed')
  }
  if(!n&&!hiring&&!crew.starterLost)button(list,'Walk to Recruit',()=>{dialog.close();go('recruit')})
  for(const a of hiring?crew.starterLost?[]:[actors[0]]:actors){
   const id=a?.id??crew.starterId,p=a?.profile??profiles[id],title=a?label(a):'Steel'
   const {info,actions}=row(title,(a?moodOf(a).name+' · ':'')+p.type,hiring?p.intro:status(a),p.color)
   if(a&&!service)node(info,'p',moodOf(a).note)
   node(info,'span',(a?.origin?'Frame'+a.origin+' chassis · '+(a.shell?'Frame'+a.shell:'Steel')+' armour · ':'')+'Condition '+(a?.condition??100)+'%')
   if(a?.stats)node(info,'p',Object.entries(a.stats).map(([k,v])=>k+' '+v).join(' · '))
   if(!service){
    const read=naming(info,title,a?.name)
    const nameButton=button(actions,a?'Save name':'Claim',()=>{
     const name=read(),unit=a||crew.recruit(id)
     if(unit&&crew.rename(unit,name)){refresh();message.textContent=name+' saved.'}
    })
    nameButton.dataset.crew=id
    if(hiring)continue
   }
   const btn=button(actions,a.post?'Deploy':service?a.condition===100?'Ready':a===active?'In service':'Repair':a.drilling?'Watch':'Find',()=>{
    if(a.post){dialog.close();deploy();return}
    if(!service){dialog.close();if(a.drilling)observe();else go(a);return}
    if(!crew.request(id)){message.textContent='Waiting for the cradle to clear.';return}
    dialog.close();onRepair(a)
   })
   btn.dataset.crew=id
   btn.disabled=!!a.reserve||(!a.post&&service&&(a.condition===100||!!active||crew.busy(a)))
   if(!a.post&&!service)button(actions,a.reserve?'Activate':'Store',()=>{
    if(!crew.store(a,!a.reserve)){message.textContent='Store another Frame first or wait for service to finish.';return}
    refresh()
   })
  }
  if(focusId!=null&&list.querySelector)list.querySelector('[data-crew="'+focusId+'"]:enabled')?.focus()
  stamp=key()
 }
 function key(){return crew.actors.map(a=>a.id+status(a)+a.condition+String(a.drilling)).join('/')}
 return {show(id){current=id;message.textContent='';draw();dialog.showModal()},
  update(){if(dialog.open&&current==='repair'&&!saving&&current!=='recruit'&&document.activeElement?.tagName!=='INPUT'&&stamp!==key()&&!inventory(crew.pilot,crew.storage).chassis?.length)draw()},dialog}
}
