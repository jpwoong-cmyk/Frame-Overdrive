import * as T from 'three'
import {magazines,drive,firstHit,launch,livePose} from './range.mjs'
import {rangeInput} from './controls.mjs'
import {effects} from './shots.mjs'
import {studio} from './studio.mjs'
import {fighter,createRival,hitZones,damage,strideDirection} from './combat.mjs'
import {damageUI} from './damage-ui.mjs'
import {colours} from './equipment.mjs'
const V=T.Vector3,$=id=>document.getElementById(id)
const clamp=T.MathUtils.clamp
export function createArena({body,rig,renderer,shelf,posePlayer,buildOpponent,prepare,draw,size,resume}){
 const canvas=renderer.domElement,main=document.querySelector('main')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.09,100)
 const guns=$('guns'),reticle=$('reticle')
 const stage=studio(scene)
 let opened=false,arms=[],state,last=0,angle=0,slope=0,score=0,hitTime=0,drag=null
 const shoulderOffset=aspect=>aspect<.83?Math.min(1.25,aspect*2.65):1.85
 const active=()=>opened
 const ui=damageUI(),results=$('results'),practice=$('practice')
 let rival,enemy,duel=true
 const incoming=effects(scene,(_,shot)=>ui.hit(shot,true))
 const fx=effects(scene,(target,shot)=>{
  if(duel){ui.hit(shot,false);hitTime=.14;return}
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
 function reset(){
  state=fighter(0,11)
  duel=practice.value!=='targets'
  stage.showTargets(!duel)
  enemy.model.visible=duel
  rival=createRival(enemy,shoulderOffset(canvas.clientWidth/canvas.clientHeight))
  arms=magazines(shelf.mounts())
  ui.reset(state,rival.bot,arms,duel)
  incoming.clear()
  last=0;score=0;hitTime=0;$('hitCount').textContent='0'
  fx.clear();input.release();drag=null
  angle=0;slope=.076
  for(const t of stage.targets)t.flash=0
 }
 function enter(){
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
  canvas.setAttribute('aria-label','Test arena. Move with WASD, drag to aim, hold F or click to fire, Space to jump, Shift to run.')
  canvas.focus({preventScroll:true})
  size();draw()
 }
 const garageLabel=canvas.getAttribute('aria-label')
 function exit(storage=false){
  if(!opened)return
  opened=false
  incoming.clear()
  if(document.pointerLockElement===canvas)document.exitPointerLock()
  input.release();drag=null;fx.clear()
  main.classList.remove('range');$('arena').hidden=true
  if(storage)main.classList.remove('wide')
  rig.add(body);body.position.set(0,-1.74,0);body.rotation.set(0,0,0)
  canvas.setAttribute('aria-label',garageLabel)
  if(storage)$('showStorage').click()
  else $('enter').focus({preventScroll:true})
  resume();size();draw()
 }
 const input=rangeInput(canvas,{active,cycle,choose,exit,reset})
 $('enter').onclick=enter;$('exitRange').onclick=()=>exit()
 $('resupply').onclick=$('equipNow').onclick=()=>exit(true)
 $('prevGun').onclick=()=>cycle(-1);$('nextGun').onclick=()=>cycle(1)
 $('restart').onclick=reset
 practice.onchange=()=>{practice.blur();reset()}
 function report(){
  input.release();drag=null
  ui.showReport()
 }
 $('report').onclick=report
 results.oncancel=e=>{if(!rival.bot.hp||!state.hp)e.preventDefault()}
 results.onclose=()=>{last=0;input.release();draw()}
 $('again').onclick=()=>{results.close();reset()}
 $('continue').onclick=()=>{
  results.close()
  if(!rival.bot.hp||!state.hp)exit()
 }
 guns.onchange=()=>{choose(guns.selectedIndex);guns.blur()}
 function turn(dx,dy){
  const rate=1.18/Math.max(310,canvas.clientHeight)
  angle+=dx*rate;slope=clamp(slope+dy*rate,-.62,.83)
 }
 function lock(){
  if(document.pointerLockElement===canvas){document.exitPointerLock();return}
  if(!canvas.requestPointerLock)return
  try{canvas.requestPointerLock()?.catch(()=>{$('mouseAim').textContent='Drag to aim'})}catch{}
 }
 $('mouseAim').onclick=lock
 if(!canvas.requestPointerLock)$('mouseAim').hidden=true
 document.addEventListener('pointerlockchange',()=>{
  $('mouseAim').textContent=document.pointerLockElement===canvas?'Esc · Release':'Mouse aim'
  input.release();drag=null
 })
 document.addEventListener('mousemove',e=>{
  if(opened&&document.pointerLockElement===canvas)turn(e.movementX,e.movementY)
 })
 window.addEventListener('keydown',e=>{
  if(opened&&!results.open&&e.code==='KeyM'&&!e.repeat&&!e.metaKey&&!e.ctrlKey)lock()
 })
 canvas.addEventListener('pointerdown',e=>{
  if(!opened)return
  if(e.pointerType==='mouse'&&e.button===0){
   input.held.set(e.pointerId,'fire');input.tap()
  }
  if(document.pointerLockElement!==canvas){
   canvas.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,id:e.pointerId}
  }
 })
 canvas.addEventListener('pointermove',e=>{
  if(!opened||drag?.id!==e.pointerId||document.pointerLockElement===canvas)return
  turn(e.clientX-drag.x,e.clientY-drag.y)
  drag.x=e.clientX;drag.y=e.clientY
 })
 function up(e){
  if(drag?.id===e.pointerId)drag=null
  input.held.delete(e.pointerId)
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,up)
 window.addEventListener('mouseup',()=>{if(opened&&document.pointerLockElement===canvas)input.held.delete(1)})
 canvas.addEventListener('wheel',e=>{if(opened&&e.deltaY)cycle(Math.sign(e.deltaY))},{passive:true})
 const bounds=new T.Box3(new V(-31.9,0,-31.9),new V(31.9,22,31.9))
 function render(now,w,h){
  if(results.open)return
  const dt=last?clamp((now-last)/1000,0,.1):1/60
  last=now;state.time+=dt
  const pad=input.read(),gear=shelf.effects()
  const forward=new V(Math.sin(angle),0,-Math.cos(angle)),right=new V(-forward.z,0,forward.x)
  const wish=forward.clone().multiplyScalar(pad.y).addScaledVector(right,pad.x)
  const move=drive(state,dt,wish,pad.sprint,pad.jump,gear.speed,22)
  const pos=state.position
  state.flash*=Math.exp(-dt*13)
  rival.bot.flash*=Math.exp(-dt*13)
  if(!duel)stage.update(state.time,pos,dt)
  const selected=guns.value
  state.pitch=slope
  const facing=Math.atan2(forward.x,forward.z)
  const running=state.velocity.lengthSq()>.08
  const desired=running&&state.time>state.braceUntil&&!pad.fire?Math.atan2(state.velocity.x,state.velocity.z):facing
  const turn=desired-body.rotation.y
  body.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(pad.fire||!state.gait?1:1-Math.exp(-dt*17))
  state.gaze=Math.sin(facing-body.rotation.y)
  state.elevation=-slope
  strideDirection(state,body.rotation.y)
  const live=livePose(state,arms,selected,gear,posePlayer,move,pad.fire,dt)
  body.position.copy(pos);body.updateMatrixWorld(true)
  if(duel){
   hitZones(state,body)
   rival.step(state,dt,practice.value==='duel',incoming.spawn)
  }
  const targets=duel?rival.bot.boxes:stage.targets
  const aspect=w/h
  camera.aspect=aspect;camera.fov=aspect<.83?67:58
  camera.updateProjectionMatrix()
  const dist=aspect<.83?10.5:9.35
  const side=shoulderOffset(aspect)
  const up=Math.max(0,live.height-1.38)*.64
  camera.position.copy(pos).addScaledVector(forward,-dist*Math.cos(slope)).addScaledVector(right,side)
  camera.position.y=Math.max(.55,4+up+dist*Math.sin(slope))
  camera.position.x=clamp(camera.position.x,-31.4,31.4)
  camera.position.z=clamp(camera.position.z,-31.4,31.4)
  camera.rotation.set(-slope,-angle,0,'YXZ')
  const ray=new T.Ray(camera.position,camera.getWorldDirection(new V()))
  const end=ray.intersectBox(bounds,new V())||ray.at(62,new V())
  const hit=firstHit(ray.at(dist-1.5,new V()),end,targets)
  // Converge on the exact point under the crosshair. No aim magnetism.
  const aim=hit?hit.point.clone().addScaledVector(ray.direction,.08):end
  for(const [m,seq] of live.events)launch(m,seq,aim,fx.spawn)
  fx.tick(dt,targets)
  if(duel){
   incoming.tick(dt,state.boxes)
   ui.update(camera)
  }
  hitTime=Math.max(0,hitTime-dt)
  reticle.classList.toggle('locked',!!hit)
  reticle.classList.toggle('hit',hitTime>0)
  $('hitCount').classList.toggle('hit',hitTime>0)
  const activeGuns=arms.filter(a=>!selected||selected===a.key)
  const remaining=Math.max(0,...activeGuns.map(m=>(m.ready-state.time)/m.spec.period))
  $('reload').style.transform='scaleX('+(1-remaining)+')'
  renderer.render(scene,camera)
  if(duel&&(!state.hp||!rival.bot.hp))report()
 }
 return {active,render}
}
