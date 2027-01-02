import {label} from './recovery.mjs'
import {gameStorage} from './cloud.mjs'
import {saves} from './save-keys.mjs'
import {recordFor} from './record.mjs'
import {hunting} from './hunt.mjs'
import {armed} from './field-loadout.mjs'
import {core} from './core.mjs'
import {page} from './pages.mjs'
import {balance} from './wallet.mjs'
import * as T from 'three'
import {dock,approach,duration} from './path.mjs'
import {buildHangar} from './hangar.mjs'
import {playerKit} from './armour.mjs'
import {loadout,sockets} from './fittings.mjs'
import {bayPanel} from './bay-panel.mjs'
import {floor,platform,liftAt,zones as stations} from './layout.mjs'
import {spot} from './navigation.mjs'
import {createCrew,profiles} from './crew.mjs'
import {residents} from './residents.mjs'
import {watchLandscape} from './orientation.mjs'
import {crewDesk,status} from './desk.mjs'
import {stride,cycleLength,dissolve} from './transfer.mjs'
const {lerp,clamp,smoothstep:step}=T.MathUtils,V=T.Vector3
const $=id=>document.getElementById(id)
const ground=new T.Plane(new V(0,1,0),0)
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const token=saves.active
export function inSession(account){
 return !!account&&['#hangar','#armoury'].includes(location.hash)&&sessionStorage.getItem(token)===account.id
}
export function enterBase({scene,room,body,bones,eyes,camera,grain,tex,shadow,contact,pose,renderer,kit,account,reduced,start,home,wall,baseShade,returning}){
 const openArmoury=returning&&location.hash==='#armoury'
 const hud=document.createElement('div')
 hud.id='base'
 hud.innerHTML=`<button id="skip">Skip walk &nbsp; ›</button><div id="roam" hidden>
 <div class="ribbon"><div><b>HQ 05 &nbsp; / &nbsp; COMMONS</b><strong></strong></div><div class="actions"><button id="roster">Crew</button><button id="plan">Floor plan</button><button id="backHQ">HQ</button></div></div>
 <button id="wallDeploy" aria-label="Deploy companions">Deploy</button><div id="pins" hidden></div><aside id="nearby"></aside><div id="noticeBase" role="status"></div>
 <div class="foot"><span id="guide"></span><button id="engage" hidden></button></div>
 <div id="stick" aria-hidden="true"><div></div></div></div>`
 document.body.append(hud)
 hud.querySelector('strong').textContent=account.id
 hud.querySelector('.ribbon b').textContent='HQ 05  /  '+balance(account.id)+' OD'
 const panel=$('panel'),canvas=$('scene')
 const erase=returning||reduced.matches?()=>{panel.hidden=true}:dissolve(panel)
 document.body.classList.add('in-base','erasing')
 panel.inert=true
 const gear=loadout(account.id)
 const hall=buildHangar({scene,grain,tex,shadow,pilot:account.id,record:recordFor(account.id,gameStorage())})
 const {root,gate,nearWall}=hall
 const brain=core();brain.resume()
 const crew=createCrew(account.id,gameStorage(),Math.random,brain)
 const renderCrew=residents(root,body,shadow,home.studio,account.id)
 function crewCount(){
  hall.starterScreen(crew.starterLost?'LOST':crew.actors.length?label(crew.actors[0]):'READY')
  hud.querySelector('.ribbon b').textContent='HQ 05  /  '+balance(account.id)+' OD'
  $('roster').textContent='Crew  '+crew.actors.length
 }
 crewCount()
 wall.visible=false
 const led=new T.Mesh(new T.RingGeometry(.23,.285,48),new T.MeshBasicMaterial({color:0xffad61,side:T.DoubleSide}))
 led.rotation.x=-Math.PI/2;scene.add(led)
 const shade=new T.Mesh(new T.PlaneGeometry(3.68,2.18),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,opacity:.81}))
 shade.rotation.x=-Math.PI/2;scene.add(shade)
 for(const o of contact)scene.add(o)
 const here=spot(0,dock.z),keys=new Set(),stick=new T.Vector2(),ray=new T.Raycaster()
 const events=new AbortController()
 const on=(el,type,cb)=>el.addEventListener(type,cb,{signal:events.signal})
 let t=0,last=0,clock=start,walking=true,stopped=false,raf=0,move=0,phase=0,yaw=-.16
 let target=null,selected=null,near=null,pointer=null,route=[],planning=false,overview=0,watch=null,range=0,announced=false
 let toastTime=0,trainee=null
 const mounts=sockets(body,bones,kit),blank={}
 const station=stations.find(s=>s.id==='equipment')
 const bay=bayPanel(hud,crew,gear,account.id,back=>go(back?station:platform),off=>{
  cancel();keys.clear();release();dirty=true;canvas.focus({preventScroll:true})
  if(off)go(station)
 },playerKit(kit),()=>navigate('practice'),()=>go('recruit'),reduced,home.studio,hall.fittings)
 const desk=crewDesk(hud,crew,crewCount,go,a=>bay.medical(a),()=>bay.training(),()=>bay.deploy())
 let viewMix=0,focusAt=null,eyeAt=null,viewFov=50,screenShift=0,screenUp=0

 function tell(message){$('noticeBase').textContent=message;toastTime=3.5}
 function setPlan(active){
  planning=active;$('plan').textContent=active?'Close plan':'Floor plan'
  $('pins').hidden=!active;hud.classList.toggle('planning',active)
  dirty=true
 }
 $('plan').onclick=()=>setPlan(!planning)
 $('wallDeploy').onclick=()=>shortcut(stations.find(s=>s.id==='deployment'))
 $('roster').onclick=()=>desk.show('lounge')
 function go(dest){
  setPlan(false)
  if(typeof dest==='string')dest=stations.find(s=>s.id===dest)
  watch=dest.position?dest:null
  const point=watch?watch.position.clone().add(spot(0,2.35)):spot(dest.x,dest.z)
  route=floor.path(here,point);target=route.at(-1)||null;selected=dest;dirty=true
 }
 function shortcut(s){
  if(!['equipment','deployment','training','lounge'].includes(s.id)){go(s);return}
  cancel();setPlan(false);keys.clear();release()
  if(s.id==='equipment')bay.select()
  if(s.id==='deployment')bay.deploy()
  if(s.id==='training')bay.training()
  if(s.id==='lounge')bay.lounge()
 }
 function cancel(){route=[];watch=selected=target=null;dirty=true}
 const startCam=camera.position.clone(),startLook=new V(0,0,-1).applyQuaternion(camera.quaternion).multiplyScalar(Math.hypot(.62,1.13,camera.aspect<.8?8:7.83)).add(startCam)
 const position=s=>spot(s.x,s.z)
 const tags=stations.map(s=>{
  const btn=document.createElement('button');btn.className='tag'
  btn.dataset.zone=s.id;btn.style.borderColor=s.color;btn.textContent=s.label;btn.onclick=()=>shortcut(s)
  $('pins').append(btn);return btn
 })
 const media=matchMedia('(pointer:coarse),(max-width:650px)')
 const compact=()=>media.matches
 let lastHint='',dirty=true
 on(media,'change',()=>{dirty=true})
 function pins(){
  near=stations.find(s=>here.distanceTo(position(s))<(s.id==='lounge'?2.25:1.91))
  if(planning){
   const small=innerWidth<880||innerHeight<580
   const coords={world:[.176,.22],training:[.45,.22],lounge:[.725,.255],repair:[.174,.435],equipment:[.17,.71],recruit:[.635,.647],deployment:[.856,.79]}
   for(const [i,s] of stations.entries()){
    const el=tags[i],q=position(s);q.x+=dock.x;q.y=1.8;q.project(camera)
    let x=(1+q.x)*innerWidth/2,y=(1-q.y)*innerHeight/2
    if(small){
     const [u,v]=coords[s.id],h=Math.min(innerHeight,innerWidth*.97),w=Math.min(innerWidth,innerHeight*1.42)
     x=innerWidth*.5+(u-.5)*w
     y=innerHeight*.5+(v-.5)*h
    }
    el.style.left=clamp(x,el.offsetWidth/2+4,innerWidth-el.offsetWidth/2-4)+'px'
    el.style.top=clamp(y,innerHeight<460?84:108,innerHeight-54)+'px'
    el.style.visibility=overview>.91?'visible':'hidden'
   }
  }
  const hint=(near?.id||'walk')+compact()+planning
  if(lastHint===hint)return
  lastHint=hint
  $('engage').hidden=!near||planning;$('guide').hidden=!!near&&!planning
  if(planning)$('guide').textContent='Choose a station'
  else if(near)$('engage').textContent=(compact()?'':'E   /   ')+near.action+'   ›'
  else $('guide').textContent=compact()?'Drag to move · Tap the floor to walk':'WASD   Move      ·      Click to walk      ·      M   Floor plan'
 }
 function open(s){
  if(stopped||walking||!s||near!==s||planning||desk.dialog.open)return
  cancel()
  if(['recruit','repair'].includes(s.id)){desk.show(s.id);return}
  if(['equipment','training','deployment','lounge'].includes(s.id)){shortcut(s);return}
  navigate(s.id)
 }
 function navigate(id){
  if(id==='world'&&hunting(account.id)&&!armed(gear.value)){tell('Equip a weapon in the Armoury before leaving HQ.');return}
  sessionStorage.setItem(token,account.id)
  const q=page('combat.html')
  q.searchParams.set('via','hangar')
  if(id==='world')q.searchParams.set('mode','valley')
  if(id==='practice')q.searchParams.set('test','1')
  if(globalThis.FRAME_PLAYTEST)return globalThis.FRAME_PLAYTEST(id==='practice'?'practice':'world')
  location.assign(q)
 }
 function advance(dt){
  if(desk.dialog.open||planning)return
  if(bay.mode){
   keys.clear();stick.set(0,0)
   if(!target){
    const end=(bay.mode==='select'&&!bay.preview)||bay.actor||bay.mode==='train'?Math.PI:0
    yaw+=clamp(angle(yaw,end),-dt*6,dt*6)
   }
  }
  const d=spot(Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+stick.x,
       Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+stick.y)
  if(d.lengthSq()>.008)cancel()
  else if(target){
   if(watch&&watch.position.distanceTo(target)>3.14)go(watch)
   if(route.length)d.copy(route[0]).sub(here)
   if(d.length()<.044){route.shift();d.setScalar(0);if(!route.length)cancel()}
  }else d.setScalar(0)
  const distance=d.length()
  const before=here.clone()
  if(distance>.008){
   const dir=Math.atan2(d.x,d.z),delta=angle(yaw,dir)
   yaw+=clamp(delta,-7.9*dt,7.9*dt)
   if(Math.abs(delta)<1.04){
    const travel=Math.min(4.24*dt,target?distance:1)
    d.normalize().multiplyScalar(travel)
    if(target)here.add(d)
    else floor.slide(here,d.x,d.z)
   }
  }
  const covered=before.distanceTo(here)
  if(covered>0)dirty=true
  phase+=covered/cycleLength
  move=lerp(move,covered>0?1:0,1-Math.exp(-dt*16))
  if(move<.001)move=0
 }
 function place(dt){
  if(bay.call){bay.call.render();return}
  pose(clock,kit,false)
  const r=walking?approach(t):{position:here.clone().add(spot(dock.x,0)),yaw,phase,weight:move,look:0}
  stride(bones,eyes,r.phase,r.weight,clock,0,r.look)
  const height=.027+liftAt(here)
  const showPilot=bay.mode!=='lounge'
  body.visible=showPilot
  body.position.copy(r.position);body.position.y=height;body.rotation.y=r.yaw+(bay.preview&&!bay.actor?bay.spin:0)

  for(const [i,k] of ['Foot.R','Foot.L'].entries()){
   const p=new V(...home.skeleton.p[k]).applyMatrix4(bones[home.names.indexOf(k)]).applyEuler(body.rotation).add(body.position)
   contact[i].position.set(p.x,height+.009,p.z+.035)
  }
  shade.visible=showPilot
  for(const mark of contact)mark.visible=showPilot
  shade.position.copy(body.position);shade.position.y=height+.006
  const travel=step(t,.18,2.12),reveal=step(t,4.18,duration),ratio=innerWidth/innerHeight,portrait=ratio<.8
  nearWall.visible=t>4.72
  gate.position.y=4.84*step(t,1.12,2.94)*(1-step(t,5.35,7.28))
  gate.visible=gate.position.y<4.68
  baseShade.material.opacity=1-step(t,.43,1.8)
  room.visible=t<5.25
  led.visible=!!target
  if(target)led.position.set(target.x+dock.x,.07,target.z)
  mounts.update(bay.preview&&!bay.actor?gear.value:blank,0,bay.dissolve,bay.preview&&!bay.actor?gear.visuals:null)
  renderCrew(crew.actors,reduced.matches,bay.preview?bay.actor:null,bay.dissolve,!portrait&&bay.mode==='lounge')
  if(bay.preview&&bay.actor)bay.actor.unit.rotation.y+=bay.spin
  hall.update(clock,crew.actors,range)
  const focus=new V(r.position.x-1.02*(portrait?.34:1),1.58,r.position.z)
  const tracking=focus.clone().add(new V(-.63,1.52,portrait?6.84:8.25))
  const baseLook=new V(dock.x+clamp(here.x*(portrait?.94:.795)-(portrait?.43:1.44+2.35*step(here.x,-8,0)),-17.64,portrait?4.52:1.79),1.06,here.z-2.27)
  const baseCam=baseLook.clone().add(new V(0,portrait?10.83:10.75,portrait?9.75:13.56))
  const top=new V(dock.x-7.24,0,3.2)
  const away=Math.max(30.6,32.5/ratio)
  baseLook.lerp(top,overview);baseCam.lerp(top.clone().add(new V(0,away,away*.29)),overview)
  const mode=bay.preview?'fit':bay.mode,follow=bay.actor?.position||here
  const smooth=reduced.matches?1:1-Math.exp(-dt*4.8)
  viewMix=lerp(viewMix,mode?1:0,smooth)
  const bottom=innerWidth<=680&&innerHeight>innerWidth
  const pane=mode==='select'||mode==='fit'||mode==='deploy'
  const mid=bottom?.5*innerWidth:(mode==='select'||mode==='deploy'?clamp(innerWidth*.36,364,520):clamp(innerWidth*.31,315,430))/2
  screenShift=lerp(screenShift,pane&&!bottom?mid:0,smooth)
  screenUp=lerp(screenUp,pane&&bottom?innerHeight*(mode==='select'?.275:.22):mode&&!pane?innerHeight*.069:0,smooth)
  if(mode){
   const focusPoint=new V(),eye=new V()
   let fov=42
   if(mode==='deploy'){
    focusPoint.set(5.6,2.41,10.36);eye.set(-.67,4.14,13.65)
   }else if(mode==='select'){
    // Frame the full rack within the space left by the roster.
    focusPoint.set(-20.1,2.3,8.65);eye.set(-8.7,5.95,8.65)
    fov=Math.max(38,2*Math.atan(.57/(bottom?ratio:(innerWidth-mid*2)/innerHeight))*180/Math.PI)
   }else if(mode==='fit'){
    focusPoint.set(platform.x,2.21,platform.z);eye.set(platform.x+1.11,3.37,platform.z+7.41)
    // Allow the crown mounts and both forelegs to stay inside the preview.
    fov=45
   }else if(mode==='lounge'){
    focusPoint.set(-1.04,1.48,-6.87);eye.set(-1.04,3.05,-.06)
    fov=Math.max(40,2*Math.atan(.565/ratio)*180/Math.PI)
   }else if(mode==='train'){
    focusPoint.set(-9.47,1.78,-6.2);eye.set(-10.83,4.11,1.38)
    fov=Math.max(42,2*Math.atan(.59/ratio)*180/Math.PI)
   }else if(mode==='medical'&&bay.actor.kind==='repair'&&!bay.actor.goal){
    focusPoint.set(-17.8,1.87,-.55);eye.set(-13.72,6.57,5.24)
   }else{
    focusPoint.set(follow.x,1.53,follow.z);eye.set(follow.x+.83,7.24,follow.z+9.27)
   }
   if(bottom)fov=Math.max(fov,mode==='fit'?76:mode==='select'?63:68,2*Math.atan(.423/ratio)*180/Math.PI)
   else if(pane)fov=Math.max(fov,2*Math.atan(.36*innerHeight/(innerWidth-mid*2))*180/Math.PI)
   focusPoint.x+=dock.x;eye.x+=dock.x
   if(viewMix<.12||!focusAt){focusAt=focusPoint;eyeAt=eye;viewFov=fov}
   else{focusAt.lerp(focusPoint,smooth);eyeAt.lerp(eye,smooth);viewFov=lerp(viewFov,fov,smooth)}
  }
  if(focusAt&&viewMix>.0001){baseLook.lerp(focusAt,viewMix);baseCam.lerp(eyeAt,viewMix)}
  else if(!mode)focusAt=null
  camera.far=160
  camera.position.copy(startCam).lerp(tracking,travel).lerp(baseCam,reveal)
  camera.fov=lerp(portrait?63:Math.max(39,Math.min(63,46/ratio)),lerp(portrait?62:Math.max(46,Math.min(61,73/ratio)),53,overview),reveal)
  camera.fov=lerp(camera.fov,viewFov,viewMix)
  camera.setViewOffset(innerWidth,innerHeight,screenShift,screenUp+innerHeight*(portrait?.219:0)*(1-travel),innerWidth,innerHeight)
  camera.lookAt(startLook.clone().lerp(focus,travel).lerp(baseLook,reveal))
  camera.updateMatrixWorld()
  renderer.render(scene,camera)
  if(!walking&&(dirty||planning)){pins();dirty=false}
  if(!walking){
   const next=crew.actors.filter(a=>!a.post&&!a.reserve&&a.position.distanceTo(here)<3.5).sort((a,b)=>a.position.distanceTo(here)-b.position.distanceTo(here))[0]
   const msg=next&&!planning?label(next)+'   /   '+status(next):''
   if($('nearby').textContent!==msg)$('nearby').textContent=msg
  }
 }
 function finish(){
  t=duration;walking=false;dirty=true;erase(1);document.body.classList.remove('erasing')
  $('skip').hidden=true;$('roam').hidden=false
  clock=Math.max(7,clock)
  phase=approach(duration).phase
  canvas.tabIndex=0;canvas.setAttribute('aria-label','Hangar. Move with WASD or arrows. E opens the nearby station.')
  canvas.focus({preventScroll:true})
  sessionStorage.setItem(token,account.id)
  history.replaceState(null,'','#hangar')
 }
 function tick(now){
  if(stopped)return
  if(document.getElementById('framePreview')?.open||pausedForRotation()){last=0;raf=requestAnimationFrame(tick);return}
  const dt=last?clamp((now-last)/1000,0,.12):0
  if(last&&dt<.023){raf=requestAnimationFrame(tick);return}
  last=now
  if(!reduced.matches)clock+=dt
  const next=reduced.matches?+planning:lerp(overview,+planning,1-Math.exp(-8*dt))
  if(Math.abs(next-overview)>.00001)dirty=true
  overview=next
  if(!walking){
   if(toastTime>0&&(toastTime-=dt)<=0)$('noticeBase').textContent=''
   if(!announced&&!crew.actors.length&&!crew.starterLost){announced=true;tell('Recruit your first companion at the orange crew terminal.')}
   const active=crew.servicing()
   brain.tick(!document.hidden&&dt<.055&&!bay.mode&&!planning&&!desk.dialog.open)
   crew.advance(dt,{position:here})
   if(active&&active.condition===100)tell(label(active)+' is fully repaired.')
   const drilling=crew.actors.find(a=>a.drilling)
   if(drilling&&drilling!==trainee&&!bay.mode&&!planning&&!desk.dialog.open)
    tell(label(drilling)+' is training. Open Crew to watch.')
   trainee=drilling
   desk.update()
   range=lerp(range,1-step(here.distanceTo(position(stations[2])),1.35,3.69),1-Math.exp(-dt*4))
  }
  if(walking){
   t+=dt;erase(t/.96)
   if(t>=.96)document.body.classList.remove('erasing')
   if(t>=duration||reduced.matches)finish()
  }else advance(dt)
  if(!walking)bay.update(dt,!target&&Math.hypot(here.x-platform.x,here.z-platform.z)<.13&&Math.abs(angle(yaw,0))<.08,!target)
  place(dt)
  raf=requestAnimationFrame(tick)
 }
 function homeScreen(){
  if(stopped)return
  stopped=true;cancelAnimationFrame(raf);events.abort()
  history.replaceState(null,'','#hq')
  sessionStorage.removeItem(token)
  mounts.dispose()
  for(const a of crew.actors)a.rack?.dispose()
  hud.remove();document.body.classList.remove('in-base','erasing')
  body.visible=wall.visible=room.visible=true;baseShade.material.opacity=1
  for(const o of contact){o.visible=true;room.add(o)}
  for(const o of [root,led,shade]){
   scene.remove(o)
   o.traverse(n=>{
    n.geometry?.dispose()
    if(n.material?.map&&n.material.map!==shadow&&n.material.map!==grain)n.material.map.dispose()
    n.material?.dispose()
   })
  }
  canvas.removeAttribute('aria-label');canvas.removeAttribute('tabindex');panel.hidden=false;panel.inert=false
  home.restore()
 }
 $('skip').onclick=finish
 $('backHQ').onclick=homeScreen
 $('engage').onclick=()=>open(near)
 on(window,'keydown',e=>{
  if(walking){if(e.key==='Escape'||e.code==='Space'){e.preventDefault();finish()}return}
  if(desk.dialog.open)return
  if(bay.mode){if(e.key==='Escape')bay.exit();return}
  if(e.code==='KeyM'&&!e.repeat){setPlan(!planning);return}
  if(e.key==='Escape'){setPlan(false);cancel();return}
  if(e.code==='KeyE'&&!e.repeat)open(near)
  if(/^(Key[WASD]|Arrow(Up|Left|Down|Right))$/.test(e.code)){keys.add(e.code);e.preventDefault()}
 })
 on(window,'keyup',e=>keys.delete(e.code))
 const joystick=$('stick')
 function drag(e){
  if(pointer!==e.pointerId)return
  const rect=joystick.getBoundingClientRect()
  stick.set((e.clientX-rect.x)/rect.width-.5,(e.clientY-rect.y)/rect.height-.5).multiplyScalar(3.3).clampLength(0,1)
  joystick.firstChild.style.transform='translate('+stick.x*30+'px,'+stick.y*30+'px)'
 }
 on(joystick,'pointerdown',e=>{pointer=e.pointerId;joystick.setPointerCapture(pointer);drag(e)})
 on(joystick,'pointermove',drag)
 function release(){pointer=null;stick.set(0,0);joystick.firstChild.style.transform=''}
 on(joystick,'lostpointercapture',release)
 const pausedForRotation=watchLandscape(()=>{last=0;keys.clear();release()},events.signal)
 on(window,'blur',()=>{keys.clear();release()})
 on(document,'visibilitychange',()=>{last=0;keys.clear();release()})
 on(canvas,'pointerdown',e=>{
  if(walking||bay.mode||e.button!==0||desk.dialog.open)return
  ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
  if(!planning){
   const hit=hall.hitStation(ray.ray)
   if(hit){shortcut(stations.find(s=>s.id===hit));return}
  }
  const point=ray.ray.intersectPlane(ground,new V())
  if(point){
   point.x-=dock.x
   const close=stations.find(s=>position(s).distanceTo(point)<2.15)
   if(close&&['equipment','deployment','training','lounge'].includes(close.id))shortcut(close)
   else if(close&&near===close&&!planning)open(close)
   else go(close||point)
  }
 })
 if(returning||reduced.matches)finish()
 else $('skip').focus({preventScroll:true})
 if(openArmoury)bay.select()
 tick(performance.now())
 return ()=>{dirty=true;place(0)}
}
