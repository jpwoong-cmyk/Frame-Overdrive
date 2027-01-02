import assert from 'node:assert/strict'
import {test} from 'node:test'
import {full,impactPart,restorePart,mobility,working} from './integrity.mjs'
import {initialSave,validSave} from './cloud-data.mjs'
import {marketKey,verifyEconomy} from './economy.mjs'
import {saves} from './save-keys.mjs'
import {createCrew} from './crew.mjs'
import {activate,rollChassis,recover,traits} from './recovery.mjs'
import {orderSquad} from './squad.mjs'
import {readPosts,savePostHealth} from './posts.mjs'
import {tint} from './command-hud.mjs'
const id='Legacy'
function fixture(){
 const data=initialSave(id)
 return {data,getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v}
}
test('part damage, combat disablement, repair and pilot diagram',()=>{
 const gun={key:'armR'},bot={max:1000,parts:full(),arms:[gun]}
 for(const i of [8,9])impactPart(bot,i,1000)
 assert(!working(bot,gun));assert.equal(mobility(bot.parts),.5)
 assert(bot.hp>0);assert.equal(bot.parts[4],100)
 restorePart(bot,100);assert(working(bot,gun))
 impactPart(bot,10,1000);assert(bot.hp>0)
 impactPart(bot,8,1000);assert.equal(bot.status,'Disabled');assert.equal(bot.hp,0)
 impactPart(bot,4,1000);assert.equal(bot.status,'Destroyed');assert.equal(restorePart(bot,1000),0)
 assert.equal(new Set([100,75,50,25,1,0].map(tint)).size,6)
})
test('both factions, 5% boundary, exactly one 25 OD activation and legacy cloud compatibility',()=>{
 const s=fixture(),d=s.data
 assert(validSave(id,d))
 d[saves.wallet(id)]='150'
 const starter=d[saves.crew(id)]
 for(let n=0;n<6;n++){
  const wreck={hp:0,side:n%2?'Z':'X',parts:full()}
  wreck.parts[n]=0
  assert.equal(rollChassis(wreck,()=>.05),null)
  const hull=rollChassis(wreck,()=>.049999)
  recover(id,s,hull)
  const before={...d}
  assert.throws(()=>activate(id,s,hull.serial,''))
  const a=activate(id,s,hull.serial,'Rook '+n,()=>.5)
  assert.equal(a.origin,wreck.side)
  assert.equal(a.reserve,true)
  assert(traits.every(k=>a.stats[k]===100))
  assert(validSave(id,d));assert(verifyEconomy(id,before,d,{repair:hull.serial}))
  assert(!verifyEconomy(id,before,d,null))
  assert(!verifyEconomy(id,before,{...d,[saves.wallet(id)]:before[saves.wallet(id)]},null))
  assert.throws(()=>activate(id,s,hull.serial,'Again'))
 }
 assert.equal(d[saves.wallet(id)],'0')
 const c=createCrew(id,s)
 assert.equal(c.actors.length,7)
 assert.equal(c.actors[0].id,JSON.parse(starter)[0].id)
 assert(c.rename(c.actors[0],'Tiger'))
 for(let i=1;i<=3;i++)assert(c.store(c.actors[i],false))
 assert(!c.store(c.actors[4],false))
 assert.equal(readPosts(id,s,true).length,4)
 assert.equal(createCrew(id,s).actors[0].name,'Tiger')
 assert.deepEqual(JSON.parse(d[marketKey(id)]).chassis,[])
 assert(validSave(id,d))
})
test('only deployed torso losses are permanent, including across HQ reloads',()=>{
 for(const posted of [false,true])for(const destroyed of [false,true]){
  const s=fixture(),c=createCrew(id,s)
  if(posted)assert(c.assign(c.actors[0],'West relay'))
  const [g]=readPosts(id,s,true)
  g.hp=0;g.parts=full();g.parts[destroyed?4:8]=0
  savePostHealth(id,g,s)
  const next=createCrew(id,s)
  if(posted&&destroyed){
   assert.equal(next.actors.length,0);assert(!next.recruit(next.starterId))
  }else{
   assert.equal(next.actors[0].condition,1)
   assert(!next.assign(next.actors[0],'West relay'))
   assert(next.request(g.id))
  }
  assert(validSave(id,s.data))
 }
})
test('command groups exclude posts, route technicians and respect single slots',()=>{
 const group=[1,2,3,4,0].map(slot=>({slot,hp:100,gear:{armR:slot===2?'technician01':'striker01'}}))
 assert.equal(orderSquad(group,1,'rush',null,[]).length,4)
 assert.deepEqual(group.map(g=>g.order),['rush','repair','rush','rush',undefined])
 orderSquad(group,3,'hold','West',[]);assert.equal(group[1].station,'West')
 orderSquad(group,5,'auto',null,[]);assert.equal(group[3].order,'auto')
 orderSquad(group,1,'follow',null,[]);assert(group.slice(0,4).every(g=>!g.station&&g.order==='follow'))
})
