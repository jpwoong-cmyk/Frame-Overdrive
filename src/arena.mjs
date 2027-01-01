import {returnToHangar} from './pages.mjs'
import {arenaCamera,shoulderOffset} from './arena-camera.mjs'
import {startDash,dashCooldown,recovery,protectedByDash} from './dash.mjs'
import {boostTrail} from './boost-trail.mjs'
import {floatingDamage} from './floating-damage.mjs'
import {mouseLook} from './mouse-look.mjs'
import * as T from 'three'
import {magazines,drive,firstHit,launch,livePose,isSelected} from './range.mjs'
import {rangeInput} from './controls.mjs'
import {effects} from './shots.mjs'
import {studio} from './studio.mjs'
import {fighter,createRival,hitZones,damage} from './combat.mjs'
import {damageUI} from './damage-ui.mjs'
import {isUtility} from './arm-arsenal.mjs'
import {syncUtilities,anticipateBoulder,blockRate,guards,technicians,repairAllies} from './utility.mjs'
import {colours} from './equipment.mjs'
const V=T.Vector3,$=id=>document.getElementById(id)
const clamp=T.MathUtils.clamp
import {factions} from './roster.mjs'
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
 let opened=false,arms=[],weapons=[],state,last=0,score=0,hitTime=0
 const active=()=>opened
 const fromHangar=new URLSearchParams(location.search).get('via')==='hangar'
 const destination=fromHangar?'Hangar':'Workshop'
 $('exitRange').textContent='← '+destination
 const ui=damageUI(destination),results=$('results'),practice=$('practice')
 let rival,enemy,ally,friend,duel=true,finishAt=0
 const links=new Map()
 const marker=new T.Mesh(new T.RingGeometry(1.0,1.08,48),new T.MeshBasicMaterial({color:0x59eab7,side:T.DoubleSide,transparent:true,opacity:.75}));marker.rotation.x=-Math.PI/2;scene.add(marker);marker.visible=false
 function clearLinks(){for(const link of links.values())link.visible=false;marker.visible=false}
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
  if(!weapons.length)return
  if(index<0||index>=guns.length)return
  guns.selectedIndex=index
  const m=guns.value?weapons.find(a=>isSelected(a.key,guns.value)):undefined
  $('gunZone').textContent=m?(guns.value==='capPair'?'Crown pair':guns.value==='templePair'?'Side Head pair':m.label)+' · '+damage[m.id]+' HP/hit':'Linked  /  '+weapons.length+(weapons.length===1?' mount':' mounts')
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
  duel=['duel','still'].includes(practice.value)
  stage.showTargets(practice.value==='targets')
  enemy.model.visible=duel
  rival=createRival(enemy,shoulderOffset(canvas.clientWidth/canvas.clientHeight))
  arms=magazines(shelf.mounts());weapons=arms.filter(m=>!isUtility(m.spec));syncUtilities(state,arms)
  clearLinks()
  // A stationary damaged friendly Frame is a test fixture, not an opponent.
  if(technicians(state).length||practice.value==='support'){
   if(!ally){ally=buildOpponent(factions.X.troops[0],{});scene.add(ally.model)}
   friend=fighter(2.65,8.45);friend.hp=420;friend.maxHP=1000;friend.eyes=new V()
   ally.model.position.copy(friend.position);ally.model.rotation.y=Math.PI;ally.model.visible=true
   marker.position.copy(friend.position);marker.position.y=.035;marker.visible=true
  }else {friend=null;if(ally)ally.model.visible=false}
  ui.reset(state,rival.bot,weapons,duel)
  $('utilityRead').hidden=!Object.keys(state.utilities).length&&!friend
  if(practice.value==='support')$('score').hidden=true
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
   enemy=buildOpponent(factions.Z.troops[0],{armR:'rattle',shoulderL:'salvo'})
   scene.add(enemy.model)
  }
  main.classList.add('range');$('arena').hidden=false
  shelf.inCombat(true);prepare()
  opened=true;reset()
  guns.replaceChildren(new Option(weapons.length?'All weapons':arms.length?'Utilities only':'Unarmed',''))
  weapons.forEach(m=>{
   if(m.key==='capR'||m.key==='templeR')return
   const group=m.key==='capL'?'capPair':m.key==='templeL'?'templePair':m.key
   const title=group==='capPair'?'Crown pair':group==='templePair'?'Side Head pair':m.label
   guns.add(new Option(m.spec.name+' · '+title,group))
  })
  for(const key of ['shoot','prevGun','nextGun','guns'])$(key).disabled=!weapons.length
  $('unarmed').hidden=!!arms.length
  $('gunZone').textContent=weapons.length?'Weapon':arms.length?'Automatic utilities':'No weapon mounts in use'
  choose(0)
  scene.add(body)
  canvas.setAttribute('aria-label','Practice. Move with WASD, double-tap a direction to dash, Q toggles rival lock, aim with the mouse or swipe, click or hold F to fire. Esc releases the cursor. Space to jump, Shift to run.')
  canvas.focus({preventScroll:true})
  look.capture(event)
  size();draw()
 }
 const garageLabel=canvas.getAttribute('aria-label')
 function exit(storage=false){
  if(!opened)return
  shelf.inCombat(false);opened=false;setLock(false)
  numbers.clear();finishAt=0
  incoming.clear();clearLinks();if(ally)ally.model.visible=false
  look.release();fx.clear()
  if(fromHangar&&!storage){returnToHangar();return}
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
  state.mobility=gear.mobility||1
  const angle=view.movementAngle(state.position,rival.bot.position)
  const forward=new V(Math.sin(angle),0,-Math.cos(angle)),right=new V(-forward.z,0,forward.x)
  const wish=forward.clone().multiplyScalar(pad.y).addScaledVector(right,pad.x)
  const aimYaw=Math.atan2(forward.x,forward.z)
  const firing=weapons.length>0&&(pad.fire||weapons.some(m=>m.queued))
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
  if(practice.value==='targets')stage.update(state.time,pos,dt)
  if(friend){friend.time+=dt;repairAllies(state,[friend],dt);ally.pose('idle',(friend.time/2.2)%1,{},friend);ally.model.updateMatrixWorld(true)}
  const selected=guns.value
  state.pitch=view.slope
  state.elevation=-view.slope
  const live=livePose(state,arms,selected,gear,posePlayer,move,pad.fire,dt)
  body.position.copy(pos);body.updateMatrixWorld(true)
  if(duel){
   hitZones(state,body)
   rival.step(state,dt,practice.value==='duel',shot=>{if(firstHit(shot.from,shot.to,state.boxes,shot.spec.size||.12))anticipateBoulder(state,shot.duration);incoming.spawn(shot)})
  }
  showDash();playerTrail(state);enemyTrail(duel?rival.bot:null)
  const targets=duel?rival.bot.boxes:practice.value==='targets'?stage.targets:[]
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
  const activeGuns=weapons.filter(a=>isSelected(a.key,selected))
  const remaining=Math.max(0,...activeGuns.map(m=>(m.ready-state.time)/m.spec.period))
  $('reload').style.transform='scaleX('+(1-Math.min(1,remaining))+')'
  const util=$('utilityRead'),lines=[]
  const boulders=guards(state),techs=technicians(state)
  if(boulders.length){
   const slots=Object.entries(state.utilities).filter(([,u])=>u.spec.kind==='guard').map(([k,u])=>k.slice(-1)+' '+u.remaining+'/'+u.spec.capacity)
   lines.push('Boulder · '+Math.round(blockRate(state)*100)+'% block · '+slots.join(' · ')+(boulders.every(u=>!u.remaining)?' · BROKEN':boulders.some(u=>u.pose>.2)?' · GUARDING':''))
  }
  if(techs.length){
   const slots=Object.entries(state.utilities).filter(([,u])=>u.spec.kind==='repair').map(([k,u])=>k.slice(-1)+' '+u.remaining+'/'+u.spec.capacity)
   const distance=friend?state.position.distanceTo(friend.position):Infinity
   const status=techs.some(u=>u.target)?'REPAIRING':techs.every(u=>!u.remaining)?'RESERVE EMPTY':friend&&friend.hp===1000?'ALLY FULL':distance>4.5?'OUT OF RANGE':'READY'
   lines.push('Technician · '+status+' · '+slots.join(' · '))
  }
  if(friend)lines.push('FRIENDLY TEST FRAME · '+friend.hp+'/1000 HP · '+state.position.distanceTo(friend.position).toFixed(1)+'u'+(!techs.length?' · Equip Technician to repair':''))
  util.hidden=!lines.length;const txt=lines.join('\n');if(util.textContent!==txt)util.textContent=txt
  for(const link of links.values())link.visible=false
  // The visible repair link originates at the fitted service module.
  if(friend)for(const m of arms.filter(m=>m.spec.kind==='repair')){
   const u=state.utilities[m.key];if(!u.target)continue
   let link=links.get(m.key)
   if(!link){link=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(6),3)),new T.LineBasicMaterial({color:0x59eab7,transparent:true,opacity:.9}));link.frustumCulled=false;scene.add(link);links.set(m.key,link)}
   const from=new V(0,0,.34).applyMatrix4(m.mesh.matrixWorld),to=friend.joints.Spine.clone().add(new V(0,.45,0)).applyMatrix4(ally.model.matrixWorld)
   const attr=link.geometry.attributes.position;attr.setXYZ(0,...from.toArray());attr.setXYZ(1,...to.toArray());attr.needsUpdate=true;link.visible=true
  }
  const watched=activeGuns.filter(m=>m.spec.heat)
  if(watched.length){
   const hot=watched.reduce((a,b)=>b.heat>a.heat?b:a),pct=Math.round(hot.heat)
   const mode=hot.locked?'OVERHEATED':pct>=85?'CRITICAL':pct>=65?'WARNING':watched.some(m=>m.charging)?'CHARGING':'HEAT'
   $('gunZone').textContent=mode+' · '+pct+'%';$('gunZone').style.color=pct>=85?'#ff7152':pct>=65?'#ffd079':''
  }else {$('gunZone').style.color='';if(!weapons.length)$('gunZone').textContent=arms.length?'Automatic utilities':'No weapon mounts in use'}

  numbers.update(camera,dt,w,h)
  renderer.render(scene,camera)
  // Leave the finishing hit readable before opening the damage report.
  if(duel&&(!state.hp||!rival.bot.hp)){setLock(false);finishAt=now+625}
 }
 return {active,render}
}
