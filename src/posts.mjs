import {gameStorage} from './cloud.mjs'
import {readCrew,crewKey,profiles} from './crew.mjs'
import {companionKit} from './armour.mjs'
import {loadout} from './fittings.mjs'
import {label,inventory} from './recovery.mjs'
import {marketKey} from './economy.mjs'
import {condition} from './integrity.mjs'

export function readPosts(pilot,storage=gameStorage(),includeActive=false){
 if(!pilot)return []
 let slot=0
 return readCrew(pilot,storage).filter(a=>a.post||includeActive&&!a.reserve&&a.condition>1).map(a=>{
  const kit=companionKit(pilot,a.id,profiles[a.role],storage).slots
  return {...a,name:label(a),slot:a.post?0:++slot,order:a.post?'auto':'follow',kit,gear:loadout(pilot,a.id,storage).value,hp:a.condition*10}
 })
}
export function savePostHealth(pilot,post,storage=gameStorage()){
 const roster=readCrew(pilot,storage)
 const a=roster.find(row=>row.id===post.id&&row.post===post.post)
 if(!a)return false
 if(a.post&&!post.hp&&post.parts?.[4]===0){
  const market=inventory(pilot,storage)
  market.nextId=Math.max(market.nextId||4,a.id+1)
  if(a===roster[0]&&a.id<4)market.starterLost=true
  for(const k of Object.keys(market.slots))if(k.startsWith(a.id+'.'))delete market.slots[k]
  storage.setItem(marketKey(pilot),JSON.stringify(market))
  roster.splice(roster.indexOf(a),1)
 }else{
  a.condition=post.hp?post.parts?condition(post.parts):Math.ceil(post.hp/10):1
  if(post.parts)a.parts=post.parts
  if(!post.hp){a.post=null;a.reserve=roster.filter(x=>x!==a&&!x.post&&!x.reserve).length>=4}
  post.condition=a.condition
 }
 storage.setItem(crewKey(pilot),JSON.stringify(roster))
 if(!post.hp)post.post=null
 return true
}
