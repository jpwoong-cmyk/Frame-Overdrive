import {patrolRoute,squad} from './encounters.mjs'
import {fieldShadow} from './field-shadows.mjs'
import {addFieldLOD} from './field-lod.mjs'
// The same simulation drives the full model view and the overhead fallback.
import * as T from 'three'
import {fighter,hitZones,registerHit} from './combat.mjs'
import {trigger,launch,livePose,drive,firstHit,profiles} from './range.mjs'
import {startDash,protectedByDash} from './dash.mjs'
import {EDGE,TILE,sites,safe,biome,obstructed,ground,moveOnLand} from './region.mjs'
import {effects} from './shots.mjs'
import {item} from './equipment.mjs'
import {patrolMember} from './roster.mjs'
import {active,setMounts,recoveryIds} from './field-loadout.mjs'
import {anticipateBoulder,repairAllies} from './utility.mjs'
import {boostTrail} from './boost-trail.mjs'
const V=T.Vector3,up=new V(0,1,0),clamp=T.MathUtils.clamp
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export {bootLoad} from './field-loadout.mjs'
export function sortie({scene,player,npc,notice,number,sound,onGear,saveBag,bag,seed=5709}){
 const roadside=patrolRoute(seed)
 npc.forEach(addFieldLOD)
 for(const rig of [player,...npc]){
  rig.cast=fieldShadow()
  rig.cast.obj.visible=false
  scene.add(rig.cast.obj)
 }
 let time=0,site=null,round=0,restartAt=0,near=[],cell='',mark=0,impact=0
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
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
 const gold=paint()
 function equip(obj,rig){
  obj.rig=rig;setMounts(obj,rig.gear)
  scene.add(rig.model)
 }
 let me
 function put(x,z){
  if(me)scene.remove(me.rig.model)
  me=Object.assign(fighter(x,z),{side:'X',isMe:true,max:1000,heading:Math.PI})
  me.position.y=ground(x,z);equip(me,player)
 }
 put(0,0)
 function spawnLoot(b){
  const w=b.arms[0].id,p=b.position.clone()
  const weapon=random()<.6||!loot.some(t=>t.kind==='weapon')
  const kind=weapon?'weapon':random()<.46?'ammo':random()<.55?'armour':'parts'
  const label=weapon?profiles[w].name:{ammo:'Ammo pack',parts:'Servo assembly',armour:'Armour plate'}[kind]
  const id=weapon?w:kind,condition=kind==='ammo'?100:Math.round(29+random()*57)
  const root=new T.Group()
  const piece=weapon?item(w):new T.Mesh(crate,shell)
  piece.rotation.y=.95;piece.scale.setScalar(weapon?1.6:1)
  root.add(piece)
  const halo=new T.Mesh(ring,gold),beam=new T.Mesh(column,gold)
  halo.position.y=.065;beam.position.y=1.2
  root.add(halo,beam);root.position.copy(p);scene.add(root)
  if(loot.length>=70)erase(0)
  loot.push({id,condition,label,kind,position:p,root,piece,until:time+100})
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
  if(!t||dist(t.position,me.position)>5.2){notice('Move within 5 m of the gold beacon');return}
  const {id,kind,label,condition}=t
  if(kind==='ammo')for(const m of me.arms){m.ammo=m.cap;m.reloading=0}
  bag.unshift({id,kind,label,condition})
  saveBag();sound('salvage');notice(label+' recovered  ·  '+condition+'%')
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
 const FX=['X','Z'].map(side=>effects(scene,(zone,s)=>{
  const b=zone.bot
  if(!b||!b.hp||(b.isMe&&safe(b.position.x,b.position.z)))return
  const value=registerHit(s.shooter,b,s)
  if(s.shooter===me||b===me){
   number(b.boxes[0],value,b===me)
   if(b===me)impact=time+.21;else mark=time+.15
  }
  if(!b.hp){
   if(b.isMe){sound('lost');return}
   b.end=time;b.status=zone===b.boxes[1]?'Destroyed':'Disabled'
   b.rig.model.visible=false;b.rig.cast.obj.visible=false
   spawnLoot(b);sound('burst')
   notice('Frame'+b.side+' '+b.status.toLowerCase()+'  ·  Salvage marked')
  }else if(b.side==='Z'&&s.shooter===me)b.engaged=time+7
 }))
 function flush(){
  troops.splice(0).forEach(b=>{scene.remove(b.rig.model);b.rig.cast.obj.visible=false})
  FX.forEach(f=>f.clear());visibleRounds.length=0
  for(const link of links.values())link.visible=false
  restartAt=0
 }
 function start(at){
  flush()
  site=at;if(!at)return
  round++
  const [nx,nz]=squad(random,npc.length>=6?3:2)
  const first=Math.floor(random()*12)
  npc.forEach((rig,i)=>{
   const side=(i<2||i===4)?'X':'Z',slot=i<4?i%2:2
   if(slot>=(side==='X'?nx:nz))return
   if(side==='X')rig.changeTroop?.(patrolMember(1+Math.floor((first+slot)/2),(first+slot)%2))
   const sideN=side==='X'?-1:1
   const along=(11.8+random()*2.3)*sideN,lateral=[-4,4,0][slot]+(random()-.5)*1.1
   const x=at.x+along*(at.dx??1)-lateral*(at.dz??0),z=at.z+along*(at.dz??0)+lateral*(at.dx??1)
   const b=Object.assign(fighter(x,z),{index:i,line:slot,side,heading:-sideN*Math.PI/2,hp:222,max:222,maxHP:222,
    status:'Patrol',pace:random()*6,engaged:0,nextEvade:time+2+i,shootAt:time+.52+random()*1.2})
   b.position.y=ground(x,z);equip(b,rig);rig.model.visible=true;troops.push(b)
  })
 }
 start(sites[0])
 function travel(i){
  const survey=typeof i==='object'
  const at=survey?i:sites[i]
  flush();site=null;put(at?at.x:0,at?at.z+(survey?0:27):34)
  if(survey){notice('Survey landing');cell='';return}
  if(at)start(at)
  else start(sites[0])
  notice(at?at.name+'  /  Patrol contact':'Hangar 01  /  Hull restored')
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
  const move=drive(b,dt,wish,run,jump,buffs.speed,EDGE,yaw,pressed)
  const lifted=b.jump!==null&&b.jump>.32&&b.jump<.64?1.8:0
  moveOnLand(b.position,old,near,lifted)
  b.flash*=Math.exp(-dt*14)
  model.rotation.y=b.heading
  const ready=b.arms.filter(m=>!m.reloading&&(m.ammo||m.queued))
  const live=livePose(b,ready.concat(b.modules),b.selectors[b.active],buffs,b.rig.pose,move,pressed,dt)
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
   launch(m,seq,at,s=>{
    s.shooter=b
    const t=obstructed(s.from,s.to,near)
    if(t<1){s.to.lerpVectors(s.from,s.to,t);s.duration*=t}
    if(b.side==='Z'&&me.hp&&!safe(me.position.x,me.position.z)&&firstHit(s.from,s.to,me.boxes,s.spec.size||.12)){
     anticipateBoulder(me,s.duration)
    }
    if(visibleRounds.length<170)visibleRounds.push(s)
    FX[b.side==='X'?0:1].spawn(s)
   })
  }
 }
 function patrol(b,dt){
  const away=b.side==='X'?-1:1
  const other=troops.filter(e=>e.hp&&e.side!==b.side)
  const p=b.position
  const toPlayer=dist(p,me.position)
  b.rig.distance?.(toPlayer)
  if(b.side==='Z'&&me.hp&&!safe(me.position.x,me.position.z)&&
     (toPlayer<12||(b.engaged>time&&toPlayer<82)))other.unshift(me)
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
    b.endBurst=time+.67
    b.shootAt=time+1.52+random()*1.1
   }
   burst=aim&&b.endBurst>time
   b.status=burst?'Attack':b.arms[0].reloading?'Reload':range<15?'Evade':'Advance'
   if(range<13&&time>b.nextEvade&&Math.abs(p.z-site.z)<6){
    startDash(b,new V(0,0,p.z>site.z?-1:1),EDGE);b.nextEvade=time+4+random()*6
   }
   b.preAim=aim&&(burst||b.shootAt-time<.35)
  }else b.status='Patrol'
  const along=away*(enemy?7.8+wave*2:9.2),lateral=[-4,4,0][b.line]+2*wave
  const x=site.x+along*(site.dx??1)-lateral*(site.dz??0),z=site.z+along*(site.dz??0)+lateral*(site.dx??1)
  const wish=new V(x-p.x,0,z-p.z).clampLength(0,burst?.13:.87)
  const yaw=enemy?Math.atan2(direction.x,direction.z):Math.atan2(wish.x,wish.z)
  const live=pose(b,wish,false,false,yaw,burst,dt)
  if(burst)shoot(b,live.events,b.lastTarget)
 }
 function advance(dt,inp){
  time+=dt
  const p=me.position,X=Math.floor(p.x/TILE),Z=Math.floor(p.z/TILE)
  if(cell!==X+'/'+Z){
   cell=X+'/'+Z;near=[]
   for(let i=X-1;i<=X+1;i++)for(let j=Z-1;j<=Z+1;j++)for(const o of biome(i,j)){
    const r=o.rock?.76*o.scale:.19*o.scale
    near.push({x:o.x,z:o.z,y:o.y,w:r,d:r,h:o.y+o.scale*(o.rock?1:7)})
   }
  }
  const candidate=sites.find(a=>dist(a,p)<119)||roadside(p.x,p.z)
  if(candidate!==site&&(candidate||site&&dist(site,p)>154))start(candidate||null)
  if(restartAt&&time>=restartAt)start(site)
  for(let i=loot.length-1;i>=0;i--){
   const t=loot[i]
   if(time>t.until){erase(i);continue}
   t.piece.position.y=.59+Math.sin(time*2.6)*.072;t.piece.rotation.y+=dt*.5
  }
  if(inp.dash)startDash(me,inp.dash,EDGE)
  if(inp.reload)active(me).forEach(reload)
  if(me.modules.length)repairAllies(me,troops.filter(b=>b.side===me.side),dt)
  me.elevation=-inp.slope
  const live=pose(me,inp.wish,inp.run,inp.jump,inp.yaw,inp.fire,dt)
  aura(me)
  for(const b of troops)if(b.hp)patrol(b,dt)
  if(me.modules.length||links.size)service()
  const sideList=side=>troops.filter(b=>b.side===side&&b.hp&&!protectedByDash(b)).flatMap(b=>b.boxes)
  const z=sideList('Z'),x=sideList('X')
  const aim=inp.aim(live.height,z)
  shoot(me,live.events,aim)
  if(!protectedByDash(me)&&!safe(p.x,p.z))x.push(...me.boxes)
  FX[0].tick(dt,z);FX[1].tick(dt,x)
  for(let i=visibleRounds.length-1;i>=0;i--)if(visibleRounds[i].ended)visibleRounds.splice(i,1)
  if(site&&!restartAt&&(!troops.some(b=>b.hp&&b.side==='X')||!troops.some(b=>b.hp&&b.side==='Z')))restartAt=time+24
  if(safe(p.x,p.z))me.hp=me.max
  if(!me.hp){travel(-1);notice('Frame recovered  /  Back at Hangar 01')}
 }
 return {get me(){return me},get site(){return site},get time(){return time},get round(){return round},
  get impact(){return impact>time},get marked(){return mark>time},get respawn(){return Math.max(0,Math.ceil(restartAt-time))},
  get nearest(){return closest(loot,me.position)},get near(){return near},
  get target(){return closest(troops.filter(b=>b.hp&&b.side==='Z'),me.position)},
  loot,troops,visibleRounds,advance,cycle,collect,fit,travel,active,reset(){
   if(sites.includes(site))travel(sites.indexOf(site))
   else if(site)start(site)
   else notice('No active patrol here')
   while(loot.length)erase(0)
  }}
}
