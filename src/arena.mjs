import {arenaCamera,shoulderOffset} from './arena-camera.mjs'
import {startDash,dashCooldown,recovery,protectedByDash} from './dash.mjs'
import {boostTrail} from './boost-trail.mjs'
import {floatingDamage} from './floating-damage.mjs'
import {mouseLook} from './mouse-look.mjs'
import * as T from 'three'
import {magazines,drive,firstHit,launch,livePose} from './range.mjs'
import {rangeInput} from './controls.mjs'
import {effects} from './shots.mjs'
import {studio} from './studio.mjs'
import {fighter,createRival,hitZones,damage} from './combat.mjs'
import {damageUI} from './damage-ui.mjs'
import {colours} from './equipment.mjs'
const V=T.Vector3,$=id=>document.getElementById(id)
const clamp=T.MathUtils.clamp
export function createArena({body,rig,renderer,shelf,posePlayer,buildOpponent,prepare,draw,size,resume}){
 const canvas=renderer.domElement,main=document.querySelector('main')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.09,100)
 const view=arenaCamera(camera),lockButton=$('targetLock')
 const guns=$('guns'),reticle=$('reticle')
 const stage=studio(scene)
 const playerTrail=boostTrail(scene,0x30eaff),enemyTrail=boostTrail(scene,0xff355a)
 const dashButton=$('dash')
 function showDash(){
  const left=recovery(state)
  dashButton.style.setProperty('--charge',1-left/dashCooldown)
  dashButton.classList.toggle('boosting',protectedByDash(state))
  const text=left>0?(Math.ceil(left*10-1e-8)/10).toFixed(1)+'s':'Dash'
  if(dashButton.firstElementChild.textContent!==text)dashButton.firstElementChild.textContent=text
 }
 let opened=false,arms=[],state,last=0,score=0,hitTime=0
 const active=()=>opened
 const ui=damageUI(),results=$('results'),practice=$('practice')
 let rival,enemy,duel=true,finishAt=0
 const numbers=floatingDamage($('damageCloud'))
 const incoming=effects(scene,(_,shot)=>{
  numbers.add(state.boxes[0],ui.hit(shot,true),true)
 })
 const fx=effects(scene,(target,shot)=>{
  if(duel){
   const amount=ui.hit(shot,false)
   if(!amount)return
   numbers.add(rival.bot.boxes[0],amount)
   hitTime=.14
   return
  }
  numbers.add(target,damage[shot.id])
  target.flash=1;hitTime=.14
  $('hitCount').textContent=++score
 })
 function choose(index){
  if(!arms.length)return
  if(index<0||index>=guns.length)return
  guns.selectedIndex=index
  const m=arms.find(a=>a.key===guns.value)
  $('gunZone').textContent=m?m.label+' · '+damage[m.id]+' HP/hit':'Linked  /  '+arms.length+(arms.length===1?' mount':' mounts')
  $('reload').style.background=m?'#'+colours[m.id].toString(16).padStart(6,'0'):'#48f6ff'
 }
 const cycle=dir=>choose((guns.selectedIndex+dir+guns.length)%guns.length)
 function setLock(value){
  view.locked=value
  reticle.classList.toggle('tracking',value)
  lockButton.setAttribute('aria-pressed',String(value))
  lockButton.textContent=value?'Locked':'Lock'
 }
 function toggleLock(){
  if(opened&&duel&&!results.open&&rival.bot.hp&&state.hp)setLock(!view.locked)
 }
 lockButton.onclick=toggleLock
 function reset(){
  state=fighter(0,11)
  duel=practice.value!=='targets'
  stage.showTargets(!duel)
  enemy.model.visible=duel
  rival=createRival(enemy,shoulderOffset(canvas.clientWidth/canvas.clientHeight))
  arms=magazines(shelf.mounts())
  ui.reset(state,rival.bot,arms,duel)
  showDash();playerTrail(null);enemyTrail(null)
  numbers.clear();finishAt=0
  incoming.clear()
  last=0;score=0;hitTime=0;$('hitCount').textContent='0'
  fx.clear();input.release()
  view.reset();setLock(false)
  for(const t of stage.targets)t.flash=0
 }
 function enter(event){
  if(opened)return
  if(!enemy){
   enemy=buildOpponent(2,{armR:'rattle',shoulderL:'salvo'})
   scene.add(enemy.model)
  }
  main.classList.add('range');$('arena').hidden=false
  prepare()
  opened=true;reset()
  guns.replaceChildren(new Option(arms.length?'All weapons':'Unarmed',''))
  arms.forEach((m,i)=>guns.add(new Option(m.spec.name+' · '+m.label,m.key)))
  for(const key of ['shoot','prevGun','nextGun','guns'])$(key).disabled=!arms.length
  $('unarmed').hidden=!!arms.length
  $('gunZone').textContent='No weapon mounts in use'
  choose(0)
  scene.add(body)
  canvas.setAttribute('aria-label','Test arena. Move with WASD, double-tap a direction to dash, Q toggles rival lock, aim with the mouse or swipe, click or hold F to fire. Esc releases the cursor. Space to jump, Shift to run.')
  canvas.focus({preventScroll:true})
  look.capture(event)
  size();draw()
 }
 const garageLabel=canvas.getAttribute('aria-label')
 function exit(storage=false){
  if(!opened)return
  opened=false;setLock(false)
  numbers.clear();finishAt=0
  incoming.clear()
  look.release();fx.clear()
  main.classList.remove('range');$('arena').hidden=true
  if(storage)main.classList.remove('wide')
  rig.add(body);body.position.set(0,-1.74,0);body.rotation.set(0,0,0)
  canvas.setAttribute('aria-label',garageLabel)
  if(storage)$('showStorage').click()
  else $('enter').focus({preventScroll:true})
  resume();size();draw()
 }
 const input=rangeInput({active,cycle,choose,toggleLock,escape:()=>{
  if(look.enabled())look.release()
  else exit()
 },reset})
 $('enter').onclick=enter;$('exitRange').onclick=()=>exit()
 $('resupply').onclick=$('equipNow').onclick=()=>exit(true)
 $('prevGun').onclick=()=>cycle(-1);$('nextGun').onclick=()=>cycle(1)
 $('restart').onclick=reset
 practice.onchange=()=>{practice.blur();reset()}
 function report(){
  look.release()
  ui.showReport()
 }
 $('report').onclick=report
 results.oncancel=e=>{if(!rival.bot.hp||!state.hp)e.preventDefault()}
 results.onclose=()=>{last=0;input.release();draw()}
 $('again').onclick=e=>{results.close();reset();look.capture(e)}
 $('continue').onclick=e=>{
  results.close()
  if(!rival.bot.hp||!state.hp)exit()
  else look.capture(e)
 }
 guns.onchange=()=>{choose(guns.selectedIndex);guns.blur()}
 function turn(dx,dy){
  const rate=1.18/Math.max(310,canvas.clientHeight)
  view.turn(dx*rate,dy*rate)
 }
 const look=mouseLook(canvas,$('mouseAim'),input,()=>opened&&!results.open,turn)
 canvas.addEventListener('wheel',e=>{if(opened&&e.deltaY)cycle(Math.sign(e.deltaY))},{passive:true})
 const bounds=new T.Box3(new V(-31.9,0,-31.9),new V(31.9,22,31.9))
 function render(now,w,h){
  if(results.open)return
  const dt=last?clamp((now-last)/1000,1e-6,.1):1/60
  last=now
  if(finishAt){
   numbers.update(camera,dt,w,h)
   if(now>=finishAt){finishAt=0;report()}
   return
  }
  const pad=input.read(),gear=shelf.effects()
  const angle=view.movementAngle(state.position,rival.bot.position)
  const forward=new V(Math.sin(angle),0,-Math.cos(angle)),right=new V(-forward.z,0,forward.x)
  const wish=forward.clone().multiplyScalar(pad.y).addScaledVector(right,pad.x)
  const aimYaw=Math.atan2(forward.x,forward.z)
  const firing=arms.length>0&&(pad.fire||arms.some(m=>m.queued))
  if(pad.dash){
   const [x,y]=pad.dash
   startDash(state,forward.clone().multiplyScalar(y).addScaledVector(right,x))
  }
  state.time+=dt
  const move=drive(state,dt,wish,pad.sprint,pad.jump,gear.speed,22,aimYaw,firing)
  body.rotation.y=state.heading
  const pos=state.position
  state.flash*=Math.exp(-dt*13)
  rival.bot.flash*=Math.exp(-dt*13)
  if(!duel)stage.update(state.time,pos,dt)
  const selected=guns.value
  state.pitch=view.slope
  state.elevation=-view.slope
  const live=livePose(state,arms,selected,gear,posePlayer,move,pad.fire,dt)
  body.position.copy(pos);body.updateMatrixWorld(true)
  if(duel){
   hitZones(state,body)
   rival.step(state,dt,practice.value==='duel',incoming.spawn)
  }
  showDash();playerTrail(state);enemyTrail(duel?rival.bot:null)
  const targets=duel?rival.bot.boxes:stage.targets
  const aspect=w/h
  camera.aspect=aspect;camera.fov=aspect<.83?67:58
  camera.updateProjectionMatrix()
  const dist=view.update(pos,rival.bot.position,live.height,aspect,dt)
  const ray=new T.Ray(camera.position,camera.getWorldDirection(new V()))
  const end=ray.intersectBox(bounds,new V())||ray.at(62,new V())
  const hit=firstHit(view.locked?ray.origin:ray.at(dist-1.5,new V()),end,targets)
  // Lock steers the camera only. Rounds still follow their original trajectories.
  const aim=hit?hit.point.clone().addScaledVector(ray.direction,.08):end
  for(const [m,seq] of live.events)launch(m,seq,aim,fx.spawn)
  if(practice.value==='duel'&&hit&&live.events.length)rival.threatened()
  fx.tick(dt,duel&&protectedByDash(rival.bot)?[]:targets)
  if(duel){
   incoming.tick(dt,protectedByDash(state)?[]:state.boxes)
   ui.update(camera)
  }
  hitTime=Math.max(0,hitTime-dt)
  reticle.classList.toggle('locked',!!hit)
  reticle.classList.toggle('hit',hitTime>0)
  $('hitCount').classList.toggle('hit',hitTime>0)
  const activeGuns=arms.filter(a=>!selected||selected===a.key)
  const remaining=Math.max(0,...activeGuns.map(m=>(m.ready-state.time)/m.spec.period))
  $('reload').style.transform='scaleX('+(1-remaining)+')'
  numbers.update(camera,dt,w,h)
  renderer.render(scene,camera)
  // Leave the finishing hit readable before opening the damage report.
  if(duel&&(!state.hp||!rival.bot.hp)){setLock(false);finishAt=now+625}
 }
 return {active,render}
}
