import assert from 'node:assert/strict'
import * as T from 'three'
import {sortie,bootLoad} from './patrols.mjs'
import {lightRig,npcGear} from './field-rig.mjs'
import {ground,obstructed,sites} from './region.mjs'
import {streetCapacity} from './mission.mjs'
import {districts,regionAt} from './world.mjs'
globalThis.matchMedia=()=>({matches:true})
const bag=[],scene=new T.Scene()
const noop=()=>{}
const player=lightRig(bootLoad)
const sim=sortie({scene,player,onGear(id){
 Object.assign(player,lightRig({armR:id}))
 return player.gear
},npc:Array.from({length:streetCapacity*2},(_,i)=>lightRig(npcGear[i%4])),notice:noop,number:noop,sound:noop,bag,saveBag:noop})
const tick=(p={})=>sim.advance(1/30,{wish:new T.Vector3(),yaw:Math.PI,slope:0,aim:()=>sim.target?.boxes[1]?.position.clone()||new T.Vector3(),...p})
assert.equal(sim.mission.blocks.filter(b=>!b.site.road).length,39)
for(const site of sites){
 const street=sim.mission.blocks.find(b=>b.site===site)
 assert(street.units.length>0)
 assert.equal(ground(site.x,site.z+39),0)
}
assert.equal(ground(0,-68),0);assert(ground(50,-68)<-2)
assert(obstructed(new T.Vector3(0,2,40),new T.Vector3(0,2,50))<1)
for(let i=0;i<districts.length;i++){
 const drop=sim.travel(i)
 assert.equal(regionAt(drop.x,drop.z),i)
}
// Find a contested street before advancing the clock. Wait for a natural fight.
for(let i=0;i<30;i++){
 sim.travel(0)
 if(!sim.site.road&&new Set(sim.troops.map(b=>b.side)).size===2)break
}
for(let i=0;i<30*45&&!sim.loot.some(t=>t.id==='nova01');i++)tick()
assert.equal(sim.mission.enemy,null)
assert.equal(sim.me.hp,1000)
assert(sim.loot.length>0)
const gun=sim.loot.find(t=>t.id==='nova01')
assert(gun)
sim.me.position.copy(gun.position)
sim.collect()
assert.equal(bag.length,1)
assert(!sim.loot.includes(gun))
assert(bag.some(e=>e.id==='nova01'&&e.condition>0))
for(let i=0;i<30;i++){
 sim.travel(0)
 if(sim.site.name==='West relay')break
}
assert.equal(sim.site.name,'West relay')
const target=sim.target
sim.me.position.copy(target.position).add(new T.Vector3(0,0,14))
let overheat=false
for(let i=0;i<30*10&&!sim.me.arms[0].reloading;i++){
 tick({fire:true})
 if(sim.me.arms[0].locked)overheat=true
}
assert(overheat,'Striker should reach thermal lock before the magazine empties')
assert.equal(sim.me.arms[0].ammo,0)
assert(sim.me.arms[0].reloading>0)
assert.equal(sim.mission.enemy,'Z')
assert(sim.troops.some(b=>b.side==='Z'&&b.hp<b.max))
for(let i=0;i<60;i++)tick()
assert.equal(sim.me.arms[0].ammo,30)
sim.fit('nova01')
assert.equal(sim.me.arms[0].id,'nova01')
assert.equal(sim.me.arms[0].ammo,10)
const hp=sim.me.hp
assert(hp>0)
assert.equal(sim.travel(-1),false)
assert(sim.travel(1))
assert.equal(sim.me.hp,hp)
assert.equal(sim.me.arms[0].id,'nova01')
assert.equal(sim.mission.abort().coins,0)
console.log('Valley terrain, regional landings, combat, reloads, salvage, travel and withdrawal passed')
