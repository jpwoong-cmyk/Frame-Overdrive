import {contact} from './vendor-call.mjs'
import {market,marketKey,copies,tuning,assignments,dealers,showShop} from './exchange.mjs'
import {balance} from './wallet.mjs'
import {details} from './rolls.mjs'
import {level,risks,effect} from './upgrades.mjs'
import {cloudMode,gameStorage,upgradeItem} from './cloud.mjs'
import {stock,fits,legacyStock,stash,armourParts} from './hunt.mjs'
import {wear,repaint,fittedPlates,loadPlates,donorFinish} from './plate-style.mjs'
import {paintEditor} from './paint.mjs'
import {locations,districts} from './world.mjs'
import {catalogue} from './equipment.mjs'
import {sides,changeGear} from './fittings.mjs'
import {heavyGun,armGrade01} from './arm-arsenal.mjs'
import {headGrade01,crownPair} from './head-arsenal.mjs'
import {sideGrade01} from './side-arsenal.mjs'
import {shoulderGrade01} from './shoulder-arsenal.mjs'
import {label as callsign} from './recovery.mjs'
import {profiles,verbs} from './crew.mjs'
const specs={...armGrade01,...headGrade01,...sideGrade01,...shoulderGrade01}
export function bayPanel(hud,crew,player,pilot,walk,leave,paint,practice,recruit,reduced,studio,refreshWall){
 let inventory=stock(pilot)
 const legacy=inventory?null:legacyStock(pilot,[player,...crew.actors.map(a=>a.gear)].map(g=>g.value))
 refreshWall(inventory?.counts??legacy)
 const salvage=()=>inventory?.items??JSON.parse(gameStorage().getItem(stash(pilot))||'[]')
 const owner=()=>actor?.id??'pilot'
 function bindings(){
  const loads={pilot:player.value}
  for(const a of crew.actors)loads[a.id]=a.gear.value
  const state=market(pilot)
  state.slots=assignments(copies(salvage()),state,loads)
  return state
 }
 function bind(state){gameStorage().setItem(marketKey(pilot),JSON.stringify(state))}
 const sound={muted:false}
 let call=null
 function disconnect(){call?.close();call=null}
 function shop(){
  page('select','01   /   ARMOURY','Remote vendors')
  button(list,'‹ All Frames',select,'returnList')
  const back=button(list,'‹ Back to call',()=>{hud.classList.remove('stockOpen');hud.querySelector('.hang')?.focus()},'callBack')
  const dial=button(list,'Contact',()=>choose(selected,true),'dial')
  let selected
  function choose(v,force=false){
   if(selected===v&&!force)return
   selected=v;disconnect()
   dial.hidden=true;back.hidden=true
   dial.textContent='Contact '+v.name
   back.hidden=false
   call=contact(hud,pilot,player,v,studio,reduced,()=>{
    disconnect();dial.hidden=false;back.hidden=true;dial.focus()
   },sound)
  }
  const box=line(list,'','div')
  showShop(box,pilot,dealers,(bag,sale,item)=>{
   call?.react(sale,item)
   inventory=stock(pilot)
   refreshWall(inventory.counts)
   const ribbon=hud.querySelector('.ribbon b')
   if(ribbon)ribbon.textContent='HQ 05  /  '+balance(pilot)+' OD'
  },choose)
 }

 const canFit=next=>!inventory||fits(inventory.counts,[player,...crew.actors.map(a=>a.gear)].map(g=>g===gear?next:g.value))
 const panel=document.createElement('aside')
 panel.id='fitPanel';panel.hidden=true;panel.setAttribute('aria-label','Hangar stations')
 panel.innerHTML='<div class="deskhead"><b id="bayCode"></b><button id="endFit" aria-label="Leave station">×</button></div><h2></h2><div id="bayBody"></div><p role="status"></p>'
 hud.append(panel)
 const pick=s=>panel.querySelector(s),list=pick('#bayBody'),msg=pick('p'),close=pick('#endFit')
 let mode='',actor=null,zone='arm',gear,elapsed=0,spin=0
 let preview=false,stowing=false
 function exit(){
  if(!mode||stowing)return
  disconnect()
  if(preview&&!reduced.matches&&Object.keys(gear.value).length){
   // Hold the camera and the sockets until the last pixels are gone.
   panel.hidden=true;elapsed=0;stowing=true
   return
  }
  finishExit()
 }
 function finishExit(){
  if(preview)mode='fit'
  preview=stowing=false
  if(mode==='walk'||mode==='fit')crew.release(actor)
  const moveOff=mode==='fit'&&!actor
  panel.hidden=true;panel.inert=false;mode='';actor=null;spin=0
  hud.classList.remove('using-bay','monitoring')
  hud.querySelector('#roam').inert=false
  leave(moveOff)
 }
 close.onclick=exit
 function page(key,code,title){
  disconnect()
  panel.dataset.mode=key
  mode=key;elapsed=0;panel.hidden=false
  hud.classList.add('using-bay')
  hud.classList.toggle('monitoring',['train','medical','walk','lounge'].includes(key))
  hud.querySelector('#roam').inert=true
  pick('#bayCode').textContent=code;pick('h2').textContent=title;list.replaceChildren();msg.textContent=''
  panel.scrollTop=0;close.focus({preventScroll:true})
 }
 function button(parent,label,fn,cls=''){
  const el=document.createElement('button');el.type='button';el.textContent=label;el.className=cls;el.onclick=fn;parent.append(el);return el
 }
 function line(parent,str,kind='p'){const e=document.createElement(kind);e.textContent=str;parent.append(e);return e}
 const name=()=>actor?callsign(actor):pilot
 const mounts={cap:'Head',temple:'Side head',core:'Chest',arm:'Arm',shoulder:'Shoulder',shin:'Legs'}
 function describe(load){
  const summary=[]
  for(const [zone,,...items] of catalogue)for(const side of sides(zone)){
   const id=load[zone+side],entry=items.find(i=>i[0]===id)
   if(!entry)continue
   if(id===heavyGun&&side==='R')continue
   const mount=id===heavyGun?'Both arms':mounts[zone]+(side?' '+side:'')
   summary.push(mount+' · '+entry[1])
  }
  return summary.join('   /   ')||'No equipment assigned'
 }
 function deploy(){
  page('deploy','03   /   DEPLOY','Companion posts')
  line(list,'Posted Frames fight independently. Torso destruction permanently loses a posted Frame.')
  if(!crew.actors.length){
   line(list,'Recruit a companion before assigning a post.')
   button(list,'Crew terminal',()=>{exit();recruit()},'finishFit')
   return
  }
  for(const a of crew.actors){
   const label=callsign(a)
   const row=document.createElement('section');row.className='postRow';list.append(row)
   line(row,label,'strong')
   const info=line(row,'','small')
   const choices=document.createElement('select')
   choices.setAttribute('aria-label',label+' location');choices.dataset.post=a.id
   choices.add(new Option('HQ · Off duty',''))
   for(const [index,title] of districts.entries()){
    const group=document.createElement('optgroup');group.label=title
    for(const site of locations)if(site.region===index)group.append(new Option(site.name,site.name))
    choices.append(group)
   }
   row.append(choices)
   function apply(post){
    try{
     if(post&&!Object.keys(a.gear.value).length&&!confirm(label+' has no weapons. A destroyed torso permanently removes this companion. Deploy anyway?'))return
     if(!crew.assign(a,post)){msg.textContent=a.condition<=1?'Repair this Frame before deployment.':'Wait for servicing to finish.';return}
     choices.value=post||'';sync()
     msg.textContent=post?label+' posted to '+post+'.':label+' returned to HQ.'
    }catch{msg.textContent='Unable to save this assignment.'}
   }
   const actions=document.createElement('div');actions.className='postActions';row.append(actions)
   const send=button(actions,'Deploy',()=>apply(choices.value||null))
   const recall=button(actions,'Recall',()=>apply(null))
   function sync(){
    const busy=!a.post&&crew.busy(a)
    info.textContent=(busy?'In service':a.post||(a.reserve?'Stored':'Active'))+'   /   '+a.condition+'%'
    choices.disabled=busy
    send.disabled=busy||choices.value===(a.post||'')||!choices.value
    send.textContent=a.post?'Reassign':'Deploy'
    recall.hidden=!a.post
   }
   choices.value=a.post||'';choices.onchange=sync;sync()
  }
 }

 function select(){
  if(!preview){crew.release(actor);actor=null;spin=0}
  page('select','01   /   ARMOURY','Select a Frame')
  line(list,'Choose a Frame to preview weapons and paint its armour.')
  const units=[null,...crew.actors]
  for(const a of units){
   const busy=a&&a!==actor&&!a.post&&crew.busy(a)
   const el=button(list,a?callsign(a):'My FRAME',()=>{
    if(preview&&actor===a){fit();return}
    const clearing=preview&&!actor
    if(preview){
     if(clearing)walk(true)
     crew.release(actor);preview=false;actor=null;spin=0
    }
    if(a&&!a.post&&!a.reserve&&!crew.fit(a)){msg.textContent='The platform is busy. Try again when it clears.';return}
    actor=a;gear=a?a.gear:player
    if((a?.post||a?.reserve)&&!clearing){fit();return}
    page('walk','01   /   FITTING PLATFORM',name())
    msg.textContent=a?.post?'Clearing the platform…':'Walking to the platform…'
    if(!a)walk()
   },'unitChoice')
   el.dataset.unit=a?a.id:'pilot';el.disabled=!!busy
   line(el,busy?'In service':a?a.post||(a.reserve?'Stored':'Active'):pilot,'span')
   line(el,describe((a?a.gear:player).value),'small')
  }
  if(!crew.actors.length)line(list,'Recruited companions will appear here.')
  if(inventory&&!preview)button(list,'Remote vendors  ·  12 online',shop,'finishFit')

 }
 function fit(){
  preview=true
  page('fit','01   /   ARMOURY',name())
  const target=actor?actor.armour:paint
  const kit=target.slots
  if(!kit.styles)wear(kit,fittedPlates(salvage(),bindings(),owner()))
  const tools=document.createElement('div');tools.className='fitTools';list.append(tools)
  button(tools,'‹ All Frames',select,'returnList')
  button(tools,'↶',()=>spin-=Math.PI/4).ariaLabel='Rotate left'
  button(tools,'↷',()=>spin+=Math.PI/4).ariaLabel='Rotate right'
  const tabs=document.createElement('div');tabs.className='fitTabs';list.append(tabs)
  const weapons=document.createElement('div'),colours=document.createElement('div')
  const weaponsTab=button(tabs,'Weapons',()=>tab(false))
  const paintTab=button(tabs,'Armour',()=>tab(true))
  function plateCount(){
   const count=salvage().filter(t=>t.kind==='armour'&&t.serial).length
   paintTab.textContent=count?'Armour · '+count:'Armour'
  }
  plateCount()
  list.append(weapons);list.append(colours)
  colours.className='bayPaint'
  const summary=line(weapons,'')
  const nav=document.createElement('div');nav.className='fitNav';weapons.append(nav)
  let painted=false
  function tab(armour){
   weaponsTab.setAttribute('aria-pressed',String(!armour))
   paintTab.setAttribute('aria-pressed',String(armour))
   colours.hidden=!armour;weapons.hidden=armour
   if(!armour){refresh();return}
   msg.textContent='Paint changes save automatically.'
   if(painted)return
   painted=true
   {
    const parts=copies(salvage()).filter(t=>t.kind==='armour'&&t.serial).reverse()
    const spares=line(colours,'','details')
    spares.className='plateLocker'
    spares.open=true
    const heading=line(spares,'','summary')
    line(spares,parts.length?'Fit one plate per part. FrameX and FrameZ plates carry their own shape and paint. Select Donor to restore the original finish.':'Walk within 3 m of a cyan armour drop in World, or use G or Take within 5 m.')
    const rows=line(spares,'','div')
    for(const t of parts){
     const row=line(rows,'','div');row.className='fitRow'
     const title=line(row,t.label+' +'+level(t),'div')
     line(title,refName(t)+' · '+details(t)+' · '+t.condition+'% condition','small')
     if(level(t))line(title,'+'+level(t)*5+'% part durability','small')
     let improve
     if(level(t)===10)line(title,'Maximum upgrade','small')
     else if(inventory){
      improve=button(title,'Upgrade',()=>upgrade(t,t.label,parts),'upgrade')
      improve.ariaLabel='Upgrade '+t.label+' +'+level(t)+' '+refName(t)
     }
     const slot=owner()+'.'+t.id
     const fitPlate=button(row,'',async()=>{
      const unit=actor
      colours.inert=true
      msg.textContent='Fitting '+t.label+'…'
      try{
       const toggle=()=>{
        const state=bindings()
        if(state.slots[slot]===t.ref)delete state.slots[slot]
        else state.slots[slot]=t.ref
        return state
       }
       await loadPlates(studio,fittedPlates(parts,toggle(),owner()),kit.shell)
       if(!colours.isConnected||actor!==unit||mode!=='fit')return
       // Other HQ events may have saved while the pack was loading.
       const state=toggle(),styles=fittedPlates(parts,state,owner())
       bind(state)
       if(unit)unit.fitPlates(styles)
       else studio.fitPlayer(styles)
       syncPlates();showPaint()
       msg.textContent=t.label+(state.slots[slot]===t.ref?' equipped · '+details(t):' returned to storage.')
      }catch(e){console.warn(e);msg.textContent='Could not fit armour. Please try again.'}
      finally{colours.inert=false}
     })
     fitPlate.update=slots=>{
      const on=slots[slot]===t.ref,used=Object.values(slots).includes(t.ref)
      fitPlate.textContent=on?'Remove':used?'In use':'Equip'
      fitPlate.disabled=used&&!on
      if(improve)improve.disabled=used&&!on
     }
    }
    function syncPlates(){
     const {slots}=bindings()
     const equipped=parts.filter(t=>slots[owner()+'.'+t.id]===t.ref).length
     heading.textContent='Armour plates · '+parts.length+' owned · '+equipped+'/13 fitted'
     for(const b of spares.querySelectorAll('button:not(.upgrade)'))b.update(slots)
    }
    syncPlates()
   }
   const editor=line(colours,'','div')
   function showPaint(){
    editor.replaceChildren()
    const original=target.original.map((v,i)=>kit.styles[i]?donorFinish:v)
    const donors=kit.styles.map(p=>p&&(p.donor.color||'#747982'))
    paintEditor(editor,kit.slice(),null,{prefix:'bay-',allowBare:true,original,donors,
     commit(next){
      const state=market(pilot),base=repaint(kit,next,state)
      const baseChanged=base.some((v,i)=>kit.under[i]!==v)
      try{
       if(baseChanged)target.save(base)
       if(kit.styles.some(Boolean))bind(state)
       kit.under=base
       for(let i=0;i<13;i++)if(kit.styles[i])kit.styles[i].finish=next[i]
       kit.splice(0,13,...next)
       msg.textContent='Armour paint saved.'
      }catch{
       if(baseChanged)try{target.save(kit.under)}catch{}
       next.splice(0,13,...kit)
       msg.textContent='Unable to save paint.'
      }
     }})
   }
   showPaint()
  }
  const selectZone=document.createElement('select');selectZone.setAttribute('aria-label','Weapon mount')
  for(const [key,label] of catalogue)selectZone.add(new Option(label,key))
  selectZone.value=zone;nav.append(selectZone)
  const rows=document.createElement('div');weapons.append(rows)
  const refName=t=>t.ref==='starter'?'Starter':t.serial?.startsWith('shop-')?'Shop '+t.serial.split('-').slice(1,3).join('/') :t.serial?'#'+t.serial.slice(-6):t.ref
  function upgrade(copy,title,units){
   const plate=copy.kind==='armour',part=plate?armourParts[Number(copy.id.slice(6))-1]:title
   const from=level(copy),to=from+1,risk=risks[to],starter=copy.ref==='starter'
   const slots=bindings().slots,worn=new Set(Object.values(slots))
   const spares=units.filter(t=>t.kind===copy.kind&&t.id===copy.id&&t.ref!==copy.ref&&t.ref!=='starter'&&!worn.has(t.ref))
    .sort((a,b)=>level(a)-level(b)||(a.tier||0)-(b.tier||0)||a.condition-b.condition)
   const dialog=document.createElement('dialog')
   dialog.id='upgradeItem';dialog.setAttribute('aria-labelledby','upgradeTitle')
   document.body.append(dialog)
   dialog.onclose=()=>dialog.remove()
   dialog.onkeydown=e=>e.stopPropagation()
   line(dialog,'ARMOURY   /   '+refName(copy),'b')
   line(dialog,title+' +'+from+' → +'+to,'h2').id='upgradeTitle'
   line(dialog,details(copy)+' · '+copy.condition+'% condition')
   line(dialog,'On success  ·  '+effect(copy.id)+' +'+from*5+'% → +'+to*5+'%','strong')
   const slot=Object.keys(slots).find(k=>slots[k]===copy.ref)
   if(slot){
    const [who,key]=slot.split('.'),a=crew.actors.find(x=>String(x.id)===who)
    line(dialog,'Fitted to '+(who==='pilot'?pilot:a?callsign(a):'companion #'+who)+' · '+(plate?part:copy.id===heavyGun?'Both arms':mounts[key.replace(/[LR]$/,'')]+(key.match(/[LR]$/)?' '+key.at(-1):'')))
   }
   const label=line(dialog,plate?'Cost  ·  1 spare for this slot, any donor':'Cost  ·  1 spare '+title+' on every attempt','label')
   const select=document.createElement('select')
   if(spares.length){
    label.append(select)
    for(const t of spares){
     const donor=plate?t.label.split(' · ').slice(1).join(' · '):''
     const name=refName(t)+' +'+level(t)+(donor?' · '+donor:'')
     select.add(new Option(name,t.ref))
    }
   }else line(dialog,'No spare available. Find another '+part+' or unequip a duplicate first.'+(copy.id==='striker01'?' The starter is protected.':''))
   const material=line(dialog,'')
   const warning=line(dialog,'')
   warning.className='odds'
   const status=line(dialog,'');status.setAttribute('role','status')
   const buttons=line(dialog,'','div')
   const cancel=button(buttons,spares.length?'Cancel':'Close',()=>dialog.close())
   const submit=button(buttons,'Confirm +'+to,async()=>{
    const spare=spares[select.selectedIndex]
    if(!spare||submit.disabled)return
    submit.disabled=select.disabled=cancel.disabled=true
    status.textContent='Upgrading…'
    let result
    try{
     result=await upgradeItem(pilot,{id:copy.id,target:copy.ref,level:from,spare:spare.ref,spareLevel:level(spare)})
    }catch(e){
     status.textContent=e.message
     cancel.disabled=false;cancel.textContent='Close'
     return
    }
    inventory=stock(pilot)
    if(plate){
     if(result.broken&&slot){
      const styles=fittedPlates(inventory.items,market(pilot),owner())
      if(actor)actor.fitPlates(styles)
      else studio.fitPlayer(styles)
     }
     const scroll=colours.querySelector('.plateLocker>div').scrollTop
     colours.replaceChildren();painted=false;plateCount();tab(true)
     colours.querySelector('.plateLocker>div').scrollTop=scroll
    }else{
     if(result.broken&&!starter){
      player.reload()
      for(const a of crew.actors)a.gear.reload()
     }
     refreshWall(inventory.counts)
     draw()
    }
    const message=result.broken?(starter?'Starter Striker broke and reset to +0.':title+' +'+from+' was destroyed.'):title+' upgraded to +'+to+'.'
    dialog.replaceChildren()
    line(dialog,message,'h2').id='upgradeTitle'
    line(dialog,refName(spare)+' consumed. '+(result.broken?'':'Your '+effect(copy.id)+' bonus is now +'+to*5+'%.'))
    button(dialog,'Done',()=>dialog.close()).focus()
   })
   submit.hidden=!spares.length
   dialog.oncancel=e=>{if(cancel.disabled)e.preventDefault()}
   function odds(){
    const spare=spares[select.selectedIndex]
    warning.textContent=(100-risk)+'% success · '+risk+'% break. '+(risk?(starter?'If it breaks, the starter resets to +0.':plate?'Failure permanently destroys this plate.'+(slot?' The underlying armour and paint return.':''):'If it breaks, this weapon is permanently destroyed.'):'Guaranteed upgrade.')
    if(spare){
     material.textContent=details(spare)+' · '+spare.condition+'% condition'
     warning.textContent+=' The spare '+refName(spare)+' is always consumed.'
    }
   }
   select.onchange=odds;odds()
   dialog.showModal();cancel.focus({preventScroll:true})
  }
  let fitted={}
  function draw(){
   const [,label,...items]=catalogue.find(a=>a[0]===zone)
   rows.replaceChildren()
   const owned=items.filter(([id])=>(inventory?.counts??legacy)[id]>0)
   const units=inventory?copies(inventory.items,market(pilot)):[]
   for(const [id,title] of owned)for(const copy of inventory?units.filter(t=>t.id===id):[null]){
    const row=document.createElement('div');row.className='fitRow';rows.append(row)
    const info=document.createElement('div');row.append(info)
    line(info,title+(copy?' +'+level(copy):''),'strong')
    if(copy){
     line(info,refName(copy)+' · '+details(copy),'small')
     if(level(copy))line(info,'+'+level(copy)*5+'% '+effect(id),'small')
     if(level(copy)===10)line(info,'Maximum upgrade','small')
     else button(info,'Upgrade',()=>upgrade(copy,title,units),'upgrade').ariaLabel='Upgrade '+title+' +'+level(copy)+' '+refName(copy)
    }
    const item=specs[id],pair=crownPair(id)||zone==='temple'||zone==='shin'
    line(info,id===heavyGun?'Both forearms':item?.type||item?.variant||(pair?'Matched pair':label),'small')
    for(const side of id===heavyGun?['']:sides(zone)){
     const slot=owner()+'.'+(id===heavyGun?'armR':zone+side)
     const active=()=>copy?fitted[slot]===copy.ref:gear.value[id===heavyGun?'armR':zone+side]===id
     const change=()=>{
      const key=id===heavyGun?'armR':zone+side
      return !active()&&gear.value[key]===id?{...gear.value}:changeGear(gear.value,zone,id,side)
     }
     const b=button(row,'',()=>{
      const next=change(),on=active(),previous=gear.value
      if(!canFit(next)){msg.textContent='Already fitted. Remove it from the other mount first.';return}
      try{
       // Preserve pre-inventory gear even after its last mount is removed.
       if(legacy)bind({...market(pilot),legacy:Object.keys(legacy)})
       const state=copy&&bindings()
       gear.save(next)
       if(copy){
        if(on)delete state.slots[slot];else state.slots[slot]=copy.ref
        for(const k of Object.keys(previous))if(!next[k])delete state.slots[owner()+'.'+k]
        try{bind(state)}catch(e){gear.save(previous);throw e}
       }
      }
      catch{msg.textContent='Could not save this change. Check browser storage.';return}
      refresh()
     })
     b.dataset.weapon=id;b.dataset.side=side
     b.sync=()=>{
      const on=active()
      b.textContent=side?(on?'✓ ':'')+side:on?'Remove':id===heavyGun?'Fit both':pair?'Fit pair':'Equip'
      b.disabled=!on&&(!canFit(change())||!!copy&&Object.values(fitted).includes(copy.ref))
      if(b.disabled)b.title='All copies fitted. Remove one first.'
      b.setAttribute('aria-pressed',on)
      b.ariaLabel=(on?'Remove ':'Equip ')+title+(side==='L'?' left':side==='R'?' right':'')
     }
    }
   }
   if(owned.length<items.length)line(rows,(items.length-owned.length)+' undiscovered · Recover gear at gold beacons in World.')
   refresh()
  }
  function refresh(){
   if(inventory){
    fitted=bindings().slots
    gear.visuals=tuning(pilot,owner())
   }
   for(const b of rows.querySelectorAll('button[data-weapon]'))b.sync()
   summary.textContent=describe(gear.value)
   msg.textContent=Object.keys(gear.value).length+' / 8 mounts used   ·   '+(cloudMode()?'Cloud autosave':'Saved on this device')
  }
  selectZone.onchange=()=>{zone=selectZone.value;draw()}
  draw();tab(false)
  button(list,'Done',exit,'finishFit')
 }
 function update(dt,arrived,clear){
  if(!mode)return
  elapsed+=dt
  if(stowing){
   if(elapsed>=.64||reduced.matches)finishExit()
   return
  }
  if(mode==='walk'){
   const ready=actor?.post||actor?.reserve?clear:actor?actor.kind==='fit'&&actor.activity===1&&!actor.goal:arrived
   if(ready)fit()
   else if(elapsed>32){select();msg.textContent='Route blocked. Select a Frame to try again.'}
  }else if(mode==='medical'){
   msg.textContent=actor.failed?'Could not save repair':actor.condition===100?'Service complete':actor.goal?'Approaching bed':actor.activity<1?'Positioning table':'Diagnostic scan   /   '+Math.round(actor.service*100)+'%'
   if(actor.condition===100&&actor.kind!=='repair')exit()
   else if(actor.condition===100&&actor.activity===0)exit()
  }else if(mode==='lounge'){
   const seats=crew.actors.filter(a=>!a.post&&a.spot?.seat&&!a.goal)
   const pair=seats.length===2&&seats.every(a=>a.chat)
   const text=pair?seats.map(a=>callsign(a)).join(' and ')+' are chatting.':
    seats.map(a=>callsign(a)+' · '+verbs[a.kind]).join('   /   ')||'The sofa is free.'
   if(msg.textContent!==text)msg.textContent=text
  }else if(mode==='train'){
   const a=crew.training()
   msg.textContent=a?callsign(a)+(a.drilling?'   /   '+(a.id%2?'Prism laser':'Striker machine gun'):' is approaching the range'):crew.actors.length?'Idle  /  Companions choose when to train.':'Recruit a companion at the crew terminal.'
  }
 }
 return {select,deploy,update,exit,get call(){return call},get preview(){return preview},
  get dissolve(){return stowing?elapsed/.64:0},get mode(){return mode},get actor(){return actor},get spin(){return spin},
  lounge(){page('lounge','OFF DUTY','Lounge')},
  training(){
   page('train','TRAINING','Training area')
   button(list,'Test my loadout',practice,'myPractice')
  },
  medical(a){actor=a;page('medical','04   /   REPAIRS',callsign(a))}}
}
