import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {guns,mounts,defaults,driveStats,rounds,contact} from './arsenal.js'

const aim=new Vector3(0,2,8)
test('every supported mount fires a central round at a target in reach',()=>{
 for(const [,options,anchor] of mounts.slice(0,8)){
  for(const id of options){
   const origin=new Vector3(...anchor)
   if(id==='burst')origin.z+=5
   const shots=rounds(id,origin,aim,()=>0)
   assert.equal(shots.length,id==='shotgun'?9:1)
   assert.ok(contact(origin,shots[0].dir,aim,.84)<(guns[id].range||16))
   if(id==='shotgun')assert.ok(shots[0].dir.angleTo(shots[8].dir)>.1)
  }
 }
})
test('projectile contact catches crossings but ignores targets behind and to the side',()=>{
 const dir=new Vector3(0,0,1)
 assert.equal(contact(new Vector3(0,2,0),dir,aim,1),7)
 assert.equal(contact(new Vector3(0,2,10),dir,aim,1),Infinity)
 assert.equal(contact(new Vector3(0,0,0),dir,aim,1),Infinity)
 assert.equal(contact(aim,dir,aim,1),0)
})
test('foreleg bonuses stack and stay independent',()=>{
 const pair=(a,b)=>driveStats([...defaults.slice(0,8),a,b])
 assert.ok(pair('jump','jump').height>pair('jump','speed').height)
 assert.ok(pair('speed','speed').speed>pair('speed','jump').speed)
 assert.ok(pair('stability','stability').kick<pair('stability','jump').kick)
 assert.deepEqual(pair('speed','jump'),pair('jump','speed'))
 assert.deepEqual(pair('',''),{speed:3.4,kick:1,height:1.1})
})
