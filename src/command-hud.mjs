import {parts,full} from './integrity.mjs'
import {technician} from './squad.mjs'
const shape=[
 'M21 18V10L27 4H45L51 10V18L45 14H27Z','M52 10H57V22H52Z','M15 10H20V22H15Z','M22 20L36 23L50 20L45 28H27Z',
 'M22 31H50L47 46L42 56H30L25 46Z','M52 30L65 32L69 42L54 44Z','M20 30L7 32L3 42L18 44Z',
 'M54 47L66 45L70 62L64 70L54 65Z','M18 47L6 45L2 62L8 70L18 65Z',
 'M38 59H49L53 71L49 83H38Z','M34 59H23L19 71L23 83H34Z',
 'M38 86H51L58 95H38Z','M34 86H21L14 95H34Z']
export const tint=x=>x>=100?'#eaf6ff':x>=75?'#52de95':x>=50?'#ffda51':x>=25?'#ff863a':x>0?'#ff414b':'#04090c'
const glyph='<svg viewBox="0 0 72 99" aria-hidden="true">'+shape.map((d,i)=>'<path d="'+d+'"><title>'+parts[i]+'</title></path>').join('')+'</svg>'
export function commandHUD(root,sim,posts,notice){
 const crew=posts.filter(g=>g.slot)
 const cards=[null,...crew].map((g,i)=>{
  const b=document.createElement('button')
  b.innerHTML=glyph+'<small></small>'
  b.lastChild.textContent=g?g.slot+1+' '+g.name:'1 ALL'
  b.onclick=()=>select(i+1)
  root.append(b)
  return {g,b,paths:[...b.querySelectorAll('path')]}
 })
 const menu=document.createElement('section')
 menu.id='orders';root.append(menu);menu.hidden=true
 let pending=0
 function cancel(){if(!pending)return false;pending=0;menu.hidden=true;return true}
 function select(n){
  const g=cards[n-1]?.g
  if(n!==1&&(!g||!g.hp)||!crew.some(x=>x.hp)){notice('No active companion in this slot');return}
  pending=n;menu.hidden=false;menu.replaceChildren()
  const title=document.createElement('b');title.textContent=g?.name||'All active Frames';menu.append(title)
  const options=['Follow',g&&technician(g)?'Focus Repair':'Rush Attack','Defend on Spot','Autonomous','Cancel']
  options.forEach((name,i)=>{
   const btn=document.createElement('button')
   btn.textContent=matchMedia('(pointer:coarse)').matches?name:(i===4?'Esc':i+1)+'  '+name
   btn.onclick=()=>i===4?cancel():issue(i+1)
   menu.append(btn)
  })
 }
 function issue(n){
  const group=sim.order(pending,['follow','rush','hold','auto'][n-1])
  notice(group.map(g=>g.name+' · '+({follow:'Follow',rush:'Rush',hold:'Defend',repair:'Repair',auto:'Auto'})[g.order]).join('\n'))
  cancel()
 }
 const normal=full()
 return {cancel,get pending(){return pending},key(n){
  if(!n||n>5)return false
  if(!pending)select(n)
  else if(n<=4)issue(n)
  return true
 },draw(){
  for(const {g,b,paths} of cards){
   const bot=g?sim.troops.find(t=>t.guard===g):sim.me
   const levels=bot?.parts||g?.parts||normal
   const list=[]
   levels.forEach((x,i)=>{
    const hit=bot?.lastHit?.i===i&&bot.lastHit.until>bot.time
    const paint=hit?'#ffdcbe':tint(x)
    if(paths[i].getAttribute('fill')!==paint)paths[i].setAttribute('fill',paint)
    if(x<100)list.push(parts[i]+' '+Math.ceil(x)+'%')
   })
   const text=(g?g.name+' · '+(g.hp?g.order:'disabled'):'Pilot · Command all')+' · '+(list.join(', ')||'Intact')
   if(b.title!==text){b.title=text;b.setAttribute('aria-label',text)}
   b.disabled=!!g&&!g.hp
  }
 }}
}
