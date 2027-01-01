import {profiles,readCrew,crewKey} from './crew.mjs'
import {loadout} from './fittings.mjs'

// The hangar owns assignments. Only the currently simulated outpost needs a rig.
export function readPosts(pilot,storage=localStorage){
 if(!pilot)return []
 return readCrew(pilot,storage).filter(a=>a.post).map(a=>{
  const {name,color,trim}=profiles[a.id]
  const kit=Array.from({length:13},(_,i)=>[2,3,4,8,9,12,13].includes(i+1)?trim:color)
  return {...a,name,kit,gear:loadout(pilot,a.id,storage).value,hp:a.condition*10}
 })
}
export function savePostHealth(pilot,post,storage=localStorage){
 const roster=readCrew(pilot,storage)
 const a=roster.find(row=>row.id===post.id&&row.post===post.post)
 if(!a)return false
 a.condition=Math.max(1,Math.ceil(post.hp/10))
 // Disabled companions go home for service. No equipment or recruits are lost.
 if(!post.hp)a.post=null
 storage.setItem(crewKey(pilot),JSON.stringify(roster))
 post.condition=a.condition
 if(!post.hp)post.post=null
 return true
}
