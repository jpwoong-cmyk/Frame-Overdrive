import assert from 'node:assert/strict'
import * as T from 'three'
import {sortie,bootLoad} from './patrols.mjs'
import {lightRig,npcGear} from './field-rig.mjs'
import {ground,obstructed,sites,safe} from './region.mjs'
globalThis.matchMedia=()=>({matches:true})
const bag=[],scene=new T.Scene()
let notices=[]
const noop=()=>{}
const player=lightRig(bootLoad)
const sim=sortie({scene,player,onGear(id){
 const arm=lightRig({armR:id})
 Object.assign(player,arm)
 return player.gear
},npc:npcGear.map(lightRig),notice:s=>notices.push(s),number:noop,sound:noop,bag,saveBag:noop})
const tick=(p={})=>sim.advance(1/30,{wish:new T.Vector3(),yaw:Math.PI,slope:0,aim:()=>sim.target?.boxes[1].position.clone()||new T.Vector3(),...p})
for(let i=0;i<30*24;i++)tick()
console.log('Autonomous exchange',sim.troops.map(b=>[b.side,b.hp,b.status]),sim.loot.length,notices)
assert(sim.loot.length>0)
assert.equal(sim.me.hp,1000)
const t=sim.nearest
sim.me.position.copy(t.position);sim.collect();assert.equal(bag.length,1)
sim.collect();assert(!sim.loot.includes(t))
sim.reset()
let overheat=false
for(let i=0;i<30*10&&!sim.me.arms[0].reloading;i++){
 tick({fire:true})
 if(sim.me.arms[0].locked)overheat=true
}
assert(overheat,'Striker should reach thermal lock before the magazine empties')
assert.equal(sim.me.arms[0].ammo,0)
assert(sim.me.arms[0].reloading>0)
assert(sim.troops.some(b=>b.side==='Z'&&b.hp<b.max))
for(let i=0;i<60;i++)tick()
assert.equal(sim.me.arms[0].ammo,30)
sim.me.hp=10;sim.travel(-1);tick();assert(safe(sim.me.position.x,sim.me.position.z));assert.equal(sim.me.hp,1000)
for(let i=0;i<638;i++)tick({run:true,wish:new T.Vector3(0,0,-1)})
assert(sim.me.position.z< -100)
for(const [i,site] of sites.entries()){
 sim.travel(i)
 for(let j=0;j<720;j++)tick()
 console.log(site.name,sim.troops.map(b=>b.hp))
 assert(sim.troops.some(b=>!b.hp))
}
assert.equal(ground(0,-68),0);assert(ground(50,-68)<-2)
assert(obstructed(new T.Vector3(0,2,40),new T.Vector3(0,2,50))<1)
const gun=sim.loot.find(t=>t.id==='nova01')
assert(gun)
sim.me.position.copy(gun.position)
sim.collect()
sim.fit('nova01')
assert.equal(sim.me.arms[0].id,'nova01')
assert.equal(sim.me.arms[0].ammo,10)
assert(bag.some(e=>e.id==='nova01'&&e.condition>0))
sim.travel(-1);tick()
assert.equal(sim.me.arms[0].id,'nova01')
console.log('Salvaged Nova, equipped and verified at the hangar')
console.log('Valley checks passed')
