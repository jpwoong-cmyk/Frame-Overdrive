import {locations,districts} from './world.mjs'
import {catalogue} from './equipment.mjs'
import {sides,changeGear} from './fittings.mjs'
import {heavyGun,armGrade01} from './arm-arsenal.mjs'
import {headGrade01,crownPair} from './head-arsenal.mjs'
import {sideGrade01} from './side-arsenal.mjs'
import {shoulderGrade01} from './shoulder-arsenal.mjs'
import {profiles} from './crew.mjs'
const specs={...armGrade01,...headGrade01,...sideGrade01,...shoulderGrade01}
export function bayPanel(hud,crew,player,pilot,walk,leave,storage,practice,recruit){
 const panel=document.createElement('aside')
 panel.id='fitPanel';panel.hidden=true;panel.setAttribute('aria-label','Workshop controls')
 panel.innerHTML='<div class="deskhead"><b id="bayCode"></b><button id="endFit" aria-label="Leave station">×</button></div><h2></h2><div id="bayBody"></div><p role="status"></p>'
 hud.append(panel)
 const pick=s=>panel.querySelector(s),list=pick('#bayBody'),msg=pick('p'),close=pick('#endFit')
 let mode='',actor=null,zone='arm',gear,elapsed=0,spin=0
 function exit(){
  if(!mode)return
  if(mode==='walk'||mode==='fit')crew.release(actor)
  const moveOff=mode==='fit'&&!actor
  panel.hidden=true;panel.inert=false;mode='';actor=null;spin=0
  hud.classList.remove('using-bay','monitoring')
  hud.querySelector('#roam').inert=false
  leave(moveOff)
 }
 close.onclick=exit
 function page(key,code,title){
  panel.dataset.mode=key
  mode=key;elapsed=0;panel.hidden=false
  hud.classList.add('using-bay')
  hud.classList.toggle('monitoring',['train','medical','walk'].includes(key))
  hud.querySelector('#roam').inert=true
  pick('#bayCode').textContent=code;pick('h2').textContent=title;list.replaceChildren();msg.textContent=''
  panel.scrollTop=0;close.focus({preventScroll:true})
 }
 function button(parent,label,fn,cls=''){
  const el=document.createElement('button');el.type='button';el.textContent=label;el.className=cls;el.onclick=fn;parent.append(el);return el
 }
 function line(parent,str,kind='p'){const e=document.createElement(kind);e.textContent=str;parent.append(e);return e}
 const name=()=>actor?profiles[actor.id].name:pilot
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
  line(list,'Choose a location for each companion. You stay in HQ.')
  if(!crew.actors.length){
   line(list,'Recruit a companion before assigning a post.')
   button(list,'Crew terminal',()=>{exit();recruit()},'finishFit')
   return
  }
  for(const a of crew.actors){
   const label=profiles[a.id].name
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
     if(!crew.assign(a,post)){msg.textContent='Wait for servicing to finish.';return}
     choices.value=post||'';sync()
     msg.textContent=post?label+' posted to '+post+'.':label+' returned to HQ.'
    }catch{msg.textContent='Unable to save this assignment.'}
   }
   const actions=document.createElement('div');actions.className='postActions';row.append(actions)
   const send=button(actions,'Deploy',()=>apply(choices.value||null))
   const recall=button(actions,'Recall',()=>apply(null))
   function sync(){
    const busy=!a.post&&crew.busy(a)
    info.textContent=(busy?'In service':a.post||'At HQ')+'   /   '+a.condition+'%'
    choices.disabled=busy
    send.disabled=busy||choices.value===(a.post||'')||!choices.value
    send.textContent=a.post?'Reassign':'Deploy'
    recall.hidden=!a.post
   }
   choices.value=a.post||'';choices.onchange=sync;sync()
  }
 }

 function select(){
  crew.release(actor);actor=null;spin=0
  page('select','01   /   ARMOURY','Select a Frame')
  line(list,'Battle loadouts stay in storage while you’re in HQ.')
  const units=[null,...crew.actors]
  for(const a of units){
   const busy=a&&!a.post&&crew.busy(a)
   const el=button(list,a?profiles[a.id].name:'My FRAME',()=>{
    if(a&&!a.post&&!crew.fit(a)){msg.textContent='The platform is busy. Try again when it clears.';return}
    actor=a;gear=a?a.gear:player
    if(a?.post){fit();return}
    page('walk','01   /   FITTING PLATFORM',name())
    msg.textContent='Walking to the platform…'
    if(!a)walk()
   },'unitChoice')
   el.dataset.unit=a?a.id:'pilot';el.disabled=!!busy
   line(el,busy?'In service':a?a.post||'At HQ':pilot,'span')
   line(el,describe((a?a.gear:player).value),'small')
  }
  if(!crew.actors.length)line(list,'Recruited companions will appear here.')
  button(list,'Open full workshop  ›',storage,'workshopLink')
 }
 function fit(){
  page('fit','01   /   BATTLE LOADOUT',name())
  button(list,'‹ All Frames',()=>{if(!actor)walk(true);select()},'returnList')
  const summary=line(list,'')
  const nav=document.createElement('div');nav.className='fitNav';list.append(nav)
  const selectZone=document.createElement('select');selectZone.setAttribute('aria-label','Weapon mount')
  for(const [key,label] of catalogue)selectZone.add(new Option(label,key))
  selectZone.value=zone;nav.append(selectZone)
  if(!actor?.post)button(nav,'↶',()=>spin-=Math.PI/4).ariaLabel='Rotate left'
  if(!actor?.post)button(nav,'↷',()=>spin+=Math.PI/4).ariaLabel='Rotate right'
  const rows=document.createElement('div');list.append(rows)
  function draw(){
   const [,label,...items]=catalogue.find(a=>a[0]===zone)
   rows.replaceChildren()
   for(const [id,title] of items){
    const row=document.createElement('div');row.className='fitRow';rows.append(row)
    const info=document.createElement('div');row.append(info)
    line(info,title,'strong')
    const item=specs[id],pair=crownPair(id)||zone==='temple'||zone==='shin'
    line(info,id===heavyGun?'Both forearms':item?.type||item?.variant||(pair?'Matched pair':label),'small')
    for(const side of id===heavyGun?['']:sides(zone)){
     const active=()=>gear.value[id===heavyGun?'armR':zone+side]===id
     const b=button(row,'',()=>{
      try{gear.save(changeGear(gear.value,zone,id,side))}
      catch{msg.textContent='Could not save this change. Check browser storage.';return}
      refresh()
     })
     b.dataset.weapon=id;b.dataset.side=side
     b.sync=()=>{
      const on=active()
      b.textContent=side?(on?'✓ ':'')+side:on?'Remove':id===heavyGun?'Fit both':pair?'Fit pair':'Equip'
      b.setAttribute('aria-pressed',on)
      b.ariaLabel=(on?'Remove ':'Equip ')+title+(side==='L'?' left':side==='R'?' right':'')
     }
    }
   }
   refresh()
  }
  function refresh(){
   for(const b of rows.querySelectorAll('button'))b.sync()
   summary.textContent=describe(gear.value)
   msg.textContent=Object.keys(gear.value).length+' / 8 mounts used   ·   Saved on this device'
  }
  selectZone.onchange=()=>{zone=selectZone.value;draw()}
  draw()
  button(list,'Done',exit,'finishFit')
 }
 function update(dt,arrived){
  if(!mode)return
  elapsed+=dt
  if(mode==='walk'){
   if(actor?actor.kind==='fit'&&actor.activity===1&&!actor.goal:arrived)fit()
   else if(elapsed>32){select();msg.textContent='Route blocked. Select a Frame to try again.'}
  }else if(mode==='medical'){
   msg.textContent=actor.failed?'Could not save repair':actor.condition===100?'Service complete':actor.goal?'Approaching bed':actor.activity<1?'Positioning table':'Diagnostic scan   /   '+Math.round(actor.service*100)+'%'
   if(actor.condition===100&&actor.kind!=='repair')exit()
   else if(actor.condition===100&&actor.activity===0)exit()
  }else if(mode==='train'){
   const a=crew.training()
   msg.textContent=a?profiles[a.id].name+(a.drilling?'   /   '+(a.id%2?'Prism laser':'Striker machine gun'):' is approaching the range'):crew.actors.length?'Idle  /  Companions choose when to train.':'Recruit a companion at the crew terminal.'
  }
 }
 return {select,deploy,update,exit,get mode(){return mode},get actor(){return actor},get spin(){return spin},
  training(){
   page('train','PRACTICE','Practice lane')
   button(list,'Start my practice',practice,'myPractice')
  },
  medical(a){actor=a;page('medical','04   /   REPAIRS',profiles[a.id].name)}}
}
