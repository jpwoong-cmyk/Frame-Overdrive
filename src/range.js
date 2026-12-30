import * as T from 'three'
import {guns,mods,mounts,defaults,driveStats,contact,rounds} from './arsenal.js'
const $=id=>document.getElementById(id)
const storageKey='frame-overdrive.range.1'
const vec=(...xyz)=>new T.Vector3(...xyz)
const white=0xf3ffff,cyan=0x56e5ff,orange=0xff6630
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,18,12),tube=new T.CylinderGeometry(1,1,1,12)
const hoop=new T.TorusGeometry(1,.016,6,64)
const palette=new Map()
function part(parent,geometry,color,position,scale,lit=false){
 const key=color+':'+lit
 if(!palette.has(key))palette.set(key,lit?new T.MeshStandardMaterial({color,metalness:.45,roughness:.36}):new T.MeshBasicMaterial({color}))
 const m=new T.Mesh(geometry,palette.get(key))
 parent.add(m);m.position.set(...position);m.scale.set(...scale)
 return m
}
const block=(p,color,pos,size)=>part(p,cube,color,pos,size,true)
const ring=(p,color,pos,r)=>part(p,hoop,color,pos,[r,r,r])
function buildMount(type,index){
 const root=new T.Group()
 root.position.set(...mounts[index][2])
 const dark=0x283544,light=0x869bad
 if(index>=8){
  const tint={speed:cyan,stability:orange,jump:0x9aff94}[type]
  block(root,dark,[0,0,0],[.28,.48,.23])
  for(const y of [-.12,0,.12])part(root,cube,tint,[0,y,-.12],[.22,.045,.025])
  return root
 }
 const gun=guns[type],large=index===7,heavy=index===3||index===4
 const r=large?.25:heavy?.176:.122,len=large?.23:heavy?.76:index===0?.52:.41
 const housing=block(root,dark,[0,0,0],[r*2.1,r*1.9,len*.98])
 housing.position.z=large?0:-.02
 block(root,light,[0,r*.94,0],[r*1.72,.04,len*.78])
 for(const s of [-1,1])part(root,cube,gun.color,[s*r*1.065,0,.01],[.015,.052,len*.6])
 const barrel=(z,radius,length,color,x=0,y=0)=>{
  const m=part(root,tube,color,[x,y,z],[radius,length,radius],color!==gun.color)
  m.rotation.x=Math.PI/2
 }
 const n={mg:3,shotgun:2,rocket:4,rail:2}[type]||1
 for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n+(n===4?Math.PI/4:0),rad=n===1?r*.86:r*.43
  const x=n===1?0:r*.59*Math.cos(a),y=n===1?0:r*.59*Math.sin(a)
  barrel(len*.65,rad,len*.66,light,x,y)
  barrel(len*.95,rad*1.09,len*.15,dark,x,y)
  barrel(len*1.03,rad*.73,.018,gun.color,x,y)
 }
 if(index===0)block(root,dark,[0,-.16,0],[.19,.22,.25])
 if(heavy)block(root,dark,[0,-.18,0],[.22,.26,.31])
 if(index===1||index===2)block(root,dark,[index===1?-.13:.13,0,0],[.21,.14,.12])
 const tip=new T.Object3D()
 tip.position.z=len*1.06;root.add(tip);root.userData.tip=tip
 return root
}

function stage(scene,center){
 scene.add(new T.HemisphereLight(0xe0faff,0x6681a2,2))
 const sun=new T.DirectionalLight(0xffedda,3)
 sun.position.set(-5,9,3);scene.add(sun)
 const grid=new T.GridHelper(44,44,0x477386,0x365567)
 grid.material.transparent=true;grid.material.opacity=.48
 scene.add(grid)
 for(const x of [-2,2]){
  part(scene,cube,0x477589,[x,.005,4],[.025,.01,14])
  for(let z=-2;z<=10;z+=.5)part(scene,cube,0x7391a0,[x,.01,z],[z%1?.09:.23,.01,.022])
 }
 for(const [z,r,c] of [[0,2,cyan],[center.z,1.36,orange]]){
  part(scene,tube,0x192c3c,[0,-.051,z],[r,.13,r],true)
  for(const f of [.84,1])ring(scene,f===1?c:0x516577,[0,.024,z],f*r).rotation.x=Math.PI/2
 }
 const target=new T.Group()
 target.position.copy(center);scene.add(target)
 part(target,ball,0x344554,[0,0,0],[.84,.84,.84],true)
 const core=part(target,ball,orange,[0,0,.01],[.62,.62,.87])
 for(const sign of [-1,1]){
  const rim=ring(target,0xff9467,[0,0,0],.85)
  rim.rotation.y=sign*.94
  for(const axis of [0,1]){
   const p=[0,0,.01],d=[.065,.065,.14]
   p[axis]=sign*1.08;d[axis]=.26
   part(target,cube,orange,p,d)
  }
 }
 for(const r of [.22,.49,.95])ring(target,white,[0,0,r>.8?0:.83],r)
 return {target,core}
}

export function createRange({renderer,canvas,pieces,size}){
 const main=document.querySelector('main'),scene=new T.Scene(),bot=new T.Group()
 const cam=new T.OrthographicCamera(-6,6,4,-4,.1,80)
 const center=vec(0,2,8),{target,core}=stage(scene,center)
 const normalCore=core.material,hitCore=new T.MeshBasicMaterial({color:white})
 const armor=pieces.map(piece=>piece.clone())
 scene.add(bot);bot.add(...armor)
 const thrusters=[-1,1].map(s=>part(bot,ball,cyan,[s*.55,.1,-.14],[.11,.18,.11]))
 const slots=[],hardware=[],effects=[],shots=[],cooldown=Array(8).fill(0)
 let loadout=defaults.slice(),selected=0,stats,active=false,wasWide
 let dirty=true
 let hits=0,damage=0,flash=0,time=0,travel=0,recoil=0,height=0,vy=0,last,raf
 try{
  const stored=JSON.parse(localStorage.getItem(storageKey))
  if(Array.isArray(stored)&&stored.length===mounts.length&&stored.every((v,i)=>v===''||mounts[i][1].includes(v)))loadout=stored
 }catch{}
 const held=new Set()
 const current=()=>selected===-1?cooldown.map((_,i)=>i).filter(i=>loadout[i]):loadout[selected]?[selected]:[]
 function select(index){
  selected=index
  slots.slice(0,8).forEach(({btn},i)=>btn.setAttribute('aria-pressed',i===index))
  $('volley').setAttribute('aria-pressed',index===-1)
  const ids=current()
  $('fire').disabled=!ids.length
  $('volley').disabled=!loadout.slice(0,8).some(Boolean)
  $('selected').textContent=index===-1?'Full volley · '+ids.length+' equipped':mounts[index][0]+'  /  '+(guns[loadout[index]]?.name||'Empty')+(loadout[index]==='burst'?' · Boost into range':'')
 }
 function equip(){
  dirty=true
  for(const item of hardware)if(item)bot.remove(item)
  loadout.forEach((type,i)=>{
   slots[i].field.value=type
   hardware[i]=type?buildMount(type,i):null
   if(type)bot.add(hardware[i])
  })
  stats=driveStats(loadout)
  $('stats').textContent='Speed '+stats.speed.toFixed(1)+' m/s  ·  Recoil −'+Math.round(100*(1-stats.kick))+'%  ·  Jump '+stats.height.toFixed(2)+' m'
  try{localStorage.setItem(storageKey,JSON.stringify(loadout))}catch{}
  select(selected)
 }
 mounts.forEach(([name,options],i)=>{
  const row=document.createElement('div'),field=document.createElement('select')
  row.className='mount'
  const btn=document.createElement(i<8?'button':'label')
  btn.textContent=name;btn.dataset.key=i<8?i+1:name[0]
  field.id='mount'+i;field.setAttribute('aria-label',name+(i<8?' weapon':' foreleg'))
  if(i<8)btn.onclick=()=>select(i)
  else btn.htmlFor=field.id
  for(const id of options)field.add(new Option(guns[id]?.name||mods[id],id))
  field.add(new Option('Empty',''))
  field.onchange=()=>{loadout[i]=field.value;if(i<8){cooldown[i]=0;selected=i};equip();field.blur()}
  row.append(btn,field);slots.push({btn,field})
  $(i<8?'weapons':'legs').append(row)
 })
 $('factory').onclick=()=>{loadout=defaults.slice();selected=0;equip();reset()}
 $('volley').onclick=()=>{select(-1);fire()}
 equip()

 // Transient meshes share geometry and materials across shots.
 function effect(mesh,life,update){
  effects.push({mesh,life,age:0,update})
 }
 function glow(pos,color,radius,duration){
  const m=part(scene,ball,color,pos.toArray(),[radius,radius,radius])
  effect(m,duration,t=>m.scale.setScalar(radius*(1-t)))
 }
 function line(pos,dir,length,color,width){
  const m=part(scene,cube,color,pos.toArray(),[width,width,length])
  m.position.addScaledVector(dir,length*.5)
  m.quaternion.setFromUnitVectors(vec(0,0,1),dir)
  return m
 }
 function hit(gun,pos){
  hits++;damage+=gun.damage;flash=.105
  $('hits').textContent=hits;$('damage').textContent=damage
  glow(pos,gun.color,gun===guns.rocket?.62:.19,.19)
  for(let i=0;i<7;i++){
   const dir=vec().randomDirection()
   const m=line(pos,dir,.2,i%2?gun.color:white,.036)
   effect(m,.24,t=>{m.position.copy(pos).addScaledVector(dir,t*.94);m.position.y-=t*t*.34;m.scale.z=.25*(1-t)})
  }
 }
 function fire(){
  dirty=true
  for(const i of current()){
   if(cooldown[i]>time)continue
   const weapon=hardware[i],origin=weapon.userData.tip.getWorldPosition(vec())
   const type=loadout[i],gun=guns[type]
   cooldown[i]=time+gun.delay
   recoil=Math.min(.85,recoil+gun.kick*stats.kick)
   glow(origin,gun.color,.18,.09)
   for(const shot of rounds(type,origin,center)){
    if(type==='burst'){
     shot.mesh=new T.Group();scene.add(shot.mesh);shot.mesh.position.copy(origin)
     for(const angle of [0,Math.PI/2,-Math.PI/2+.35]){
      const wave=ring(shot.mesh,gun.color,[0,0,0],1)
      wave.rotation.set(Math.PI/2,angle,0)
     }
     shot.mesh.scale.setScalar(.1)
    }else if(gun.speed===Infinity){
     const d=contact(origin,shot.dir,center,.84)
     for(const width of [type==='laser'?.075:.18,.038]){
      const m=line(origin,shot.dir,Math.min(d,16),width===.038?white:gun.color,width)
      effect(m,type==='laser'?.105:.26,t=>m.scale.x=m.scale.y=width*(1-t*.9))
     }
     if(d<=16)hit(gun,origin.clone().addScaledVector(shot.dir,d))
     continue
    }else{
     const r=gun.radius||.044
     const m=shot.mesh=new T.Group();scene.add(m)
     m.position.copy(origin)
     m.quaternion.setFromUnitVectors(vec(0,0,1),shot.dir)
     const length=type==='rocket'?.28:gun.radius?r:.15
     part(m,ball,gun.color,[0,0,0],[r,r,length])
     part(m,ball,white,[0,0,length*.6],[r*.64,r*.64,length*.53])
     part(m,ball,gun.color,[0,0,-length*1.6],[r*.42,r*.42,length*1.31])
    }
    shots.push(shot)
   }
  }
 }
 function advance(dt){
  for(let i=shots.length-1;i>=0;i--){
   const shot=shots[i],{gun,pos,dir,mesh,type}=shot
   const step=dt*gun.speed
   shot.travel+=step
   let done=false
   if(type==='burst'){
    const d=pos.distanceTo(center)-.84
    mesh.scale.setScalar(Math.min(shot.travel,gun.range))
    if(!shot.hit&&d<=Math.min(shot.travel,gun.range)){
     shot.hit=true;hit(gun,pos.clone().addScaledVector(dir,d))
    }
    done=shot.travel>=gun.range
   }else{
    const d=contact(pos,dir,center,.84+(gun.radius||0))
    pos.addScaledVector(dir,Math.min(step,d));mesh.position.copy(pos)
    if(d<=step)hit(gun,pos.clone())
    done=d<=step||shot.travel>=16
   }
   if(done){scene.remove(mesh);shots.splice(i,1)}
  }
  for(let i=effects.length-1;i>=0;i--){
   const e=effects[i];e.age+=dt
   if(e.age>=e.life){scene.remove(e.mesh);effects.splice(i,1)}
   else e.update(e.age/e.life)
  }
 }
 function fit(){
  dirty=true
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const top=$('telemetry').offsetTop+$('telemetry').offsetHeight
  const bottom=h-$('rangeBottom').offsetTop
  const span=Math.max(13*h/w,7.6*h/Math.max(1,h-top-bottom))
  const half=span*w/h/2,offset=(bottom-top)*span/(2*h)
  Object.assign(cam,{left:-half,right:half,top:span/2-offset,bottom:-span/2-offset})
  cam.position.set(-16,7,13);cam.lookAt(0,2.1,3.65);cam.updateProjectionMatrix()
  target.quaternion.copy(cam.quaternion)
 }
 new ResizeObserver(()=>{if(active)fit()}).observe(canvas)
 canvas.addEventListener('webglcontextrestored',()=>{dirty=true})
 function step(dt){
  time+=dt
  const boosting=held.has('boost')
  travel=T.MathUtils.clamp(travel+dt*stats.speed*(boosting?1:-1),0,5.2)
  recoil*=Math.exp(-dt*7)
  if(recoil<.001)recoil=0
  height+=vy*dt-10*dt*dt;vy-=20*dt
  if(height<=0){height=0;vy=0}
  bot.position.set(0,height+.03,travel-recoil)
  bot.rotation.x=(boosting&&travel<5.2?.05:0)-recoil*.14
  for(const m of thrusters){
   m.visible=boosting||height>0
   m.rotation.x=height>0?0:1.4
   m.scale.y=.42+Math.sin(time*49)*.08
  }
  for(let i=0;i<8;i++){
   const weapon=hardware[i]
   if(!weapon)continue
   weapon.position.z=mounts[i][2][2]-.07*Math.max(0,(cooldown[i]-time)/guns[loadout[i]].delay)
   weapon.lookAt(center)
  }
  flash=Math.max(0,flash-dt)
  if(held.has('fire'))fire()
  advance(dt)
  core.material=flash?hitCore:normalCore
  target.scale.setScalar(1+flash*.69)
 }
 function tick(now){
  if(!active)return
  let dt=Math.min((now-last)/1000,.15);last=now
  if(!dirty&&!held.size&&!vy&&!shots.length&&!effects.length){time+=dt;raf=requestAnimationFrame(tick);return}
  while(dt>0){const h=Math.min(dt,1/90);step(h);dt-=h}
  const moving=held.size||height||travel||recoil>.001||flash||shots.length||effects.length||cooldown.some(c=>c>=time)
  if(moving||dirty)renderer.render(scene,cam)
  dirty=!!moving
  raf=requestAnimationFrame(tick)
 }
 function press(id){
  if(!active||held.has(id))return
  dirty=true;held.add(id);$(id).classList.add('down')
  if(id==='jump'&&!height&&!vy)vy=Math.sqrt(40*stats.height)
  if(id==='fire')fire()
 }
 function release(id){held.delete(id);$(id).classList.remove('down')}
 function stop(){held.forEach(release)}
 function reset(){
  dirty=true
  stop()
  for(const e of [...effects,...shots])scene.remove(e.mesh)
  effects.length=shots.length=0;cooldown.fill(0)
  hits=damage=height=vy=travel=recoil=time=flash=0
  $('hits').textContent=$('damage').textContent='0'
  step(0)
 }
 for(const id of ['fire','boost','jump']){
  const btn=$(id)
  btn.onpointerdown=e=>{
   if(e.button!==0)return
   btn.setPointerCapture(e.pointerId);press(id)
  }
  btn.onpointerup=btn.onlostpointercapture=btn.onpointercancel=()=>release(id)
  btn.oncontextmenu=e=>e.preventDefault()
  btn.onclick=e=>{if(e.detail===0){press(id);release(id)}}
 }
 const keys={Space:'fire',KeyJ:'jump',KeyW:'boost'}
 window.addEventListener('keydown',e=>{
  if(!active||e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT')return
  if(e.key==='Escape')$('backGarage').click()
  else if(/^[0-8]$/.test(e.key))select(Number(e.key)-1)
  else if(keys[e.code]){e.preventDefault();if(!e.repeat)press(keys[e.code])}
 })
 window.addEventListener('keyup',e=>{if(keys[e.code])release(keys[e.code])})
 window.addEventListener('blur',stop)
 document.addEventListener('visibilitychange',stop)
 $('resetRange').onclick=reset
 $('enterRange').onclick=()=>{
  wasWide=main.classList.contains('wide')
  main.classList.remove('wide');main.classList.add('range')
  armor.forEach((a,i)=>{a.geometry=pieces[i].geometry;a.visible=pieces[i].visible;a.material.uniforms.accent.value=0})
  active=true;size();fit();reset()
  canvas.setAttribute('aria-label','STEEL-02 firing range. W to boost, J to jump, Space to fire, Escape for garage.')
  last=performance.now();raf=requestAnimationFrame(tick)
 }
 const label=canvas.getAttribute('aria-label')
 $('backGarage').onclick=()=>{
  active=false;cancelAnimationFrame(raf);stop()
  main.classList.remove('range');main.classList.toggle('wide',wasWide)
  canvas.setAttribute('aria-label',label);size();$('enterRange').focus()
 }
 return {get active(){return active}}
}
