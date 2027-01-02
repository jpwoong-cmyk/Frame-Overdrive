import {watchLandscape} from './orientation.mjs'
import {clock,scan,arrows} from './operation.mjs'
import {applyCopies,tuning} from './exchange.mjs'
import {details} from './rolls.mjs'
import {ensureSet} from './model-library.mjs'
import {factions,zBoss} from './roster.mjs'
import {gameStorage} from './cloud.mjs'
import {activePilot} from './save-keys.mjs'
import {core} from './core.mjs'
import {forms} from './wildforms.mjs'
import {stash,hunting} from './hunt.mjs'
import {returnToHangar} from './pages.mjs'
import {shellFor} from './roster.mjs'
import {streetCapacity} from './mission.mjs'
import {payout} from './wallet.mjs'
import {recover} from './recovery.mjs'
import {commandHUD,tint} from './command-hud.mjs'
import {readPosts,savePostHealth} from './posts.mjs'
import {installAtlas} from './atlas.mjs'
import {districts,regionAt} from './world.mjs'
import {fieldDisplay,governor,pixelRatio} from './graphics.mjs'
import * as T from 'three'
import {rangeInput} from './controls.mjs'
import {mouseLook} from './mouse-look.mjs'
import {floatingDamage} from './floating-damage.mjs'
import {recovery,dashCooldown} from './dash.mjs'
import {firstHit} from './range.mjs'
import {chart,planView} from './cartography.mjs'
import {wear,readPlates} from './plate-style.mjs'
import {models} from './kit.mjs'
import {landscape} from './landscape.mjs'
import {follow} from './field-camera.mjs'
import {sortie} from './patrols.mjs'
import {sites,safe,EDGE,ground} from './region.mjs'
import {patrolMember} from './roster.mjs'
import {npcGear} from './field-rig.mjs'
import {fitRight,readSalvage,recoveryIds} from './field-loadout.mjs'
import {heavyGun} from './arm-arsenal.mjs'
import {guards,technicians} from './utility.mjs'
import {rememberGear,readGear} from './equipment.mjs'
const V=T.Vector3,$=id=>document.getElementById(id),clamp=T.MathUtils.clamp
const fmt=n=>String(n).padStart(2,'0')
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const isTouch=matchMedia('(pointer:coarse)')
function speaker(){
 let ctx,noise,mute=false
 const init=()=>{
  if(mute||!window.AudioContext)return
  if(!ctx){
   ctx=new AudioContext()
   noise=ctx.createBuffer(1,ctx.sampleRate*.34,ctx.sampleRate)
   const a=noise.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }
 for(const type of ['keydown','pointerdown'])window.addEventListener(type,init,{once:true})
 $('mute').onclick=()=>{mute=!mute;$('mute').textContent=mute?'Sound off':'Sound on';init()}
 return (kind,d=0)=>{
  if(!ctx||mute||ctx.state!=='running')return
  const tone=kind==='salvage'||kind==='reload'
  const t=ctx.currentTime,fx=ctx.createGain(),b=tone?ctx.createOscillator():ctx.createBufferSource(),f=ctx.createBiquadFilter()
  if(tone){
   b.frequency.value=kind==='salvage'?580:354;b.frequency.exponentialRampToValueAtTime(b.frequency.value*1.62,t+.1)
  }else b.buffer=noise
  const boom=kind==='burst'||kind==='lost'
  f.frequency.value=tone?1700:boom?241:kind==='gun'?1450:800
  const len=boom?.32:tone?.135:.106
  fx.gain.setValueAtTime((boom?.5:tone?.052:.19)/(1+d*.12),t)
  fx.gain.exponentialRampToValueAtTime(.0001,t+len);b.connect(f);f.connect(fx);fx.connect(ctx.destination)
  b.start(t);b.stop(t+len+.01)
 }
}
export async function startField({canvas,renderer,load,rig,name}){
 const lite=!renderer,view=lite?planView(canvas):null,scene=new T.Scene()
 const cam=new T.PerspectiveCamera(56,1,.12,1750),orbit=follow(cam)
 const player=rig(null,load)
 const npc=[]
 for(let slot=0;slot<streetCapacity;slot++){
  for(const offset of [0,2])npc.push(rig(patrolMember(1,offset),npcGear[offset+slot%2]))
 }
 // Isolate the landscape so river reflections and test views never move or draw the actors.
 const valley=new T.Scene(),vista=cam.clone()
 scene.add(valley)
 const land=lite?null:landscape(valley,await models())
 let visiting=false,environmentTime=0
 scene.add(new T.HemisphereLight(0xfffdee,0x728a78,2.2))
 const nums=floatingDamage($('damageCloud')),pause=$('pause')
 let w,h,noticeUntil=0,reload=false,lock=null
 let sectors=[],radarAt=0,currentRatio=0
 const pace=governor()
 const pilot=activePilot(gameStorage()),bagKey=stash(pilot)
 let bag=[]
 try{bag=readSalvage(JSON.parse(gameStorage().getItem(bagKey)))}catch{}
 function notice(text){$('notice').textContent=text;noticeUntil=performance.now()+2600}
 const sound=speaker()
 applyCopies(player.gear,pilot)
 const posts=readPosts(pilot,gameStorage(),true)
 // A distant post can take hits before its 3D rig is needed.
 for(const post of posts)post.tuning=tuning(pilot,post.id)
 const brain=core();brain.resume()
 const sim=sortie({scene,player,npc,notice,sound,posts,brain,strategic:true,operations:true,
  createGuard:post=>{
   post.kit.shell=shellFor(post)
   wear(post.kit,readPlates(pilot,post.id))
   const r=rig(post.kit,post.gear);applyCopies(r.gear,pilot,post.id,post.tuning);return r
  },
  prepareBoss(unit){
   if(!lite&&unit.side==='X')ensureSet(factions.X.story[unit.skin].set).catch(()=>{})
  },
  createBoss(side,skin){
   const gear={armR:'striker01',shoulderL:'hail01'}
   if(side==='Z')return rig(zBoss,gear)
   // Keep the fight playable even if the selected full suit is slow or unavailable.
   const vendor=factions.X.story[skin]
   const boss=rig({...factions.X.troops[skin],boss:true},gear)
   if(!lite)ensureSet(vendor.set).then(()=>boss.changeTroop(vendor))
    .catch(e=>console.warn('Using the matching infantry suit for this commander',e))
   return boss
  },
  recoverHull(item){if(!pilot)return false;try{recover(pilot,gameStorage(),item);return true}catch{return false}},
  saveGuard(post){try{savePostHealth(pilot,post)}catch{notice('Could not save companion condition')}},
  number:(...args)=>{if(!lite)nums.add(...args)},bag,
  saveBag(){try{gameStorage().setItem(bagKey,JSON.stringify(bag));return true}catch{return false}},
  onGear(id){
   fitRight(load,id)
   const saved=readGear()
   fitRight(saved,id);rememberGear(saved)
   scene.remove(player.model)
   player.model.traverse(m=>{if(m.material)m.material.dispose()})
   Object.assign(player,rig(null,load));applyCopies(player.gear,pilot);scene.add(player.model)
   return player.gear
  },seed:Math.floor(Math.random()*4294967295)})
 const mission=sim.mission,settle=payout(pilot)
 let landed=false
 function returnHQ(){
  if(!mission.result)mission.abort()
  look.release()
  returnToHangar()
 }
 const main=document.querySelector('main')
 main.classList.add('range','fieldmode');main.classList.toggle('lite',lite)
 $('arena').hidden=$('field').hidden=false
 $('loading').hidden=true
 canvas.setAttribute('aria-label',lite?'Frontier overhead battle. WASD to move, hold F to fire at the nearest eligible target.':'Frontier. WASD to move, Q to track, F or click to fire, G to collect, V for world views, Esc for menu.')
 $('arena').setAttribute('aria-label','Frontier')
 const squad=commandHUD($('squad'),sim,posts,notice)
 $('studio').setAttribute('aria-label','Frontier')
 const map=$('markers'),ink=map.getContext('2d')
 const display=fieldDisplay(isTouch.matches,lite,()=>{
  pace.restart(true)
  resize()
 })
 const graphics=display.options
 function resizeWorld(){
  if(!renderer||!w||!h)return
  const ratio=pixelRatio(graphics,devicePixelRatio,pace.scale,w,h)
  if(currentRatio!==ratio||canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
   renderer.setDrawingBufferSize(w,h,ratio)
   currentRatio=ratio
  }
  const measured=pace.rate?pace.rate+' FPS measured':'Measuring on resume'
  $('bufferStats').textContent=canvas.width+' × '+canvas.height+' px  ·  '+Math.round(pace.scale*100)+'% scale  ·  '+measured+'  ·  '+graphics.fps+' FPS cap'
 }
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight
  if(!w||!h)return
  map.width=w;map.height=h
  if(renderer){
   resizeWorld()
   land.configure(graphics)
  }else{canvas.width=w;canvas.height=h}
  cam.aspect=w/h;cam.fov=w/h<.83?66:56;cam.updateProjectionMatrix()
  vista.aspect=cam.aspect;vista.fov=cam.fov;vista.updateProjectionMatrix()
 }
 resize();new ResizeObserver(resize).observe(canvas)
 function dropLock(){lock=null;if(orbit.locked)orbit.toggle()}
 function toggleLock(){
  if(!sim.target)return notice('No target nearby')
  if(lock)return dropLock()
  lock=sim.target;orbit.toggle()
 }
 function choose(i){if(squad.key(i))return;if(i<sim.me.selectors.length)sim.me.active=i}
 const active=()=>landed&&!mission.result&&!pause.open&&!visiting&&!pausedForRotation()
 const input=rangeInput({active,cycle:sim.cycle,choose,toggleLock,escape:()=>{if(squad.cancel())return;if(look.enabled())look.release();else menu()},reset:()=>{reload=true}})
 const look=mouseLook(canvas,$('mouseAim'),input,active,(x,y)=>orbit.turn(x*1.38/h,y*1.38/h))
 canvas.addEventListener('wheel',e=>{if(active()){e.preventDefault();sim.cycle(Math.sign(e.deltaY))}},{passive:false})
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.addEventListener('mousedown',e=>{if(e.button===0&&active()){input.tap();input.held.set('mouse','fire')}})
 const held=new Set()
 const views=[
  [-24,.78,-54,-1,.5,-70],
  [-11.9,1.25,-40,-17.3,3.07,-49],
  [-25,3,-64,-90,26,-70],
  [-34,2,-59,-80,5,-67],
  [-7702,5,-37167,-7700,5,-37200],[-20700,5,18734,-20700,5,18700],[515.5,5.5,-215,523,5,-250],
  [-28304,6,-26469,-28297,6,-26504],[31404,8,-20367,31413,4,-20391],
  [-31898,8,10332,-31915,7,10292],[37800,7,-7262,37817,6,-7306],
  [-5400,10,19440,-5500,0,19426],[25898,8,24933,25916,4,24899]
 ]
 function selectView(){
  const v=views[Number($('vantage').value)]
  vista.position.fromArray(v);vista.lookAt(v[3],v[4],v[5]);vista.updateMatrixWorld()
 }
 function tour(enable){
  if(lite)return
  visiting=enable
  look.release();held.clear();input.release();pace.restart()
  if(pause.open)pause.close()
  main.classList.toggle('visiting',enable)
  $('scenic').hidden=!enable
  if(enable){
   $('scenicWind').value=String(graphics.wind)
   selectView();$('vantage').focus({preventScroll:true})
  }else canvas.focus({preventScroll:true})
 }
 $('lookRiver').hidden=lite
 $('lookRiver').onclick=()=>tour(true)
 $('backToField').onclick=()=>tour(false)
 $('vantage').onchange=selectView
 $('scenicWind').onchange=()=>{
  $('wind').value=$('scenicWind').value
  $('wind').dispatchEvent(new Event('change'))
 }
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||pause.open||pausedForRotation())return
  if(!lite&&(e.code==='KeyV'||(visiting&&e.code==='Escape'))){
   e.preventDefault();tour(!visiting);return
  }
  if(visiting){
   if(e.code==='KeyP'){e.preventDefault();tour(false);menu()}
   return
  }
  held.add(e.code)
  if(e.code==='KeyG')sim.collect()
  if(e.code==='KeyH')returnHQ()
  if(e.code==='KeyP'){e.preventDefault();menu()}
 })
 window.addEventListener('keyup',e=>held.delete(e.code))
 window.addEventListener('blur',()=>held.clear())
 document.addEventListener('visibilitychange',()=>{pace.restart();if(document.hidden&&active())menu()})
 function resume(){
  if(!landed||mission.result)return
  pause.close();held.clear();input.release();pace.restart();canvas.focus({preventScroll:true})
 }
 function travel(i){
  const drop=sim.travel(i)
  if(!drop)return
  landed=true;dropLock();orbit.reset();orbit.turn(drop.yaw,0);nums.clear();radarAt=0;resume()
 }
 function menu(cargo=false){
  if(pause.open)return
  squad.cancel()
  look.release();held.clear();input.release();display.show(false)
  const result=mission.result,{ally,enemy,alive}=mission
  pause.classList.toggle('landing',!landed)
  pause.classList.toggle('finished',!!result)
  $('resume').hidden=!landed||!!result
  $('lookRiver').hidden=lite||!landed||!!result
  $('mapTitle').textContent=result?'Mission report':landed?'World map':'World mission'
  $('totalX').textContent='FrameX  /  '+alive.X
  $('totalZ').textContent='FrameZ  /  '+alive.Z
  const phase={escaped:'Convoy escaped',timeout:'Time expired',victory:'Mission complete',defeat:'Allies lost',disabled:'Your Frame was disabled',uncommitted:'No alliance formed'}
  $('phase').textContent=result?phase[result.status]:ally?'Allied with Frame'+ally:'Neutral  /  First contact'
  $('objective').textContent=result?
   (ally?alive[ally]+' Frame'+ally+' allies survived. '+alive[enemy]+' Frame'+enemy+' enemies remain.':'Mission ended before you joined a faction.'):
   ally?'Defeat Frame'+enemy+' with your crew. Reinforcements arrive six seconds after you clear a town.':
   'First hit chooses your enemy. Clear all three objectives in 10 minutes. Open the map after first contact to intercept three runners on the marked road, then cross into the boss region.'
  const convoy=mission.escort
  $('objective').textContent+=' Squad defeats '+Math.min(50,mission.kills)+'/50 · Boss '+(mission.boss&&!mission.boss.hp?'1':'0')+'/1 · Intercept '+(convoy?3-convoy.left:0)+'/3.'
  if(!result&&ally){
   if(convoy.left)$('objective').textContent+=' Stop the runners before they escape in '+clock(convoy.remaining)+'.'
   if(mission.boss?.hp)$('objective').textContent+=' Boss in '+districts[mission.boss.site.region]+'.'
   $('objective').textContent+=' '+clock(mission.remaining)+' left.'
  }
  const reward=result?'+'+result.coins+' OD coins':'Victory pays 1 OD coin per surviving allied troop.'
  try{$('reward').textContent=reward+'  /  Balance '+settle(result)+' OD'}
  catch{$('reward').textContent=reward+'  /  Could not save balance'}
  $('exitRule').textContent=result?'Your next mission starts with fresh patrols.':'Return to HQ keeps collected gear. Drones leave and no coins are awarded.'
  pause.showModal()
  resizeWorld()
  $('perf').textContent=lite?'Overhead mode · WebGL 2 unavailable. Enable hardware acceleration and reopen for the 3D world and garage.':
    (pace.rate||'–')+' FPS   /   '+land.count+' terrain tiles   /   '+renderer.info.render.calls+' draws   /   '+Math.round(renderer.info.render.triangles/1000)+'k triangles'
  const mounted=[...sim.me.arms,...sim.me.modules]
  const parts=[...new Set(mounted.map(m=>m.spec.name))]
  if(load.shin)parts.push(({damp:'Recoil damper',jump:'Jump',speed:'Speed'})[load.shin])
  $('fitted').textContent=name+'  /  '+parts.join(' · ')
  atlas.show(landed?sim.me.position:null,sim.route);pause.scrollTop=0
  const list=$('bag');list.replaceChildren()
  $('countBag').textContent=' / '+bag.length
  if(!bag.length)list.textContent='Cyan armour plates collect automatically within 3 m. Use G or Take within 5 m for any drop.'
  for(const t of bag){
   const row=document.createElement('div')
   if(t.kind==='armour')row.className='plateDrop'
   row.textContent=(t.kind==='armour'?'Armour · ':'')+t.label+' · '+details(t)+' · '+t.condition+'%'
   if(!hunting(pilot)&&t.kind==='weapon'&&recoveryIds.includes(t.id)){
    const btn=document.createElement('button');btn.textContent=load.armR===t.id?'Fitted':load.armR===heavyGun?'Replace Colossus':'Fit right'
    btn.disabled=load.armR===t.id
    btn.onclick=()=>{sim.fit(t.id);resume()}
    row.append(btn)
   }
   list.append(row)
  }
  if(result)$('recall').focus({preventScroll:true})
  else if(!landed)$('mapRegion').focus({preventScroll:true})
  else if(cargo)list.scrollIntoView({block:'nearest'})
 }
 $('radar').onclick=$('fieldMenu').onclick=()=>menu()
 $('cargo').onclick=()=>menu(true)
 $('resume').onclick=resume
 pause.oncancel=e=>{e.preventDefault();if(!$('graphicsPanel').hidden){display.show(false);$('graphicsTab').focus()}else resume()}
 pause.addEventListener('keydown',e=>{
  if(e.code==='KeyP'&&!e.repeat){e.preventDefault();e.stopPropagation();resume()}
 })
 $('recall').onclick=returnHQ
 $('take').onclick=()=>sim.collect()
 $('mag').onclick=()=>{reload=true}
 $('weaponTitle').onclick=()=>sim.cycle(1)
 $('aimZ').onclick=toggleLock
 const atlas=installAtlas(travel,mission,posts)
 $('tips').textContent=lite?'WASD  Move     Shift  Run     F  Auto-aim & fire     G  Collect     P  Map':
  'WASD  Move     Shift  Run     Space  Jump     Q  Lock     F  Fire     G  Collect     P  Map     V  Views'
 $('guide').innerHTML=(lite?'Overhead view · Move with WASD or the stick. Fire auto-targets the nearest eligible target.':'Click to aim and fire. Move the mouse, drag on touch or use IJKL to look around. Press M to release the mouse. Q tracks the nearest eligible target.')+
  '<br>WASD or arrows to move. Hold Shift to run, double-tap a direction to dash. Space jumps. Hold F to fire, R reloads. Press 1 for all or 2–5 for one companion. Then 1 follows, 2 rushes or focuses repair, 3 defends here and 4 acts autonomously. Esc cancels. E cycles weapons, 0 links all mounts. Paired guns fire together. Boulder Fist blocks automatically and Technicians repair nearby friendly patrols. G collects. Repair for 25 OD or add 5 OD for FrameX or FrameZ armour. White parts are intact, red parts are critical and black parts are offline. H returns to HQ. P opens the map.<br>Green markers identify posted companions. Blue marks FrameX and orange marks FrameZ. Patrols walk between regions and fight when they meet. Your first hit on a faction chooses your enemy. Hunt neutral roadside Wildforms for up to three mission-only drones. Duplicates occupy separate slots. Offensive drones engage only your enemy faction. Cyan armour plates collect automatically within 3 m. G or Take collects any drop within 5 m. Fit plates in Armoury → Armour. Collected equipment stays with you on withdrawal. The cyan radar arrow shows your movement. Red chevrons count nearby enemies by direction. B marks the boss bearing. Boss loot goes straight into salvage.'
 const ip=new V()
 function move(dt){
  const pad=input.read(),p=sim.me.position
  if(lock&&(!lock.hp||(lock.wild?!sim.wildlife.active.includes(lock)||!lock.root.visible:(mission.enemy&&lock.side!==mission.enemy)||!sim.troops.includes(lock))))dropLock()
  orbit.face(p,lock?.position)
  const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
  if(!lite)orbit.turn(axis('KeyL','KeyJ')*dt*2,axis('KeyK','KeyI')*dt*1.24)
  const angle=lite?0:orbit.angle
  const forward=new V(Math.sin(angle),0,-Math.cos(angle)),right=new V(-forward.z,0,forward.x)
  const dir=(x,y)=>forward.clone().multiplyScalar(y).addScaledVector(right,x)
  const t=lite?sim.target:lock
  const yaw=t?Math.atan2(t.position.x-p.x,t.position.z-p.z):Math.PI-angle
  sim.advance(dt,{wish:dir(pad.x,pad.y),yaw,slope:orbit.slope,fire:pad.fire,jump:pad.jump,run:pad.sprint,dash:pad.dash&&dir(...pad.dash),reload,
   aim(height,zones){
    orbit.track(p,t?.boxes[1]?.position,height,w/h,sim.near)
    if(t?.boxes[1])return t.boxes[1].position.clone()
    const ray=new T.Ray(cam.position,cam.getWorldDirection(new V()))
    const end=ray.at(145,new V())
    const hit=firstHit(ray.origin,end,zones,.09)
    return hit?hit.point.addScaledVector(ray.direction,.47):end
   }})
  const arrival=sim.takeArrival()
  if(arrival){dropLock();orbit.reset();orbit.turn(arrival.yaw,0);nums.clear();radarAt=0}
  reload=false
 }
 function text(id,v){const el=$(id);if(el.textContent!==v)el.textContent=v}
 function screen(a){
  ip.copy(a).project(cam)
  return ip.z<1&&ip.z>-1?[(ip.x+1)*w/2,(1-ip.y)*h/2]:null
 }
 function hud(dt,now,project){
  const b=sim.me,p=b.position,atBase=safe(p.x,p.z),near=sim.nearest
  const distLoot=near?dist(near.position,p):Infinity
  const small=w<660||h<500
  const units=sim.troops.filter(t=>t.hp)
  text('clock',clock(mission.remaining))
  const extra=posts.filter(g=>!g.slot&&g.hp).length
  const count=side=>String(mission.alive[side])+(extra&&mission.ally===side?'+'+extra:'')
  text('friendly',count('X'));text('hostile',count('Z'))
  text('location',atBase?'Kestrel Valley':sim.site?.road?districts[regionAt(p.x,p.z)]+' · Road':sim.site?.name??districts[regionAt(p.x,p.z)])
  const foes=units.some(t=>!t.guard&&t.side===mission.enemy&&dist(t.position,p)<120)
  text('readings',mission.enemy?'TARGET FRAME'+mission.enemy+(foes?'':'  /  P · MAP'):'NEUTRAL  /  HIT X OR Z TO CHOOSE')
  const convoy=mission.escort
  text('scoreLine','Squad '+Math.min(50,mission.kills)+'/50 · Boss '+(mission.boss&&!mission.boss.hp?'✓':'0/1')+' · Intercept '+(convoy?3-convoy.left:0)+'/3')
  const route=sim.route
  const runners=units.filter(b=>b.unit?.escort).sort((a,b)=>dist(a.position,p)-dist(b.position,p))
  const waypoint=runners[0]?.position||route?.gate
  const bearing=waypoint?Math.atan2(waypoint.x-p.x,p.z-waypoint.z)-(lite?0:orbit.angle):0
  const arrow='↑↗→↘↓↙←↖'[Math.round(bearing*4/Math.PI)&7]
  const guidance=waypoint?arrow+' '+(runners.length?'Runner':route.name)+' · '+Math.ceil(dist(waypoint,p))+' m':convoy?.left?'Map → '+convoy.name:mission.boss?.hp?'Boss · '+districts[mission.boss.site.region]:''
  text('routeLine',(convoy?.left?clock(convoy.remaining)+'   ':'')+guidance)
  const deg=((Math.round(orbit.angle*180/Math.PI)%360)+360)%360
  text('compass',lite?'OVERHEAD   /   N ↑':['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8]+'   '+String(deg).padStart(3,'0')+'°')
  if(now>=radarAt){
   sectors=scan(p,mission,lite?0:orbit.angle)
   chart($('mini'),sim,lite?0:orbit.angle);radarAt=now+153
  }
  if($('cargo').lastElementChild.textContent!==fmt(bag.length))$('cargo').lastElementChild.textContent=fmt(bag.length)
  squad.draw()
  const selected=sim.active(b),m=selected[0],rem=Math.max(0,...selected.map(m=>m.reloading||0))
  const pair=selected.length===2&&selected.every(g=>g.id===m.id)&&['capL','templeL'].includes(m.key)
  const group=pair?(m.key==='capL'?'CROWN PAIR':'SIDE PAIR'):selected.length>1?'ALL MOUNTS':m?.key==='armHeavy'?'BOTH ARMS':m?.label.replace(' · Grade 01','').toUpperCase()
  const hot=selected.reduce((a,g)=>!a||g.heat>a.heat?g:a,null)
  const heat=hot?.locked?'COOLING':hot?.spec.heat?Math.round(hot.heat)+'%':''
  $('thermal').hidden=!heat
  $('thermal').style.width=(hot?.heat||0)+'%'
  $('thermal').style.background=hot?.locked?'#ff6647':'#f4b860'
  text('weaponTitle',!m?'Support':pair||selected.length===1?m.spec.name:selected.length+' linked')
  text('ammoLine',!m?'AUTOMATIC':group+(heat?' · '+heat:''))
  const display=!m?'—':rem?'RLD <small>'+rem.toFixed(1)+'s</small>':fmt(selected.reduce((a,m)=>a+m.ammo,0))+' <small>/ '+selected.reduce((a,m)=>a+m.cap,0)+'</small>'
  if($('mag').innerHTML!==display)$('mag').innerHTML=display
  const drones=sim.wildlife.drones
  $('fieldSupport').hidden=!b.modules.length&&!drones.length
  if(b.modules.length||drones.length){
   const list=drones.length?[drones.length+'/3 '+(small?'drones':drones.map(d=>forms[d.i][1]).join(' · '))]:[]
   const shield=guards(b),tech=technicians(b),left=items=>items.reduce((sum,u)=>sum+u.remaining,0)
   if(shield.length)list.push('Guard '+left(shield))
   if(tech.length)list.push((tech.some(u=>u.target)?'Repairing ':'Repair ')+left(tech))
   text('fieldSupport',list.join(' · '))
  }
  $('take').hidden=distLoot>5.2
  if(distLoot<=5.2)text('take',(isTouch.matches?'Take ':'G  /  Take ')+(near.kind==='armour'?'armour · '+near.label.split(' · ')[0]:near.label)+(near.hull?'':'  ·  '+near.condition+'%'))
  $('notice').hidden=now>noticeUntil
  if(Math.max(Math.abs(p.x),Math.abs(p.z))>EDGE-4&&now>noticeUntil)notice('Region boundary  /  Turn back')
  const cd=recovery(b)
  $('dash').style.setProperty('--charge',1-cd/dashCooldown)
  $('dash').firstElementChild.textContent=cd>0?cd.toFixed(1):'Dash'
  text('aimZ',lock?'UNLOCK':small?'LOCK':'Q  LOCK')
  $('aimZ').setAttribute('aria-pressed',String(!!lock))
  $('reticle').classList.toggle('tracking',!!lock)
  $('reticle').classList.toggle('hit',sim.marked)
  $('tint').style.opacity=sim.impact?1:0
  ink.clearRect(0,0,w,h)
  ink.textAlign='center';ink.font='bold '+(small?10:11)+'px monospace'
  if(route&&!runners.length){
   const gate=project(new V(route.gate.x,ground(route.gate.x,route.gate.z)+6,route.gate.z))
   if(gate){
    ink.save();ink.fillStyle='#071721de'
    const width=ink.measureText(route.name).width+22
    ink.fillRect(gate[0]-width/2,gate[1]-20,width,24)
    ink.fillStyle='#81ffff';ink.fillText(route.name,gate[0],gate[1]-5)
    ink.fillText('▼',gate[0],gate[1]+14);ink.restore()
   }
  }
  const head=project(p.clone().add(new V(0,3.4,0)))
  if(head)arrows(ink,sectors,head[0],head[1],small?34:54)
  const placed=[]
  for(const t of units){
   if(dist(t.position,p)>130)continue
   const top=t.position.clone();top.y+=t.unit?.boss?6.5:4.15
   const a=project(top)
   if(!a)continue
   const [X,Y]=a
   let y=Y-(lite?23:6)
   while(placed.some(v=>Math.abs(X-v.x)<(small?46:70)&&Math.abs(y-v.y)<29))y-=30
   placed.push({x:X,y})
   const color=t.unit?.boss?'#ff3656':t.guard?'#7ef0ae':t.side==='X'?'#48eaff':'#ff6741'
   const locked=lock===t
   const size=locked?79:small?33:49
   ink.fillStyle='#0a1723d9';ink.fillRect(X-size*.5-2,y-3,size+4,7)
   t.parts?.forEach((x,i)=>{ink.fillStyle=tint(x);ink.fillRect(X-size*.5+i*size/13,y-1,Math.max(1,size/13-.6),3)})
   ink.beginPath();ink.moveTo(X-5,y+6);ink.lineTo(X+5,y+6);ink.lineTo(X,y+11);ink.fill()
   if(t.unit?.boss||t.unit?.escort||t.guard||locked||!small){
    ink.fillStyle='#0a1723d9';ink.fillRect(X-size*.5-2,y-18,size+4,15)
    ink.fillStyle=color;ink.fillText(t.unit?.boss?'BOSS':t.unit?.escort?'RUNNER':t.guard?t.guard.name:(locked?'LOCK  ':'')+t.side+'-'+fmt(t.index),X,y-6)
   }
  }
  for(const a of sim.wildlife.active){
   if(dist(a.position,p)>55)continue
   const pos=project(a.position)
   if(!pos)continue
   const [x,y]=pos
   ink.fillStyle='#ffdc89'
   if(lite){ink.beginPath();ink.arc(x,y,4,0,7);ink.fill()}
   ink.fillText((lock===a?'◆ ':'')+a.name+' · '+a.hp,x,y-26)
  }
  for(const d of sim.wildlife.drones)if(lite){
   const xy=project(d.root.position)
   if(xy){ink.fillStyle='#85fff3';ink.fillRect(xy[0]-2,xy[1]-2,5,5)}
  }
  for(const t of sim.loot){
   if(dist(t.position,p)>106)continue
   const top=t.position.clone();top.y+=2.7;const a=project(top);if(!a)continue
   const [x,y]=a
   const plate=t.kind==='armour'
   ink.save();ink.translate(x,y-(lite?18:0));ink.rotate(Math.PI*.25);ink.fillStyle='#141b23';ink.fillRect(-6,-6,12,12);ink.fillStyle=plate?'#57f5ff':'#ffbe42';ink.fillRect(-4,-4,8,8);ink.restore()
   if(plate&&(t===near||dist(t.position,p)<30)){
    const label='Armour · '+t.label+' · '+Math.ceil(dist(t.position,p))+' m'
    const width=ink.measureText(label).width+12,top=y-30-(lite?18:0)
    if(!placed.some(v=>Math.abs(x-v.x)<width&&Math.abs(top-v.y)<18)){
     ink.fillStyle='#091b23ea';ink.fillRect(x-width/2,top,width,18)
     ink.fillStyle='#72f7ff';ink.fillText(label,x,top+13)
     placed.push({x,y:top})
    }
   }else if(t===near&&distLoot>5.2){
    ink.fillStyle='#141c21e8';ink.fillRect(x-24,y-28-(lite?18:0),48,16);ink.fillStyle='#ffca54'
    ink.fillText(Math.ceil(distLoot)+' m',x,y-16-(lite?18:0))
   }
  }
  if(!lite)nums.update(cam,dt,w,h)
 }
 menu()
 const pausedForRotation=watchLandscape(()=>{
  held.clear();input.release();look.release();reload=false;pace.restart()
 })
 function render(now){
  if(pausedForRotation()){requestAnimationFrame(render);return}
  brain.tick(!document.hidden&&!pause.open&&!visiting&&pace.rate>=graphics.fps*.83&&!sim.target?.preAim&&!sim.me.preAim)
  if(squad.pending){input.release();held.clear();pace.restart();requestAnimationFrame(render);return}
  const dt=(!pause.open&&w&&h)?pace.tick(now,graphics):null
  if(dt!==null){
   environmentTime+=dt
   if(visiting){
    if(currentRatio!==pixelRatio(graphics,devicePixelRatio,pace.scale,w,h))resizeWorld()
    land.update(vista.position,vista,environmentTime)
    land.reflect(renderer,vista,environmentTime)
    renderer.render(valley,vista)
   }else{
    // Split long visual frames so a 30 FPS cap keeps the same movement and fire timing.
    const steps=Math.max(1,Math.round(dt*60))
    for(let i=0;i<steps&&!mission.result;i++)move(dt/steps)
    if(renderer){
     if(currentRatio!==pixelRatio(graphics,devicePixelRatio,pace.scale,w,h))resizeWorld()
     land.update(sim.me.position,cam,environmentTime)
     land.reflect(renderer,cam,environmentTime)
     renderer.render(scene,cam)
    }
    hud(dt,now,lite?view(sim,w,h):screen)
    if(mission.result)menu()
   }
  }
  requestAnimationFrame(render)
 }
 requestAnimationFrame(render)
}
