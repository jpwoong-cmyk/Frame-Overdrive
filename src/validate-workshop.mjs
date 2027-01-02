import assert from 'node:assert/strict'
import * as T from 'three'
import {buildHangar} from './hangar.mjs'
import {residents} from './residents.mjs'
import {createCrew,crewKey} from './crew.mjs'
import {bedPose} from './workshop.mjs'
import {loadout,sockets,sides,changeGear} from './fittings.mjs'
import {catalogue,physicalMounts} from './equipment.mjs'
import {names} from './kinematics.mjs'
import {floor,platform} from './layout.mjs'
import {spot} from './navigation.mjs'
const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}
globalThis.localStorage=storage
const player=loadout('A'),other=loadout('A',1)
player.save({cap:'spark01'})
other.save(changeGear({},'arm','colossus01'))
assert.deepEqual(loadout('A',1).value,{armL:'colossus01',armR:'colossus01'})
assert.deepEqual(loadout('A').value,{cap:'spark01'})
assert.deepEqual(loadout('B',1).value,{})
assert.deepEqual(changeGear(other.value,'arm','striker01','L'),{armL:'striker01'})
assert.equal(physicalMounts(player.value).length,2)
const body=new T.Group(),mount=sockets(body,names.map(()=>new T.Matrix4()),Array(13).fill(1))
let fits=0
for(const [zone,,...items] of catalogue)for(const [id] of items)for(const side of sides(zone)){
 const value=changeGear({},zone,id,side)
 mount.update(value)
 for(const m of body.children[0].children)assert(m.matrix.elements.every(Number.isFinite))
 assert.deepEqual(changeGear(value,zone,id,side),{})
 fits++
}
mount.dispose()
const ctx=new Proxy({},{get:()=>()=>ctx})
const tex=(w,h,paint)=>{paint(ctx,w,h);return new T.Texture({getContext:()=>ctx})}
const scene=new T.Scene(),hall=buildHangar({scene,grain:new T.Texture(),shadow:new T.Texture(),tex})
const models=catalogue.flatMap(([,,...entries])=>entries.map(([id])=>id))
const onWall=()=>models.filter(id=>hall.root.getObjectByName(id)).sort()
hall.fittings({striker01:1})
assert.deepEqual(onWall(),['striker01'])
hall.fittings({striker01:1,nova01:2,'plate-5':1})
assert.deepEqual(onWall(),['nova01','striker01'])
assert.equal(hall.root.getObjectsByProperty('name','nova01').length,1)
hall.fittings(Object.fromEntries(models.map(k=>[k,1])))
assert.deepEqual(onWall(),[...models].sort())
hall.fittings({})
assert.deepEqual(onWall(),[])
const render=residents(hall.root,body,new T.Texture())
storage.setItem(crewKey('A'),JSON.stringify([1,0,2,3].map(id=>({id,condition:72}))))
let n=38;const crew=createCrew('A',storage,()=>((n=n*16807%2147483647)/2147483647))
const real=crew.actors[0]
const home={position:spot(-9.47,-2.63)}
let now=0
function run(test,max=1200){
 for(let i=0;i<max;i++){
  now+=.05;crew.advance(.05,home);render(crew.actors,false);hall.update(now,crew.actors,0)
  if(test())return
 }
 throw new Error('Timed out '+test)
}
assert(crew.fit(real));assert(!crew.fit(crew.actors[2]));assert(!crew.request(real.id))
run(()=>real.kind==='fit'&&real.activity===1)
assert(real.position.distanceTo(spot(platform.x,platform.z))<.11)
crew.release(real);run(()=>!crew.busy(real))
assert(crew.request(1))
run(()=>real.service>.35)
assert(Math.abs(real.unit.rotation.x-bedPose(1).angle)<1e-5)
run(()=>real.condition===100&&!crew.busy(real))
run(()=>crew.actors.some(a=>a.drilling&&a.shot>0),5000)
assert.equal(crew.actors.filter(a=>a.drilling).length,1)
assert.deepEqual(loadout('A',1).value,other.value)
assert.deepEqual(loadout('A').value,{cap:'spark01'})
assert.equal(crew.actors.length,4)
scene.updateMatrixWorld(true)
let meshes=0
scene.traverse(o=>{if(o.isMesh){meshes++;assert(o.geometry.attributes.position.count>0);assert(o.matrixWorld.elements.every(Number.isFinite))}})
console.log({meshes,fits,condition:real.condition,simulated:now})
