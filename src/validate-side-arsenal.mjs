import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {item,catalogue,physicalMounts} from './equipment.mjs'
import {sideGrade01,sideMuzzle} from './side-arsenal.mjs'
import {magazines,trigger,launch,isSelected,profiles} from './range.mjs'
import {damage} from './combat.mjs'
const ids=Object.keys(sideGrade01)
assert.equal(ids.length,8)
assert.deepEqual(catalogue[1].slice(2).map(a=>a[0]),ids)
assert.deepEqual([...new Set(ids.map(id=>sideGrade01[id].type))],['Laser','Shotgun','Plasma gun','Machine gun'])
for(const id of ids){
 const spec=sideGrade01[id],mesh=item(id),g=mesh.geometry
 assert(g.userData.parts.length>10&&g.attributes.position.array.every(Number.isFinite))
 assert.equal(profiles[id],spec);assert.equal(damage[id],spec.damage)
 assert.deepEqual(physicalMounts({cap:'pulse01',temple:id}).map(m=>m.key),['capL','capR','templeL','templeR'])
 for(let i=0;i<12;i++)assert(sideMuzzle(id,i).every(Number.isFinite))
 const pair=magazines(['L','R'].map(side=>({key:'temple'+side,id,mesh:item(id)})))
 assert(isSelected(pair[0].key,'templePair')&&isSelected(pair[1].key,'templePair'))
 assert(!isSelected('capL','templePair'))
 const fired=[];let lock=false
 for(let i=0;i<2000;i++){trigger(pair,i/100,true,'templePair',(m,seq)=>fired.push({m,seq}));lock||=pair.every(m=>m.locked)}
 assert(fired.some(f=>f.m.key==='templeL')&&fired.some(f=>f.m.key==='templeR'))
 assert(lock,id+' both shutdown under sustained input')
 for(let i=2000;i<2700;i++)trigger(pair,i/100,false,'templePair',()=>assert.fail('shot while released'))
 assert(pair.every(m=>!m.locked&&m.heat<40))
 const shots=[];launch(pair[0],0,new V(0,0,100),s=>shots.push(s))
 assert.equal(shots.length,spec.kind==='spread'?spec.count:1)
 assert(shots.every(s=>s.from.distanceTo(s.to)<=spec.range+.00001))
 console.log(id,g.userData.parts.length,'components; paired trigger, overheat, cooling, muzzle & reach verified')
}
