import assert from 'node:assert/strict'
import {headGrade01,crownTilt,crownPlacement,crownSpacing,crownSaddle} from './head-arsenal.mjs'
import {item,catalogue,physicalMounts} from './equipment.mjs'
import {magazines,trigger,launch} from './range.mjs'
import {Vector3 as V} from 'three'
import {damage} from './combat.mjs'
const ids=Object.keys(headGrade01)
assert.equal(ids.length,5)
assert.deepEqual(catalogue[0].slice(2).map(a=>a[0]),ids)
for(const id of ids){
 const mesh=item(id)
 assert(mesh.geometry.boundingBox&&mesh.geometry.userData.parts.length)
 assert.equal(damage[id],headGrade01[id].damage)
 const turret=magazines([{key:'cap',id,mesh}])[0]
 const hits=[]
 let lockedAt=0
 for(let i=0;i<1200;i++){
  const t=i/100;trigger([turret],t,true,'cap',(m,seq)=>hits.push({seq,t}))
  if(turret.locked&&!lockedAt)lockedAt=t
 }
 assert(hits.length&&lockedAt>0,id+' fires and overheats')
 for(let i=1200;i<1800;i++)trigger([turret],i/100,false,'cap',()=>assert.fail('shot while released'))
 assert(!turret.locked&&turret.heat<40)
 let shot;launch(turret,0,new V(0,0,100),s=>shot=s)
 assert(shot.from.distanceTo(shot.to)<=headGrade01[id].range+.00001)
 console.log(id,hits.length,'shots under sustained input, shutdown @',lockedAt.toFixed(2),'s')
}
const pair=magazines(['L','R'].map(s=>({key:'cap'+s,id:'spark01',mesh:item('spark01')})))
const shots=[]
for(let i=0;i<100;i++)trigger(pair,i/100,true,'capPair',m=>shots.push(m.key))
assert.deepEqual([...new Set(shots)],['capL','capR'])
assert.deepEqual(physicalMounts({cap:'spark01'}).map(m=>m.key),['capL','capR'])
assert.deepEqual(physicalMounts({cap:'rattler01'}).map(m=>m.key),['cap'])
assert.deepEqual(physicalMounts({cap:'ember01',temple:'lumen01'}).map(m=>m.key),['capL','capR','templeL','templeR'])
assert.equal(catalogue[1].slice(2).length,8)
console.log('Crown pair, single crown slot, separate temple mounts, heating, recovery, launch range and geometry passed.')

const L=crownPlacement('L'),R=crownPlacement('R')
assert(Math.abs(L.roll+crownTilt)<1e-12)
assert(Math.abs(R.roll-crownTilt)<1e-12)
assert.equal(L.x,-R.x)
assert.equal(L.y,R.y)
for(const p of [L,R]){
 const anchorX=p.x+crownSaddle*Math.sin(p.roll)
 const anchorY=p.y-crownSaddle*Math.cos(p.roll)
 assert(Math.abs(anchorX-p.sign*crownSpacing)<1e-12)
 assert(Math.abs(anchorY+crownSaddle)<1e-12)
}
console.log('15 degree mirrored roll: saddle contact preserved and barrel axis unchanged.')
