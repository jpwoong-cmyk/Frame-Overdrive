import assert from 'node:assert/strict'
import * as T from 'three'
import {campaign,streetCapacity} from './mission.mjs'
import {clock,scan} from './operation.mjs'
import {rollDrop,stash} from './hunt.mjs'
import {bonus,calibrated} from './rolls.mjs'
import {profiles} from './range.mjs'
import {saves} from './save-keys.mjs'
import {initialSave,validSave} from './cloud-data.mjs'
import {dealers,marketKey,market,offer,trade,copies,assignments,applyCopies} from './exchange.mjs'
import {ids,verifyEconomy} from './economy.mjs'
import {sortie,bootLoad} from './patrols.mjs'
import {lightRig,npcGear} from './field-rig.mjs'
import {ground} from './region.mjs'
const pilot='Trial',data=initialSave(pilot),wallet=saves.wallet(pilot),key=stash(pilot,{getItem:()=> '1'})
const s={getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v}
globalThis.localStorage=s
globalThis.matchMedia=()=>({matches:true})
assert.deepEqual(dealers.map(d=>d.stock.map(t=>t.id)),ids)
assert.equal(dealers.length,12)
const vendor=dealers[1],gun=offer(vendor,vendor.stock.find(t=>t.id==='striker01'))
assert.throws(()=>trade(pilot,vendor,gun,false,s))
data[wallet]='100'
let before={...data}
const items=trade(pilot,vendor,gun,false,s)
assert(validSave(pilot,data))
assert(verifyEconomy(pilot,before,data,{sell:false,serial:gun.serial}))
assert(!verifyEconomy(pilot,before,{...data,[wallet]:'100'},{sell:false,serial:gun.serial}))
assert(!verifyEconomy(pilot,before,data))
assert.throws(()=>trade(pilot,vendor,gun,false,s))
const state=market(pilot,s)
state.slots={'pilot.armR':gun.serial}
state.slots=assignments(copies(items),state,{pilot:bootLoad,2:bootLoad})
assert.equal(state.slots['2.armR'],'starter')
data[marketKey(pilot)]=JSON.stringify(state)
assert(validSave(pilot,data))
assert.throws(()=>trade(pilot,vendor,gun,true,s))
const gear=lightRig(bootLoad).gear
applyCopies(gear,pilot)
assert.equal(gear.mounts()[0].copy.serial,gun.serial)
state.slots={};data[marketKey(pilot)]=JSON.stringify(state)
before={...data}
trade(pilot,vendor,gun,true,s)
assert(verifyEconomy(pilot,before,data,{sell:true,serial:gun.serial}))
assert.equal(data[wallet],'70')
for(const boss of [false,true])for(let i=0;i<100;i++){
 const t=rollDrop(Math.random,boss)
 if(!t){assert(!boss);continue}
 assert([Number(boss),Number(boss)+1].includes(t.tier))
 assert.deepEqual(bonus(t),bonus(structuredClone(t)))
}
const spec=profiles.striker01,mod=calibrated(spec,{...gun,tier:2})
assert(mod.period<spec.period&&mod.power>1&&mod.range>spec.range)
const m=campaign(Math.random,null,true)
assert.equal(clock(m.remaining),'10:00')
m.hit('Z')
const foes=m.blocks.flatMap(b=>b.units).filter(u=>u.side==='Z')
for(const u of foes.slice(0,69))u.hp=0
m.check(1000);assert(!m.boss)
foes[69].hp=0
m.check(1000)
const boss=m.boss
assert(boss&&boss.side==='Z')
assert.equal(m.landing(boss.site.region).site,boss.site)
for(const u of foes)u.hp=0
assert.equal(m.check(1000),null);assert.equal(m.boss,boss)
boss.hp=0;assert.equal(m.check(1000).coins,100)
const timed=campaign(Math.random,null,true)
timed.hit('X')
timed.background(481,null);timed.check(1000);assert(timed.boss)
timed.background(119,null);assert.equal(timed.check(1000).status,'timeout')
const losses=campaign(Math.random,null,true);losses.hit('X')
for(const b of losses.blocks)for(const u of b.units)if(u.side==='Z')u.hp=0
assert.equal(losses.check(100).status,'defeat')
assert.equal(losses.result.coins,0)
const facing={enemy:'Z',blocks:[{units:[{x:5,z:0,side:'Z',hp:2}]}]}
assert.equal(scan({x:0,z:0},facing,Math.PI/2)[0],1)
const noop=()=>{},bag=[]
const sim=sortie({scene:new T.Scene(),player:lightRig(bootLoad),npc:Array.from({length:streetCapacity*2},(_,i)=>lightRig(npcGear[i%4])),createBoss:()=>lightRig(bootLoad),notice:noop,number:noop,sound:noop,bag,saveBag:()=>true,strategic:true})
sim.mission.hit('X');sim.me.side='Z'
for(const block of sim.mission.blocks)for(const u of block.units)if(u.side==='X')u.hp=0
sim.mission.check(1000)
const target=sim.mission.boss
sim.travel(target.site.region)
const tick=()=>sim.advance(1/60,{wish:new T.Vector3(),yaw:Math.PI,slope:0,fire:true,aim:()=>sim.troops.find(b=>b.unit===target)?.boxes[1]?.position.clone()||new T.Vector3()})
tick()
assert(sim.troops.find(b=>b.unit===target))
target.hp=1
target.parts[4]=1
sim.troops.find(b=>b.unit===target).hp=1
sim.me.position.set(target.x,ground(target.x,target.z+6),target.z+6)
for(let i=0;i<180&&!sim.mission.result;i++)tick()
assert.equal(sim.mission.result?.status,'victory')
assert.equal(bag.length,1);assert(bag[0].tier>=1)
console.log('Remote trades, individual rolls, mission clock, commander fight, boss loot, ally loss, payouts and directional scan passed')
