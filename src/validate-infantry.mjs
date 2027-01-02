import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Group,Mesh,MeshBasicMaterial} from 'three'
import {names,ranges} from './kinematics.mjs'
import {ensureSet,geometryAt,release} from './model-library.mjs'
import {factions,modelIndex} from './roster.mjs'
import {plateIndex,wear,fittedPlates} from './plate-style.mjs'
import {addFieldLOD} from './field-lod.mjs'
import {crewGeometry} from './crew-rig.mjs'
import {bonus} from './rolls.mjs'

globalThis.window={FRAME_ASSETS:Object.fromEntries(['steel.gz','framez.gz','infantry.gz','sovereign-x.gz'].map(f=>[f,readFileSync(f).toString('base64')]))}
await Promise.all([1,2,3,'infantry'].map(ensureSet))
const troops=factions.X.troops
const shape=g=>createHash('sha256').update(g.attributes.position.array).digest('hex')
test('all 156 infantry parts have unique 3D geometry, correct bindings and valid bounds',()=>{
 const distinct=new Set()
 for(let slot=1;slot<=13;slot++){
  const standard=geometryAt(slot),z=geometryAt(modelIndex(factions.Z.troops[0],slot))
  const joints=new Set(ranges[slot].map(([name])=>names.indexOf(name)))
  const bounds=new Set()
  for(const troop of troops){
   const index=modelIndex(troop,slot),g=geometryAt(index)
   assert.equal(g,geometryAt(index))
   assert.notEqual(g,standard)
   assert.notEqual(g,z)
   distinct.add(shape(g))
   bounds.add(g.boundingBox.min.toArray().concat(g.boundingBox.max.toArray()).map(n=>n.toFixed(4)).join(','))
   assert.deepEqual(new Set(g.attributes.joint.array),joints)
   const count=g.attributes.position.count
   for(const a of Object.values(g.attributes)){
    assert.equal(a.count,count)
    assert(a.array.every(Number.isFinite))
   }
   assert.equal(g.index.count%3,0)
   assert(g.index.array.every(n=>n<count))
   if(slot>=12)assert.equal(g.boundingBox.min.y,standard.boundingBox.min.y)
   if(slot===5)assert.deepEqual(g.attributes.joint.array.slice(0,standard.attributes.joint.count),standard.attributes.joint.array)
  }
  assert.equal(bounds.size,12,'distinct silhouettes in slot '+slot)
 }
 assert.equal(distinct.size,156)
})
test('v0.12.2 tagged plates mix across all 12 families and keep their serial, paint and stats',()=>{
 const items=[],state={slots:{},platePaint:{}},kit=Array(13).fill(1)
 for(let i=0;i<13;i++){
  const id='plate-'+(i+1),serial=crypto.randomUUID()
  items.push({id,kind:'armour',source:'X'+(i%12),serial,tier:i%3,condition:76})
  state.slots['pilot.'+id]=serial
  if(i%2)state.platePaint[serial]='#1555cc'
 }
 const before=JSON.stringify({state,items,stats:items.map(bonus)})
 wear(kit,fittedPlates(items,state))
 const vendor=geometryAt(modelIndex(factions.X.story[0],1))
 release(3)
 for(let i=0;i<13;i++){
  const g=geometryAt(plateIndex(kit,i+1))
  assert.equal(g,geometryAt(modelIndex(troops[i%12],i+1)))
  assert.notEqual(g,vendor)
  assert.equal(kit[i],i%2?'#1555cc':-1)
  assert(crewGeometry(g).index.count>0)
 }
 assert.equal(JSON.stringify({state,items,stats:items.map(bonus)}),before)
})
test('patrol reuse switches the combined distant model along with the near suit',()=>{
 const model=new Group(),rig={model},material=new MeshBasicMaterial()
 for(let i=0;i<=13;i++)model.add(new Mesh(geometryAt(modelIndex(troops[0],i)),material))
 addFieldLOD(rig)
 const seen=new Set()
 for(const troop of troops){
  for(let i=1;i<=13;i++)model.children[i].geometry=geometryAt(modelIndex(troop,i))
  rig.updateDetail()
  rig.distance(24)
  const low=model.children.at(-1)
  assert(low.visible&&low.geometry.index.count>0)
  seen.add(shape(low.geometry))
  rig.distance(2)
  assert(!low.visible&&model.children[1].visible)
 }
 assert.equal(seen.size,12)
})
