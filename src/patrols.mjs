import {working,mobility,full} from './integrity.mjs'
import {rollChassis} from './recovery.mjs'
import {orderSquad,reserves} from './squad.mjs'
import {details} from './rolls.mjs'
import {crossing,limitStride} from './crossing.mjs'
import {districts,regionAt} from './world.mjs'
import {wildforms} from './wildforms.mjs'
import {rollDrop} from './hunt.mjs'
import {moodOf} from './personality.mjs'
import {guardChoices} from './strategy.mjs'
import {walkRoad} from './highways.mjs'
import {campaign} from './mission.mjs'
import {fieldShadow} from './field-shadows.mjs'
import {addFieldLOD} from './field-lod.mjs'
// The same simulation drives the full model view and the overhead fallback.
import * as T from 'three'
import {damage,fighter,hitZones,registerHit} from './combat.mjs'
import {trigger,launch,livePose,drive,firstHit,profiles} from './range.mjs'
import {startDash,protectedByDash} from './dash.mjs'
import {EDGE,TILE,sites,safe,biome,obstructed,ground,moveOnLand} from './region.mjs'
import {effects} from './shots.mjs'
import {item} from './equipment.mjs'
import {patrolMember,zTroops,traceFor} from './roster.mjs'
import {active,setMounts,recoveryIds} from './field-loadout.mjs'
import {anticipateBoulder,repairAllies} from './utility.mjs'
import {boostTrail} from './boost-trail.mjs'
const V=T.Vector3,up=new V(0,1,0),clamp=T.MathUtils.clamp
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export {bootLoad} from './field-loadout.mjs'
export function sortie({scene,player,npc,notice,number,sound,onGear,saveBag,bag,posts=[],recoverHull=()=>false,createGuard,saveGuard=()=>{},seed=5709,brain=null,strategic=false,operations=false,createBoss,prepareBoss}){
 npc.forEach(addFieldLOD)
 for(const rig of [player,...npc]){
  rig.cast=fieldShadow()
  rig.cast.obj.visible=false
  scene.add(rig.cast.obj)
 }
 let time=0,site=null,near=[],cell='',mark=0,impact=0
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const wildlife=strategic?wildforms(scene,seed,notice):null
 const mission=campaign(random,brain,strategic,operations)
 const away=reserves(posts,mission,random,saveGuard,notice)
 const eligible=b=>!b.guard&&b.hp&&(!mission.enemy||b.side===mission.enemy)
 const visibleRounds=[],loot=[],troops=[]
 const aura=boostTrail(scene,0x59efff)
 const links=new Map()
 function service(){
  for(const line of links.values())line.visible=false
  for(const m of me.modules){
   const target=me.utilities[m.key]?.target
   if(!target?.hp||!target.joints)continue
   let link=links.get(m.key)
   if(!link){
    const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(6),3))
    link=new T.Line(g,new T.LineBasicMaterial({color:0x59eab7,transparent:true,opacity:.9}))
    link.frustumCulled=false;scene.add(link);links.set(m.key,link)
   }
   const a=new V(0,0,.34).applyMatrix4(m.mesh.matrixWorld)
   const b=target.joints.Spine.clone().add(new V(0,.45,0)).applyMatrix4(target.rig.model.matrixWorld)
   const attr=link.geometry.attributes.position
   attr.setXYZ(0,a.x,a.y,a.z);attr.setXYZ(1,b.x,b.y,b.z);attr.needsUpdate=true;link.visible=true
  }
 }
 const paint=()=>new T.MeshBasicMaterial({color:0xffb343,transparent:true,opacity:.85,depthWrite:false})
 const ring=new T.RingGeometry(.82,1,32).rotateX(-Math.PI*.5),column=new T.CylinderGeometry(.026,.05,2.4,6)
 const crate=new T.BoxGeometry(.89,.52,.55),shell=new T.MeshStandardMaterial({color:0x687880})
 const gold=paint(),cyan=paint()
 cyan.color.set(0x52f4ff)
 const plateFinish=new T.MeshStandardMaterial({color:0xb4d6e3,metalness:.46,roughness:.35,emissive:0x12333d})
 // Borrow the defeated Frame’s mesh before its patrol rig gets reused. Centre it around its own pivot for the loot turntable.
 function loosePlate(id,rig){
  const index=Number(id.slice(6)),part=rig?.plates?.[index]??player.plates?.[index]
  if(!part)return new T.Mesh(crate,plateFinish)
  const piece=new T.Group(),mesh=new T.Mesh(part.geometry,plateFinish)
  const bounds=mesh.geometry.boundingBox
  mesh.position.copy(bounds.getCenter(new V())).negate()
  piece.add(mesh)
  const size=bounds.getSize(new V())
  piece.scale.setScalar(1.08/Math.max(size.x,size.y,size.z,.1))
  return piece
 }
 function equip(obj,rig){
  obj.plateFactors=rig.gear.plateFactors
  obj.rig=rig;obj.protection=rig.gear.protection||0;setMounts(obj,rig.gear)
  if(strategic){
   obj.parts=obj.guard?.parts||obj.unit?.parts||full().map(()=>obj.guard?.condition||100)
   if(obj.unit)obj.unit.parts=obj.parts
   if(obj.guard)obj.guard.parts=obj.parts
   obj.mobility*=(obj.guard?.stats?.agility||100)/100
   for(const m of obj.arms){
    const stats=obj.guard?.stats
    if(stats)m.spec={...m.spec,power:(m.spec.power||1)*stats.power/100*stats.compatibility/100,period:m.spec.period*100/stats.efficiency}
   }
  }
  scene.add(rig.model)
 }
 let me
 function put(x,z){
  if(me)scene.remove(me.rig.model)
  me=Object.assign(fighter(x,z),{side:null,isMe:true,max:1000,heading:Math.PI})
  me.position.y=ground(x,z);equip(me,player)
 }
 put(0,0)
 function chassis(u,position,direct=false){
  if(!strategic||u.rolled||u.hp)return
  u.rolled=true
  const hull=rollChassis(u,random,direct)
  if(!hull)return
  const label='Frame'+hull.origin+' chassis'
  if(!position||u.boss){
   if(recoverHull(hull))notice(label+' · Sent to Repairs')
   return
  }
  const root=new T.Group(),piece=new T.Mesh(crate,shell)
  piece.scale.set(1.6,1.65,1.5)
  const beacon=new T.Mesh(column,gold);beacon.position.y=1.2
  root.add(piece,beacon);root.position.copy(position);root.position.x+=1.25;scene.add(root)
  loot.push({hull,label,kind:'chassis',position:root.position,root,piece,until:time+100})
  notice(label+' · G to recover')
 }
 function spawnLoot(b){
  const drop=strategic?rollDrop(random,!!b.unit?.boss,b.unit):null
  if(drop&&b.unit?.boss){
   bag.unshift(drop)
   if(saveBag()!==false){notice('Boss recovered · '+drop.label+' · '+details(drop));return 'boss'}
   bag.shift();notice('Storage full · Boss drop could not be saved')
  }
  if(strategic&&!drop)return false
  const w=drop?.id??b.arms[0].id,p=b.position.clone()
  const weapon=drop?drop.kind==='weapon':random()<.6||!loot.some(t=>t.kind==='weapon')
  const kind=drop?drop.kind:weapon?'weapon':random()<.46?'ammo':random()<.55?'armour':'parts'
  const label=drop?drop.label:weapon?profiles[w].name:{ammo:'Ammo pack',parts:'Servo assembly',armour:'Armour plate'}[kind]
  const id=drop?drop.id:weapon?w:kind,condition=drop?drop.condition:kind==='ammo'?100:Math.round(29+random()*57)
  const root=new T.Group()
  const armour=kind==='armour',colour=armour?cyan:gold
  const piece=weapon?item(w):armour?loosePlate(id,b.rig):new T.Mesh(crate,shell)
  piece.rotation.y=.95
  if(weapon)piece.scale.setScalar(1.6)
  root.add(piece)
  const halo=new T.Mesh(ring,colour),beam=new T.Mesh(column,colour)
  halo.position.y=.065;beam.position.y=1.2
  root.add(halo,beam);root.position.copy(p);scene.add(root)
  if(loot.length>=70)erase(0)
  const pickup={drop,id,condition,label,kind,position:p,root,piece,until:time+100}
  loot.push(pickup)
  return pickup
 }
 function erase(i){
  const [v]=loot.splice(i,1);scene.remove(v.root)
  if(v.kind==='weapon')v.piece.material.dispose()
 }
 function closest(list,from){
  let best=Infinity,pick=null
  for(const v of list){
   const d=dist(v.position,from)
   if(d<best){pick=v;best=d}
  }
  return pick
 }
 function collect(){
  const t=closest(loot,me.position)
  if(!t||dist(t.position,me.position)>5.2){notice('Move within 5 m of a salvage beacon');return}
  recoverItem(t)
 }
 function recoverItem(t){
  const {id,kind,label,condition}=t
  if(t.hull){
   if(!recoverHull(t.hull)){notice('Save unavailable · Chassis left on ground');return}
   sound('salvage');notice(label+' · Sent to Repairs');erase(loot.indexOf(t));return
  }
  if(kind==='ammo')for(const m of me.arms){m.ammo=m.cap;m.reloading=0}
  bag.unshift(t.drop||{id,kind,label,condition})
  if(saveBag()===false){
   bag.shift()
   t.retryManually=true
   notice('Save unavailable · salvage left on ground')
   return
  }
  sound('salvage')
  notice(kind==='armour'?'Armoury · '+label+' · '+details(t.drop||t):label+' recovered  ·  '+condition+'%')
  erase(loot.indexOf(t))
 }
 function fit(id){
  if(!recoveryIds.includes(id)||!bag.some(t=>t.id===id&&t.kind==='weapon'))return
  const gear=onGear(id)
  player.gear=gear
  setMounts(me,gear)
  me.active=me.selectors.indexOf('armR')
  notice(profiles[id].name+'  /  Right forearm')
 }
 function syncGuard(b){
  if(!b.guard||b.guard.hp===b.hp&&!b.guard.dirty)return
  const g=b.guard
  g.hp=b.hp
  g.dirty=false;saveGuard(g)
 }
 const FX=['X','Z','pilot','drones'].map(source=>effects(scene,(zone,s)=>{
  const b=zone.bot
  if(!b||!b.hp||(b.isMe&&safe(b.position.x,b.position.z)))return
  if(s.intercepted||(b===me&&wildlife?.protectedAt(time)))return
  if(b.wild){
   if(s.shooter===me&&b.hp){
    const amount=Math.min(b.hp,Math.round((damage[s.id]||1)*(s.spec?.power||1)))
    wildlife.hit(b,amount,time);number(zone,amount,false);mark=time+.15;sound(b.hp?'gun':'salvage')
   }
   return
  }
  if(s.shooter===me&&!eligible(b))return
  const value=registerHit(s.shooter,b,s,zone)
  if(value&&b.guard)b.guard.dirty=true
  if(value&&s.shooter===me&&mission.hit(b.side,route?.to??regionNow??regionAt(me.position.x,me.position.z))){
   if(mission.boss)prepareBoss?.(mission.boss)
   me.side=mission.ally
   for(const g of troops)if(g.guard)g.side=me.side
   notice(operations?'Intercept  /  Open map → '+mission.escort.name:'Allied with Frame'+me.side+'  /  Eliminate Frame'+mission.enemy)
  }
  syncGuard(b)
  if(s.shooter===me||b===me){
   number(zone,value,b===me)
   if(b===me)impact=time+.21;else mark=time+.15
  }
  if(!b.hp){
   if(b.isMe){sound('lost');return}
   b.end=time;b.status=(b.parts?!b.parts[4]:zone===b.boxes[1])?'Destroyed':'Disabled'
   b.rig.model.visible=false;b.rig.cast.obj.visible=false
   if(b.guard){notice(b.guard.name+(!b.guard.slot&&b.status==='Destroyed'?' permanently destroyed':' disabled · Returned to HQ for repairs'));return}
   b.unit.hp=0
   const outcome=spawnLoot(b);sound('burst')
   if(s.shooter===me||s.shooter?.guard||source==='drones')mission.credit(b.unit)
   chassis(b.unit,b.position,source==='pilot'&&s.shooter===me)
   if(outcome==='boss')return
   const note=outcome.kind==='armour'?' · Armour · '+outcome.label:outcome?'  ·  Salvage marked':''
   notice('Frame'+b.side+' '+b.status.toLowerCase()+note)
  }else if(s.shooter===me)b.engaged=time+7
 }))
 function flush(){
  troops.splice(0).forEach(b=>{scene.remove(b.rig.model);b.rig.cast.obj.visible=false})
  FX.forEach(f=>f.clear());visibleRounds.length=0
  for(const link of links.values())link.visible=false

 }
 let commander
 function bringBoss(){
  const unit=mission.boss
  if(!unit?.hp||site!==unit.site||troops.some(t=>t.unit===unit))return
  const {x,z,side,hp}=unit
  if(!commander){
   commander=createBoss?createBoss(side,unit.skin):null
   if(!commander)return
   commander.model.scale.setScalar(1.55)
   commander.cast=fieldShadow();scene.add(commander.cast.obj)
  }
  const b=Object.assign(fighter(x,z),{unit,index:101,line:0,side,heading:0,hp,max:1450,maxHP:1450,
    status:'Commander',pace:0,engaged:0,nextEvade:time+3,shootAt:time+1.5})
  b.position.y=ground(x,z);equip(b,commander);commander.model.visible=true;troops.push(b)
 }
 function syncTeam(){
  const present=g=>g.hp&&(g.slot?(g.detached?!site&&dist(me.position,g.anchor)<155:!g.station||g.station===site):g.post===site?.name)
  for(const b of troops.slice())if(b.guard&&!present(b.guard)){
   scene.remove(b.rig.model);b.rig.cast.obj.visible=false;troops.splice(troops.indexOf(b),1)
  }
  let n=0
  for(const g of posts){
   if(!present(g)||troops.some(b=>b.guard===g))continue
   if(!g.rig){
    g.rig=createGuard(g);g.rig.cast=fieldShadow();scene.add(g.rig.cast.obj)
   }
   const line=g.slot?g.slot-1:n++,at=g.slot?me.position:site
   const x=g.anchor?.x??at.x+(line%2?1:-1)*(g.slot?2.7:4),z=g.anchor?.z??at.z+(g.slot?(line<2?2.3:5):7-Math.floor(line/2)*3)
   const b=Object.assign(fighter(x,z),{guard:g,index:6+g.id,line,side:mission.ally,heading:Math.PI/2,hp:g.hp,max:1000,
    status:'Guard',pace:line,engaged:0,nextEvade:Infinity,shootAt:time+.62,anchor:new V(x,0,z)})
   b.position.y=ground(x,z);equip(b,g.rig);g.rig.model.visible=true;troops.push(b)
  }
 }
 function order(selection,key){
  const group=orderSquad(posts,selection,key,site,troops)
  syncTeam()
  return group
 }
 function start(at){
  flush()
  site=at;syncTeam();if(!at)return
  const street=mission.blocks.find(b=>b.site===at)
  const used={X:0,Z:0}
  for(const unit of street.units){
   if(!unit.hp)continue
   const {side,x,z,hp,skin,id}=unit
   const slot=used[side]++,rig=npc[slot*2+(side==='X'?0:1)]
   rig.changeTroop?.(side==='X'?patrolMember(1+Math.floor(skin/2),skin%2):zTroops[traceFor(skin)-1])
   const b=Object.assign(fighter(x,z),{unit,index:id,line:slot,side,heading:unit.dir>0?0:Math.PI,hp,max:222,maxHP:222,
    status:'Patrol',pace:random()*6,engaged:0,nextEvade:time+2+slot,shootAt:time+.52+random()*1.2})
   b.position.y=ground(x,z);equip(b,rig);rig.model.visible=true;troops.push(b)
  }
 }
 let regionNow=null,route=null,arrival=null
 function travel(region){
  if(route||mission.result||!Number.isInteger(region)||!districts[region])return false
  if(mission.escort?.left&&region!==regionNow&&region!==mission.escort.to)return false
  if(operations&&regionNow!==null&&region!==regionNow){
   const task=mission.escort
   route=task?.left&&task.from===regionNow&&task.to===region?task:crossing(mission.roads,regionNow,region)
   if(!route)return false
  }else regionNow=region
  const drop=route||mission.landing(region,site,posts)
  if(!drop)return false
  const {site:at,x,z,yaw}=drop
  // A transfer is not a repair. Keep hull, utilities, weapon state and allegiance.
  me.position.set(x,ground(x,z),z)
  me.velocity.setScalar(0);me.jump=null;me.heading=Math.PI-yaw
  me.dash=null;cell=''
  start(at)
  notice(route?'Road to '+route.name+' · '+(route.site.objective?'Stop the runners':'Follow the cyan marker'):at.name+'  /  '+(mission.enemy?'Target Frame'+mission.enemy:'First hit chooses your enemy'))
  return drop
 }
 function reload(m){
  if(m.ammo>=m.cap||m.reloading>0||m.queued)return
  m.reloading=1.72;m.charging=false;m.spunUp=false;m.chargeUntil=0
 }
 function cycle(i){me.active=(me.active+i+me.selectors.length)%me.selectors.length}
 function pose(b,wish,run,jump,yaw,pressed,dt){
  const {model,gear}=b.rig
  const buffs=gear.effects(),old=b.position.clone()
  b.time+=dt
  for(const m of b.arms)if(m.reloading>0){
   // Keep thermal cooldown running while a weapon is out of the firing list.
   trigger([m],b.time,false,'',()=>{})
   m.reloading=Math.max(0,m.reloading-dt)
   if(!m.reloading){m.ammo=m.cap;if(b.isMe)sound('reload')}
  }
  if(b.parts){
   const speed=mobility(b.parts)
   wish=wish.clone().multiplyScalar(speed)
   if(speed<1){jump=false;b.dash=null}
   if(!speed)b.velocity.setScalar(0)
  }
  const move=drive(b,dt,wish,run,jump,buffs.speed,EDGE,yaw,pressed)
  const lifted=b.jump!==null&&b.jump>.32&&b.jump<.64?1.8:0
  if(route&&b===me)limitStride(b.position,old,dt)
  moveOnLand(b.position,old,near,lifted)
  b.flash*=Math.exp(-dt*14)
  model.rotation.y=b.heading
  const ready=b.arms.filter(m=>working(b,m)&&!m.reloading&&(m.ammo||m.queued))
  const live=livePose(b,ready.concat(b.modules.filter(m=>working(b,m))),b.selectors[b.active],buffs,b.rig.pose,move,pressed,dt)
  model.position.copy(b.position);model.updateMatrixWorld(true)
  b.rig.cast.obj.visible=true;b.rig.cast.update(b)
  for(const zone of hitZones(b,model))zone.bot=b
  return live
 }
 function shoot(b,events,at){
  for(const [m,seq] of events){
   if(!m.queued)m.ammo--
   if(!m.ammo&&!m.queued)reload(m)
   if(b.isMe||seq%3===0)sound(b.isMe?'gun':'npc',dist(b.position,me.position))
   const drift=(b.parts&&!b.parts[0]?1.1:0)+(b.parts&&!b.parts[3]?0.45:0)+Math.max(0,115-(b.guard?.stats?.precision||115))*.01
   const goal=drift?at.clone().add(new V(random()-.5,random()-.5,random()-.5).multiplyScalar(drift)):at
   launch(m,seq,goal,s=>{
    s.shooter=b
    const t=obstructed(s.from,s.to,near)
    if(t<1){s.to.lerpVectors(s.from,s.to,t);s.duration*=t}
    if(b.side===mission.enemy&&me.hp&&!safe(me.position.x,me.position.z)&&firstHit(s.from,s.to,me.boxes,s.spec.size||.12)){
     anticipateBoulder(me,s.duration)
    }
    if(b.side===mission.enemy)for(const ally of troops)if(ally.guard&&ally.hp&&firstHit(s.from,s.to,ally.boxes,s.spec.size||.12))anticipateBoulder(ally,s.duration)
    if(visibleRounds.length<170)visibleRounds.push(s)
    FX[b===me?2:b.side==='X'?0:1].spawn(s)
   })
  }
 }
 function defend(b,dt){
  const p=b.position
  const friends=[me,...troops.filter(t=>t.side===b.side)]
  const injured=friends.filter(f=>f!==b&&f.hp&&f.parts?.some(x=>x<100)).sort((a,b)=>a.parts[4]-b.parts[4]||a.hp/a.max-b.hp/b.max)
  if(b.modules.length)repairAllies(b,friends,dt)
  const target=closest(troops.filter(t=>mission.enemy&&t.side===mission.enemy&&t.hp),p)
  const goal=target?.position.clone().addScaledVector(up,1.81)
  const range=target?dist(p,goal):Infinity
  const reach=Math.max(0,...b.arms.map(m=>m.spec.range||30))
  const firing=!!target&&range<reach&&obstructed(p.clone().addScaledVector(up,1.72),goal,near)>.98
  const dest=b.anchor.clone()
  const cmd=b.guard.order
  if(cmd==='hold')dest.copy(b.anchor)
  else if(cmd==='rush'&&target){
   dest.copy(goal)
   if(firing&&range<reach*.6)dest.copy(p)
  }else if(cmd==='follow'||cmd==='repair'||cmd==='rush'){
   dest.copy(me.position);dest.x+=b.line%2?2.8:-2.8;dest.z+=b.line<2?2.7:5
   if(cmd==='repair'&&injured.length){
    dest.copy(injured[0].position)
    if(dist(dest,p)<3)dest.copy(p)
   }
  }else if(strategic){
   const {options,best}=guardChoices(b.guard.role??b.guard.id,b.hp,!!target,!!b.modules.length,!!injured.length)
   const mood=moodOf(b.guard)
   const preference=['support','retreat'].includes(best)||!options.includes(mood.order)?best:mood.order
   if(time>(b.nextOrder||0)){b.nextOrder=time+1200/(b.guard.stats?.intelligence||100);b.order=preference;brain?.ask('guard-'+b.guard.id,options,{personality:mood.name,condition:Math.round(b.hp/10),enemyNearby:!!target,damagedAlly:!!injured.length},choice=>{b.order=choice})}
   const order=options.includes(b.order)?b.order:best
   const limit=order==='hold'||order==='retreat'?10:mood.range
   if(order==='support'){const ally=closest(injured,p);if(ally)dest.add(ally.position.clone().sub(dest).setY(0).clampLength(0,limit))}
   else if(order==='reinforce'||order==='cover'){if(target)dest.add(goal.clone().sub(dest).setY(0).clampLength(0,limit))}
   else if(order==='scout')dest.z+=Math.sin(time*.1+b.line)*limit
   b.status=order
  }else if(target&&reach&&range>reach*.8)dest.add(goal.clone().sub(dest).setY(0).clampLength(0,10))
  const wish=dest.sub(p).setY(0).clampLength(0,.84)
  if(wish.length()<.4)wish.setScalar(0)
  if(firing&&time>=b.shootAt){b.endBurst=time+1.06;b.shootAt=time+1.8}
  const fire=firing&&time<b.endBurst
  b.preAim=firing
  const yaw=target?Math.atan2(goal.x-p.x,goal.z-p.z):Math.PI/2
  const live=pose(b,wish,!!b.guard.slot&&dist(me.position,p)>6,false,yaw,fire,dt)
  if(target&&live.events.length)shoot(b,live.events,goal)
 }
 function patrol(b,dt){
  const other=troops.filter(e=>e.hp&&e.side&&e.side!==b.side&&dist(e.position,b.position)<25)
  const p=b.position
  const toPlayer=dist(p,me.position)
  b.rig.distance?.(toPlayer)
  if(b.side===mission.enemy&&me.hp&&!safe(me.position.x,me.position.z)&&
     (toPlayer<(b.unit.boss?55:25)||(b.engaged>time&&toPlayer<82)))other.unshift(me)
  const enemy=other[0]===me?me:closest(other,p)
  const direction=new V(),goal=new V(),wave=Math.sin(time*.78+b.pace)
  let burst=false
  if(enemy){
   const range=dist(p,enemy.position)
   goal.copy(enemy.position);goal.y+=1.89
   direction.subVectors(goal,p).setY(0).normalize()
   const clear=obstructed(p.clone().addScaledVector(up,1.72),goal,near)>.98
   const aim=range<64&&clear
   if(aim&&time>=b.shootAt){
    b.lastTarget=goal.clone()
    b.lastTarget.y+=random()*.79-.41
    b.endBurst=time+(b.unit.boss?1.25:.67)
    b.shootAt=time+1.52+random()*1.1
   }
   burst=aim&&b.endBurst>time
   b.status=burst?'Attack':b.arms[0].reloading?'Reload':range<15?'Evade':'Advance'
   if(range<13&&time>b.nextEvade&&Math.abs(p.z-site.z)<6){
    startDash(b,new V(0,0,p.z>site.z?-1:1),EDGE);b.nextEvade=time+4+random()*6
   }
   b.preAim=aim&&(burst||b.shootAt-time<.35)
  }
  const u=b.unit
  let wish
  if((!enemy||u.escort)&&site.road){
   b.preAim=false;b.status='Patrol'
   const goal=walkRoad(u,site,dt)
   wish=new V(goal.x-p.x,0,goal.z-p.z).multiplyScalar(6).clampLength(0,1)
  }else if(!enemy){
   b.preAim=false
   if((p.z-site.z)*u.dir>=32){u.dir*=-1;u.wait=random()*4}
   u.wait=Math.max(0,u.wait-dt)
   b.status=u.wait?'Watch':'Patrol'
   const lane=(b.side==='X'?-1:1)*(.8+b.line*.92)
   wish=new V(clamp(site.x+lane-p.x,-.5,.5),0,u.wait?0:u.dir*u.speed/3.3)
  }else{
   const d=dist(p,enemy.position)
   wish=direction.clone().multiplyScalar(d>14?.8:d<6?-.6:0)
   wish.x+=wave*.32
   if(burst)wish.multiplyScalar(.18)
   if(!site.road&&Math.abs(p.x-site.x)>4)wish.x=-Math.sign(p.x-site.x)*.65
   if(!site.road&&Math.abs(p.z-site.z)>35)wish.z=-Math.sign(p.z-site.z)*.8
  }
  const yaw=enemy?Math.atan2(direction.x,direction.z):Math.atan2(wish.x,wish.z)
  if(b.slowUntil>time)wish.multiplyScalar(.35)
  const live=pose(b,wish,false,false,yaw,burst,dt)
  if(burst)shoot(b,live.events,b.lastTarget)
 }
 function advance(dt,inp){
  if(mission.result)return
  time+=dt
  const p=me.position,X=Math.floor(p.x/TILE),Z=Math.floor(p.z/TILE)
  if(cell!==X+'/'+Z){
   cell=X+'/'+Z;near=[]
   for(let i=X-1;i<=X+1;i++)for(let j=Z-1;j<=Z+1;j++)for(const o of biome(i,j)){
    const r=o.rock?.76*o.scale:.19*o.scale
    near.push({x:o.x,z:o.z,y:o.y,w:r,d:r,h:o.y+o.scale*(o.rock?1:7)})
   }
  }
  const candidate=route?.site||sites.find(a=>dist(a,p)<119)||mission.nearby(p,site?.road?154:119)
  if(candidate!==site&&(candidate||site&&(site.road||dist(site,p)>154)))start(candidate||null)
  if(!site&&posts.some(g=>g.hp&&g.detached))syncTeam()
  mission.background(dt,site)
  if(mission.wave(site,dt)){start(site);notice('Incoming · Frame'+mission.enemy+' reinforcements')}
  if(strategic){
   if(away(dt,site))syncTeam()
   for(const block of mission.blocks)for(const u of block.units)if(!u.hp&&!u.rolled)chassis(u,null)
  }
  for(let i=loot.length-1;i>=0;i--){
   const t=loot[i]
   if(time>t.until){erase(i);continue}
   t.piece.position.y=.59+Math.sin(time*2.6)*.072;t.piece.rotation.y+=dt*.5
  }
  if(inp.dash&&mobility(me.parts)===1)startDash(me,inp.dash,EDGE)
  if(inp.reload)active(me).forEach(reload)
  if(me.modules.length)repairAllies(me,troops.filter(b=>b.side===me.side),dt)
  me.elevation=-inp.slope
  const live=pose(me,inp.wish,inp.run,inp.jump,inp.yaw,inp.fire,dt)
  aura(me)
  for(const b of troops)if(b.hp){
   if(b.guard)defend(b,dt);else patrol(b,dt)
  }
  for(const b of troops)if(b.guard)syncGuard(b)
  if(me.modules.length||links.size)service()
  const sideList=side=>troops.filter(b=>b.side===side&&b.hp&&!protectedByDash(b)).flatMap(b=>b.boxes.filter(z=>!b.parts||b.parts[z.part]>0))
  const z=sideList('Z'),x=sideList('X')
  const targets=mission.enemy==='X'?x.slice():mission.enemy==='Z'?z.slice():[...x,...z]
  if(wildlife){
   wildlife.update(p,time)
   const enemies=mission.enemy?troops.filter(b=>eligible(b)&&!protectedByDash(b)):[]
   wildlife.act(me,enemies,time,near,(origin,goal,id,key)=>{
    const from=origin.clone(),to=goal.clone(),spec=profiles[id]
    const shot={id,key,spec,from,to,side:new V(1,0,0),point:from.clone(),shooter:me,elapsed:0,arc:0,curve:0,duration:spec.kind==='beam'?0:from.distanceTo(to)/spec.speed}
    FX[3].spawn(shot);visibleRounds.push(shot)
   },visibleRounds)
   FX[3].tick(dt,enemies.flatMap(b=>b.boxes.filter(z=>!b.parts||b.parts[z.part]>0)))
   for(const a of wildlife.active)if(a.root.visible)targets.push(a.boxes[0])
  }
  const aim=inp.aim(live.height,targets)
  shoot(me,live.events,aim)
  if(me.side&&!protectedByDash(me)&&!safe(p.x,p.z))(me.side==='X'?x:z).push(...me.boxes.filter(z=>!me.parts||me.parts[z.part]>0))
  FX[0].tick(dt,z);FX[1].tick(dt,x);FX[2].tick(dt,targets)
  for(let i=visibleRounds.length-1;i>=0;i--)if(visibleRounds[i].ended)visibleRounds.splice(i,1)
  for(const b of troops)if(b.unit){
   b.unit.hp=b.hp;b.unit.x=b.position.x;b.unit.z=b.position.z
  }
  // Collect before crossing a border or settling a last-hit victory.
  if(me.hp)for(let i=loot.length-1;i>=0;i--){
   const t=loot[i]
   if(t.kind==='armour'&&!t.retryManually&&dist(t.position,p)<=3)recoverItem(t)
  }
  const previous=mission.boss
  if(route&&dist(route.gate,p)<6&&(!route.site.objective||!route.left)){
   regionNow=route.to;route=null
   arrival=travel(regionNow)
  }
  mission.check(me.hp,posts.some(g=>!g.slot&&g.hp))
  if(mission.result)for(const t of loot)if(t.hull&&!t.sent)t.sent=recoverHull(t.hull)
  if(!previous&&mission.boss)notice('Boss detected · '+districts[mission.boss.site.region]+' · Open map')
  bringBoss()
 }
 return {mission,get route(){return route},takeArrival(){const a=arrival;arrival=null;return a},get me(){return me},get site(){return site},get time(){return time},
  get impact(){return impact>time},get marked(){return mark>time},
  get nearest(){return closest(loot,me.position)},get near(){return near},
  wildlife,
  get target(){
   const enemy=closest(troops.filter(eligible),me.position)
   const animal=closest(wildlife?.active.filter(a=>a.hp&&dist(a.position,me.position)<46)||[],me.position)
   if(enemy&&mission.enemy&&dist(enemy.position,me.position)<35)return enemy
   return animal&&(!enemy||dist(animal.position,me.position)<dist(enemy.position,me.position))?animal:enemy
  },
  loot,troops,visibleRounds,order,advance,cycle,collect,fit,travel,active}
}
