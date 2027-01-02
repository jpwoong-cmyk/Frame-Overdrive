import {moods} from './personality.mjs'
import {saves} from './save-keys.mjs'
const prefix=saves.hunt
export function starter(id,s,random=Math.random,outfit=Array(13).fill(1)){
 const existing=[saves.pilot,saves.gear,saves.salvage,saves.crew(id),prefix(id),prefix(id)+'.salvage']
 if(existing.some(key=>s.getItem(key)!=null))return ()=>{}
 const n=Math.floor(random()*4)
 const data={
  [prefix(id)]:'1',[prefix(id)+'.salvage']:'[]',
  [saves.paint]:JSON.stringify({outfit,last:outfit}),
  [saves.gear]:JSON.stringify({armR:'striker01'}),
  [saves.crew(id)]:JSON.stringify([{id:n,mood:Math.floor(random()*moods.length),condition:100,post:null}]),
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
