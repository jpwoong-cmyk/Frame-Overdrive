// Cross-mode checks to catch loadouts that work in the studio only.
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {catalogue,physicalMounts,readGear,rememberGear} from './equipment.mjs'
import {fighter,registerHit} from './combat.mjs'
import {isUtility,heavySpeed} from './arm-arsenal.mjs'
import {lightRig,npcGear} from './field-rig.mjs'
import {active,setMounts,fitRight,fieldLoad,readSalvage,capacities} from './field-loadout.mjs'
import {streetCapacity} from './mission.mjs'
import {sortie} from './patrols.mjs'
import {profiles,livePose,launch} from './range.mjs'
import {readPack} from './assets.mjs'
globalThis.matchMedia=()=>({matches:false})
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
const V=T.Vector3
assert.deepEqual(fieldLoad(readGear()),{armR:'striker01'})
assert.equal(store.size,0)
assert.deepEqual(readSalvage([{kind:'weapon',id:'pulse',label:'Plasma'}])[0].id,'nova01')
const sets=JSON.parse(readFileSync('set-meta.json'))
assert.equal(sets.length,15)
assert.equal(sets[1].name,'Steel')
assert.equal(sets[2].name,'FrameZ')
assert.equal(sets[3].name,'Sovereign')
const packs=JSON.parse(readFileSync('valley-packs.json'))
const assets=[['infantry.gz','infantry.gz'],...sets.slice(1).map(s=>[s.file,s.file]),...packs.map(p=>['../'+p,p])]
for(const [file,key] of assets){
 const bytes=readFileSync(file)
 const raw=gunzipSync(bytes)
 globalThis.window={FRAME_ASSETS:{[key]:bytes.toString('base64')}}
 assert.deepEqual(Buffer.from(await readPack(key)),raw)
 globalThis.window={}
 for(const response of [raw,bytes]){
  globalThis.fetch=async url=>new Response(response)
  globalThis.document={baseURI:'http://localhost/'}
  assert.deepEqual(Buffer.from(await readPack(key)),raw)
 }
}
console.log('All 14 armour packs, infantry and 3 world packs decoded from hosted, pre-inflated and offline data')
const tested=new Set()
for(const [zone,label,...items] of catalogue){
 for(const [id] of items){
  const key=zone==='arm'||zone==='shoulder'?zone+'R':zone
  const gear=id==='colossus01'?{armL:id,armR:id}:{[key]:id}
  rememberGear(gear)
  assert.deepEqual(readGear(),gear)
  const load=fieldLoad(readGear())
  const rig=lightRig(load),f=fighter(0,0)
  const buff=rig.gear.effects()
  setMounts(f,rig.gear)
  tested.add(id)
  if(zone==='shin'){
   assert.equal(buff[id],2)
   assert.equal(f.arms[0].id,'striker01')
   continue
  }
  if(isUtility(profiles[id])){
   assert.equal(f.arms[0].id,'rattler01')
   assert.deepEqual(readGear(),gear)
   assert.equal(f.modules.length,1)
   assert.equal(f.utilities[key].remaining,profiles[id].capacity)
   continue
  }
  assert.equal(f.selectors.length,2)
  f.active=1
  assert.equal(active(f).length,physicalMounts(gear).length)
  assert(f.arms.every(m=>m.cap===capacities[id]&&m.ammo>0))
  if(id==='colossus01')assert.equal(f.mobility,heavySpeed)
  let count=0
  for(let tick=1;tick<=90&&!count;tick++){
   f.time=tick/60
   const live=livePose(f,f.arms,f.selectors[f.active],buff,rig.pose,{mode:'idle',phase:0},true,1/60)
   rig.model.updateMatrixWorld(true)
   for(const [m,seq] of live.events)launch(m,seq,new V(0,1,55),s=>{
    assert([...s.from.toArray(),...s.to.toArray(),s.duration].every(Number.isFinite))
    if(m.spec.range)assert(s.from.distanceTo(s.to)<=m.spec.range+.0001)
    count++
   })
  }
  assert.equal(count,f.arms.length*(profiles[id].count||1),id)
 }
}
assert.equal(tested.size,26)
console.log('All 26 equipment entries round-trip between storage and field including pairs, volleys, heavy, support and shin sets')
const saved={armL:'colossus01',armR:'colossus01',cap:'pulse01',temple:'arc01',shoulderL:'hail01',shoulderR:'vanguard01',core:'reactor',shin:'damp'}
const pilot=fighter(0,0)
setMounts(pilot,lightRig(saved).gear)
assert.equal(pilot.selectors.length,7)
const before=pilot.arms[0]
before.ammo=2;before.heat=76
assert(fitRight(saved,'nova01'))
assert(!saved.armL)
setMounts(pilot,lightRig(saved).gear)
assert.equal(pilot.mobility,1)
assert.notEqual(before.mesh,pilot.arms[0].mesh)
assert.equal(pilot.arms[0].ammo,2);assert.equal(pilot.arms[0].heat,76)
assert.equal(pilot.arms.at(-2).id,'nova01')
const support={armL:'boulder01',armR:'technician01'}
const rig=lightRig(support),noop=()=>{}
const sim=sortie({scene:new T.Scene(),player:rig,npc:Array.from({length:streetCapacity*2},(_,i)=>lightRig(npcGear[i%4])),notice:noop,sound:noop,number:noop,bag:[],saveBag:noop})
for(let i=0;i<25;i++){
 sim.travel(0)
 if(!sim.site.road&&new Set(sim.troops.map(t=>t.side)).size===2)break
}
assert(sim.mission.hit('Z'))
sim.me.side=sim.mission.ally
const ally=sim.troops.find(b=>b.side==='X'),enemy=sim.troops.find(b=>b.side==='Z')
sim.me.position.copy(ally.position).add(new V(0,0,1.7))
ally.hp=210;enemy.hp=170
registerHit(enemy,sim.me,{id:'nova01',key:'armR'})
assert.equal(sim.me.blockedTotal,33)
for(let i=0;i<30;i++)sim.advance(1/60,{wish:new V(),yaw:0,slope:0,fire:true,aim:()=>new V()})
assert.equal(ally.hp,222);assert.equal(sim.me.repairedAllies,12)
assert.equal(enemy.hp,170);assert.equal(sim.me.hp,967)
assert.equal(sim.me.utilities.armR.remaining,348)
assert.equal(sim.active(sim.me).length,0)
console.log('Field guard, ally repair cap, passive-only deployment and salvage re-fit passed')
