import assert from 'node:assert/strict'
import * as T from 'three'
import {starter,stock,stash,fits,rollDrop} from './hunt.mjs'
import {createCrew} from './crew.mjs'
import {wildforms,forms} from './wildforms.mjs'
import {sortie,bootLoad} from './patrols.mjs'
import {lightRig,npcGear} from './field-rig.mjs'
import {streetCapacity} from './mission.mjs'
import {ground} from './region.mjs'
import {item,catalogue} from './equipment.mjs'
const m=new Map(),s={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}
globalThis.localStorage=s;globalThis.matchMedia=()=>({matches:true})
assert.equal(stock('old',s),null)
for(const [key,value] of [
 ['frame.hq.pilot.v1','{"id":"Pilot"}'],
 ['frame-overdrive.equipment.v1','{"cap":"spark01","armL":"nova01"}'],
 ['valley.salvage.v1','[{"kind":"weapon","id":"nova01"}]'],
 ['frame.hq.crew.v1.Pilot','[{"id":3,"condition":70}]']
]){
 s.setItem(key,value)
 const before=new Map(m)
 starter('Pilot',s,()=>0)
 assert.deepEqual(m,before)
 assert.equal(stock('Pilot',s),null)
 m.clear()
}
s.setItem('frame.core.preference.v1','enhanced')
const undo=starter('Pilot',s,()=>0)
undo();assert.deepEqual([...m],[['frame.core.preference.v1','enhanced']])
starter('Pilot',s,()=>0)
assert.deepEqual(JSON.parse(s.getItem('frame-overdrive.equipment.v1')),bootLoad)
assert.equal(s.getItem('frame.core.preference.v1'),'enhanced')
const crew=createCrew('Pilot',s)
assert.equal(crew.actors.length,1);assert.deepEqual(crew.actors[0].gear.value,{})
assert.deepEqual(crew.actors[0].armour.slots,Array(13).fill(1))
assert(!fits(stock('Pilot',s).counts,[bootLoad,bootLoad]))
s.setItem(stash('Pilot',s),JSON.stringify([{kind:'weapon',id:'striker01'}]))
assert(fits(stock('Pilot',s).counts,[bootLoad,bootLoad]))
for(const [zone,,...entries] of catalogue)for(const [id] of entries)assert(item(id).geometry)
assert.equal(rollDrop(()=>.1),null);assert.equal(rollDrop(()=>.5).kind,'armour')
const scene=new T.Scene(),noop=()=>{},w=wildforms(scene,5,noop),v=new T.Vector3()
for(const x of [0,520,-360])for(let z=-930;z<1000;z+=80){
 v.x=x;v.z=z;w.update(v,2)
 const a=w.active.find(b=>b.i===0)
 if(a)w.hit(a,100,2)
}
assert.equal(w.drones.length,3);assert(w.drones.every(d=>d.i===0))
let shots=0
const me={position:new T.Vector3(0,0,500),hp:1000,heading:0}
w.act(me,[],3,[],()=>shots++,[]);assert.equal(shots,0)
w.act(me,[{hp:100,position:me.position,boxes:[null,{position:me.position.clone().add(new T.Vector3(0,2,0))}]}],4,[],()=>shots++,[])
assert.equal(shots,3)
const bag=[],sim=sortie({scene:new T.Scene(),player:lightRig(bootLoad),npc:Array.from({length:streetCapacity*2},(_,i)=>lightRig(npcGear[i%4])),notice:noop,number:noop,sound:noop,bag,saveBag:()=>s.setItem(stash('Pilot',s),JSON.stringify(bag)),strategic:true})
assert.equal(sim.wildlife.drones.length,0)
const tick=(fire=false)=>sim.advance(1/30,{wish:new T.Vector3(),yaw:Math.PI,slope:0,fire,aim:()=>sim.target?.boxes[1].position.clone()||new T.Vector3()})
sim.me.position.set(0,ground(0,300),300);tick()
const a=sim.wildlife.active.find(b=>b.root.visible)
sim.me.position.set(a.position.x,ground(a.position.x,a.position.z+9),a.position.z+9)
for(let i=0;i<90&&!sim.wildlife.drones.length;i++)tick(true)
assert.equal(sim.wildlife.drones.length,1)
assert(!sim.mission.enemy)
sim.loot.push({...rollDrop(()=>.5),position:sim.me.position.clone(),root:new T.Group()});sim.collect()
// Move between regions and check the autonomous rounds actually damage a patrol.
sim.travel(0);tick()
assert.equal(sim.wildlife.drones.length,1)
const opponent=sim.troops.find(b=>b.hp&&!b.guard)
sim.mission.hit(opponent.side);sim.me.side=sim.mission.ally
sim.me.position.copy(opponent.position);sim.me.position.z+=6
for(let i=0;i<120;i++)tick()
assert(sim.me.ledger.get(forms[sim.wildlife.drones[0].i][1]+'0')?.total>0)
sim.mission.abort();assert.equal(sim.mission.result.coins,0)
assert.equal(stock('Pilot',s).items[0].kind,'armour')
console.log('Starter, shared copies, duplicates, 3 autonomous shots, neutral hunt, salvage and withdrawal passed')
