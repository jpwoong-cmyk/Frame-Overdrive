import assert from 'node:assert/strict'
import * as T from 'three'
import {createCrew,readCrew,crewKey} from './crew.mjs'
import {locations} from './world.mjs'
import {readPosts,savePostHealth} from './posts.mjs'
import {sortie} from './patrols.mjs'
import {streetCapacity} from './mission.mjs'
import {npcGear,lightRig} from './field-rig.mjs'
globalThis.matchMedia=()=>({matches:false})
const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}
const pilot='Tester'
storage.setItem(crewKey(pilot),JSON.stringify([0,1,2,3].map(id=>({id,condition:100}))))
const crew=createCrew(pilot,storage)
let next=0
for(const gear of [{armR:'striker01',cap:'spark01'},{armL:'colossus01',armR:'colossus01'},{armL:'technician01',armR:'boulder01'},{}]){
 const a=crew.actors[next++]
 a.gear.save(gear)
 assert(crew.assign(a,'West relay'))
 assert(!crew.request(a.id))
}
assert(!crew.assign(crew.actors[1],'Not a real place'))
assert.equal(readPosts('another',storage).length,0)
const colours=crew.actors[1].armour.slots.slice()
colours[0]='#02a9f4';colours[1]=0;colours[12]=3
crew.actors[1].armour.save(colours)
const posted=readPosts(pilot,storage)
assert.deepEqual(posted[1].kit,colours)
assert.notDeepEqual(posted[0].kit,colours)
assert.deepEqual(createCrew(pilot,storage).actors[1].armour.slots,colours)
const other=createCrew('Another pilot',storage,()=>.3).recruit(1)
assert.deepEqual(other.armour.slots,Array(13).fill(1))
assert.equal(posted.length,4)
const noop=()=>{}
const sim=sortie({scene:new T.Scene(),player:lightRig({armR:'striker01'}),npc:Array.from({length:streetCapacity*2},(_,i)=>lightRig(npcGear[i%4])),posts:posted,
 createGuard:g=>lightRig(g.gear),saveGuard:g=>savePostHealth(pilot,g,storage),notice:noop,sound:noop,number:noop,bag:[],saveBag:noop})
const guards=()=>sim.troops.filter(t=>t.guard)
assert.equal(guards().length,0)
const targets=[new T.Vector3(),new T.Vector3()]
function run(n){
 for(let i=0;i<n;i++){
  sim.advance(1/60,{wish:targets[0],yaw:Math.PI,slope:0,fire:false,jump:false,run:false,aim:()=>targets[1]})
  for(const b of guards())assert(Number.isFinite(b.position.x+b.position.z+b.hp))
 }
}
sim.travel(0);run(30);assert.equal(guards().length,4)
assert(guards()[0].arms.every(m=>m.ammo===m.cap))
sim.mission.hit('Z');sim.me.side='X'
for(const g of guards())g.side='X'
run(240)
assert(guards()[0].arms.some(m=>m.ammo<m.cap))
assert.equal(guards()[3].arms.length,0)
assert.equal(guards()[2].modules.length,2)
sim.travel(3);run(2);assert.equal(guards().length,0)
for(let j=0;j<30&&!guards().length;j++)sim.travel(0)
run(2);assert.equal(guards().length,4)
assert.deepEqual(guards().map(t=>t.guard.name),['FRAME 01','FRAME 02','FRAME 03','FRAME 04'])
const again=createCrew(pilot,storage)
for(const loc of locations){
 assert(again.assign(again.actors[0],loc.name))
 assert.equal(readPosts(pilot,storage)[0].post,loc.name)
}
assert(again.assign(again.actors[0],null))
assert.equal(readPosts(pilot,storage).length,3)
assert.equal(readCrew(pilot,storage)[0].post,null)
assert.equal(again.actors[0].gear.value.cap,'spark01')
console.log('Assignment, saved mounts, location, combat, travel and recall passed for',locations.length,'outposts.')
