import {saves} from './save-keys.mjs'
import {catalogue} from './equipment.mjs'
import {heavyGun} from './arm-arsenal.mjs'
const prefix=saves.hunt
export const hunting=(id,s=localStorage)=>!!id&&s.getItem(prefix(id))==='1'
export const stash=(id,s=localStorage)=>hunting(id,s)?prefix(id)+'.salvage':saves.salvage
export function starter(id,s,random=Math.random,outfit=Array(13).fill(1)){
 const existing=[saves.pilot,saves.gear,saves.salvage,saves.crew(id),prefix(id),prefix(id)+'.salvage']
 if(existing.some(key=>s.getItem(key)!=null))return ()=>{}
 const n=Math.floor(random()*4)
 const data={
  [prefix(id)]:'1',[prefix(id)+'.salvage']:'[]',
  [saves.paint]:JSON.stringify({outfit,last:outfit}),
  [saves.gear]:JSON.stringify({armR:'striker01'}),
  [saves.crew(id)]:JSON.stringify([{id:n,condition:100,post:null}]),
  [saves.colours(id)+'.'+n]:JSON.stringify(Array(13).fill(1)),
  [saves.fittings(id)+'.'+n]:'{}'
 }
 const prior=new Map()
 try{
  for(const [key,value] of Object.entries(data)){
   prior.set(key,s.getItem(key));s.setItem(key,value)
  }
 }catch(e){restore();throw e}
 function restore(){for(const [k,v] of prior)v===null?s.removeItem(k):s.setItem(k,v)}
 return restore
}
const weapons=catalogue.filter(([zone])=>zone!=='shin').flatMap(([, ,...items])=>items)
const legs=catalogue.find(([zone])=>zone==='shin').slice(2)
export const armourParts=['Helmet cap','Left temple','Right temple','Jaw','Torso','Left shoulder','Right shoulder','Left forearm','Right forearm','Left knee','Right knee','Left foot','Right foot']
export function rollDrop(random){
 const roll=random()
 if(roll<.4)return null
 const armour=roll<.7,parts=armour?armourParts:roll<.9?weapons:legs
 const i=Math.floor(random()*parts.length)
 const [id,label]=armour?['plate-'+(i+1),parts[i]]:parts[i]
 return {id,label,kind:armour?'armour':'weapon',condition:Math.round(29+random()*57)}
}
export function stock(pilot,s=localStorage){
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
