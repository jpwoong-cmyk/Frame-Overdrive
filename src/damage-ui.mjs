import {maxHP,damage,registerHit} from './combat.mjs'
import {profiles} from './range.mjs'
const $=id=>document.getElementById(id)
export function damageUI(destination='Hangar'){
 let state,bot,arms,received=0,dealt=0,lastKey='',lastTime=0,previous=0
 const dialog=$('results')
 function health(prefix,hp){
  $(prefix+'Bar').value=hp
  $(prefix+'HP').textContent=hp+' / '+maxHP
 }
 function showReport(){
  $('outcome').textContent=!bot.hp?'Victory':!state.hp?'Defeat':'Damage report'
  $('balance').textContent='Dealt '+(maxHP-bot.hp)+' HP   ·   Took '+(maxHP-state.hp)+' HP   ·   Blocked '+state.blockedTotal+' HP   ·   Repaired allies '+state.repairedAllies+' HP   ·   '+state.time.toFixed(1)+' s'
  const rows=$('damageRows')
  rows.replaceChildren()
  for(const m of arms){
   const row=state.ledger.get(m.key)
   const tr=rows.insertRow()
   const first=tr.insertCell()
   first.textContent=m.spec.name
   const slot=document.createElement('small')
   slot.textContent=m.label;first.append(slot)
   for(const num of [Math.round(damage[m.id]*(m.spec.power||1)),row?.hits||0,row?.total||0])tr.insertCell().textContent=num
  }
  $('continue').textContent=bot.hp&&state.hp?'Resume':destination
  dialog.showModal()
 }
 function reset(player,enemy,mounts,duel){
  state=player;bot=enemy;arms=mounts
  received=dealt=previous=0;lastKey='';lastTime=0
  for(const id of ['vitals','report','combatRead'])$(id).hidden=!duel
  $('score').hidden=duel
  $('bearing').hidden=true
  $('dealt').textContent=$('received').textContent=''
  health('own',state.hp);health('bot',bot.hp)
 }
 function hit(shot,incoming,zone){
  const amount=incoming?registerHit(bot,state,shot,zone):registerHit(state,bot,shot)
  if(!amount)return 0
  if(incoming){
   received=state.time+1
   health('own',state.hp)
   $('received').textContent='−'+amount+'  '+profiles[shot.id].name+(state.lastBlocked?' · Blocked '+state.lastBlocked:'')
  }else{
   // Combine pellets and paired rockets that landed in the same instant.
   previous=lastKey===shot.key&&state.time-lastTime<.06?previous+amount:amount
   lastKey=shot.key;lastTime=state.time
   dealt=state.time+1.25
   health('bot',bot.hp)
   $('dealt').textContent=profiles[shot.id].name+'  −'+previous
  }
  return amount
 }
 function update(camera){
  if(received&&received<state.time){$('received').textContent='';received=0}
  if(dealt&&dealt<state.time){$('dealt').textContent='';dealt=0}
  camera.updateMatrixWorld()
  const point=bot.boxes[1].position.clone().applyMatrix4(camera.matrixWorldInverse)
  const behind=point.z>=0,side=point.x>0
  point.applyMatrix4(camera.projectionMatrix)
  const bearing=$('bearing')
  bearing.hidden=!behind&&Math.abs(point.x)<1&&Math.abs(point.y)<1
  if(!bearing.hidden)bearing.textContent=behind||Math.abs(point.x)>1?(side?'Rival →':'← Rival'):(point.y>0?'↑ Rival':'↓ Rival')
 }
 return {hit,update,reset,showReport}
}
