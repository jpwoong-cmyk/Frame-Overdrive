import assert from 'node:assert/strict'
import {Group,Vector3 as V} from 'three'
import {catalogue,physicalMounts,item,fitOpponent} from './equipment.mjs'
import {rest,solve} from './kinematics.mjs'
import {shoulderGrade01,shoulderMuzzle} from './shoulder-arsenal.mjs'
import {profiles,magazines,trigger,launch} from './range.mjs'
import {damage} from './combat.mjs'
const all={cap:'pulse01',temple:'arc01',shoulderL:'hail01',shoulderR:'vanguard01',armL:'technician01',armR:'nova01',core:'reactor',shin:'jump'}
assert.equal(Object.keys(all).length,8)
assert.deepEqual(physicalMounts(all).map(x=>x.key),['capL','capR','templeL','templeR','shoulderL','shoulderR','armL','armR','core','shinL','shinR'])
for(const id of ['speed','damp','jump']){
 const pair=fitOpponent(new Group(),{shin:id},Array(13).fill(2),rest)
 assert.equal(pair.mounts().length,0);assert.equal(pair.effects()[id],2)
 assert.deepEqual(physicalMounts({shin:id}).map(m=>m.id),[id,id]);console.log(id,'matched set, both bonuses')
}
assert.deepEqual(catalogue[2].slice(2).map(a=>a[0]),Object.keys(shoulderGrade01))
for(const [id,spec] of Object.entries(shoulderGrade01)){
 const mesh=item(id);assert(mesh.geometry.userData.parts.length>10)
 assert.equal(profiles[id],spec);assert.equal(damage[id],spec.damage)
 for(let i=0;i<12;i++)assert(shoulderMuzzle(id,i).every(Number.isFinite))
 const mount=magazines([{id,key:'shoulderR',mesh}]);let locked=false,shots=0
 for(let i=0;i<5200;i++)trigger(mount,i*.01,true,'shoulderR',(m,n)=>{shots++;locked||=m.locked})
 assert(locked&&shots>0)
 for(let i=5200;i<6000;i++)trigger(mount,i*.01,false,'shoulderR',()=>assert.fail('shot while released'))
 assert(!mount[0].locked&&mount[0].heat<40)
 let launched=[]
 launch(mount[0],0,new V(0,0,90),s=>launched.push(s));assert.equal(launched.length,spec.count);assert(launched.every(s=>s.from.distanceTo(s.to)<=spec.range+.0001&&s.spec.kind==='rocket'))
 if(spec.count>1)assert.equal(new Set(launched.map(s=>s.from.toArray().join(','))).size,spec.count)
 console.log(id,'rocket salvo, launch range, cooling and overheat verified')
}
