import {traceFor,traceNames,plateSource} from './roster.mjs'
import {marketKey} from './economy.mjs'
import {stamp} from './rolls.mjs'
import {gameStorage} from './cloud.mjs'
import {saves} from './save-keys.mjs'
import {catalogue} from './equipment.mjs'
import {heavyGun} from './arm-arsenal.mjs'
const prefix=saves.hunt
export const hunting=(id,s=gameStorage())=>!!id&&s.getItem(prefix(id))==='1'
export const stash=(id,s=gameStorage())=>hunting(id,s)?prefix(id)+'.salvage':saves.salvage
export {starter} from './starter.mjs'
const weapons=catalogue.filter(([zone])=>zone!=='shin').flatMap(([, ,...items])=>items)
const legs=catalogue.find(([zone])=>zone==='shin').slice(2)
export const armourParts=['Helmet cap','Left temple','Right temple','Jaw','Torso','Left shoulder','Right shoulder','Left forearm','Right forearm','Left knee','Right knee','Left foot','Right foot']
export function rollDrop(random,boss=false,unit=null){
 const roll=random()
 if(!boss&&roll<.4)return null
 const armour=roll<.7&&(!boss||roll>=.4),parts=armour?armourParts:roll<.9?weapons:legs
 const i=Math.floor(random()*parts.length)
 const [id,label]=armour?['plate-'+(i+1),parts[i]]:parts[i]
 const drop=stamp({id,label,kind:armour?'armour':'weapon',condition:Math.round(29+random()*57)},boss,random)
 if(armour&&unit){
  const source=unit.side==='X'?'X'+unit.skin:unit.side==='Z'?'Z':null
  const donor=plateSource(source)
  if(donor){
   drop.source=source
   if(source==='Z')drop.trace=traceFor(unit.skin)
   drop.label=label+' · '+(donor.family?'FrameX · '+donor.family:'FrameZ · '+traceNames[drop.trace-1])
  }
 }
 return drop
}
// Older local pilots only have equipped items and a salvage list.
export function legacyStock(pilot,loads,s=gameStorage()){
 const items=JSON.parse(s.getItem(stash(pilot,s))||'[]')
 const previous=JSON.parse(s.getItem(marketKey(pilot))||'{}').legacy||[]
 const ids=['striker01',...previous,...loads.flatMap(Object.values),...items.filter(t=>t.kind==='weapon').map(t=>t.id)]
 return Object.fromEntries(ids.filter(Boolean).map(id=>[id,1]))
}
export function stock(pilot,s=gameStorage()){
 if(!hunting(pilot,s))return null
 const items=JSON.parse(s.getItem(stash(pilot,s))||'[]')
 const counts={striker01:1}
 for(const t of items)if(t.kind==='weapon')counts[t.id]=(counts[t.id]||0)+1
 return {counts,items}
}
export function fits(counts,loads){
 const used={}
 for(const load of loads)for(const [slot,id] of Object.entries(load)){
  if(id===heavyGun&&slot==='armL')continue
  used[id]=(used[id]||0)+1
  if(used[id]>(counts[id]||0))return false
 }
 return true
}
