import {impactPart} from './integrity.mjs'
import {absorbBoulder} from './utility.mjs'
import {protectedByDash,recovery} from './dash.mjs'
import {onImpact} from './optics.mjs'
import {Vector3 as V} from 'three'
import {pursuit} from './pursuit.mjs'
import {livePose,launch,magazines} from './range.mjs'

export const maxHP=1000
// HP per contact. A pellet, a laser tick, and each rocket are separate contacts.
import {headGrade01} from './head-arsenal.mjs'
import {sideGrade01} from './side-arsenal.mjs'
import {armGrade01} from './arm-arsenal.mjs'
import {shoulderGrade01} from './shoulder-arsenal.mjs'
export const damage={...Object.fromEntries(Object.entries({...headGrade01,...sideGrade01,...armGrade01,...shoulderGrade01}).map(([id,v])=>[id,v.damage])),rockets:42,rotary:7,laser:8,scatter:11,ion:36,auto:12,
 salvo:27,tube:158,rattle:9,pulse:52,twin:10,reactor:136,impact:150}

export function fighter(x,z){
 return {position:new V(x,0,z),velocity:new V(),time:0,gait:0,jump:null,brace:0,recoil:0,
  braceUntil:0,flashes:{},hp:maxHP,flash:0,boxes:[],ledger:new Map(),utilities:{},blockedTotal:0,damageTaken:0,repairedAllies:0}
}
export function registerHit(attacker,victim,shot,zone){
 if(!attacker.hp||!victim.hp||protectedByDash(victim))return 0
 let raw=Math.round(damage[shot.id]*(shot.spec?.power||1))
 if(victim.protection)raw=Math.max(1,raw-Math.min(Math.floor(raw*.35),victim.protection))
 const blocked=absorbBoulder(victim,raw);raw-=blocked
 // Practice has one HP pool, so apply the struck plate's resistance directly.
 if(!victim.parts&&raw&&victim.plateFactors?.[zone?.part])raw=Math.max(1,Math.round(raw/victim.plateFactors[zone.part]))
 victim.lastBlocked=blocked
 const amount=victim.parts?impactPart(victim,zone?.part??4,raw):Math.min(victim.hp,raw)
 if(!victim.parts)victim.hp-=amount
 victim.damageTaken+=amount
 victim.flash=.63
 onImpact(victim,shot.from||attacker.position)
 const row=attacker.ledger.get(shot.key)||{hits:0,total:0}
 row.hits++;row.total+=amount
 attacker.ledger.set(shot.key,row)
 return amount
}
// Collision volumes follow the animated skeleton, including lift during jumps.
export function hitZones(state,model){
 const {joints:p,boxes}=state
 let index=0
 function sphere(point,radius){
  const zone=boxes[index]??={position:new V(),radius}
  zone.radius=radius*model.scale.x
  zone.position.copy(point).applyMatrix4(model.matrixWorld)
  index++
 }
 sphere(p.Head.clone().add(new V(0,.44,0)),.72)
 sphere(p.Hips.clone().add(new V(0,.53,0)),.65)
 sphere(p.Hips,.46)
 for(const side of ['.L','.R']){
  sphere(p['UpperArm'+side],.39)
  sphere(p['Forearm'+side].clone().lerp(p['Hand'+side],.45),.33)
  sphere(p['Shin'+side],.36)
  sphere(p['Foot'+side],.35)
 }
 if(state.parts||state.plateFactors){
  const h=p.Head
  boxes[0].radius=.57*model.scale.x
  for(const s of [1,-1])sphere(h.clone().add(new V(s*.68,.43,0)),.27)
  sphere(h.clone().add(new V(0,.065,.45)),.31)
  const slots=[0,4,4,5,7,9,11,6,8,10,12,1,2,3]
  boxes.forEach((zone,i)=>zone.part=slots[i])
 }
 return boxes
}
export function createRival(rig,x=1.85){
 const bot=fighter(x,-5),arms=magazines(rig.gear.mounts())
 const {model,pose}=rig
 const travel=pursuit(bot)
 let aim=new V(),lastBurst=-1
 function step(player,dt,live,spawn){
  const d=player.position.clone().sub(bot.position)
  const toward=d.normalize()
  const lateral=new V(-toward.z,0,toward.x)
  if(live)bot.time+=dt
  const clock=Math.max(0,bot.time-1.45)
  const burst=Math.floor(clock/3.6),phase=clock%3.6
  const selected=arms[(burst+(phase>3.3?1:0))%arms.length]
  const move=travel(player,model,dt,live)
  bot.preAim=live&&((bot.time>1.1&&bot.time<1.45)||phase>3.3)
  bot.facing=model.rotation.y+(bot.swivel||0)
  const fire=live&&bot.time>=1.45&&phase<(selected.id==='salvo'?.1:.72)
  // Commit to a point at the start of a burst so the player can dodge it.
  if(fire&&lastBurst!==burst){
   lastBurst=burst
   aim.copy(player.boxes[1].position)
   aim.addScaledVector(lateral,.25*Math.sin(burst*3.6))
  }
  if(!live)for(const m of arms)m.queued=0
  const take=livePose(bot,arms,selected.key,{},pose,move,fire,dt)
  model.updateMatrixWorld(true)
  hitZones(bot,model)
  if(live)for(const [mount,seq] of take.events)launch(mount,seq,aim,spawn)
 }
 // React to an actual aimed volley after a short delay. Faster rounds can
 // land first, and repeated shots don't postpone the same dodge.
 function threatened(){
  if(bot.dodgeAt==null&&recovery(bot)===0)bot.dodgeAt=bot.time+.18
 }
 return {bot,step,threatened}
}
