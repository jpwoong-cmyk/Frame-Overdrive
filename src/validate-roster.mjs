import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {factions,patrolMember,modelIndex,infantryStart,infantrySlots,readPaint,saveKey,mountKit,paints} from './roster.mjs'
const {X,Z}=factions
assert.equal(X.story.length,12)
assert.deepEqual(X.story.map(s=>s.name),X.troops.map(t=>t.family))
assert.equal(Z.story.length,0)
assert.equal(Z.troops[0].set,2)
const seen=new Set()
for(let r=1;r<=6;r++){
 for(let i=0;i<4;i++){
  const kit=patrolMember(r,i)
  assert.equal(kit.role,'infantry')
  if(i>1)assert.equal(kit,Z.troops[0])
  else{
   seen.add(kit)
   for(let slot=1;slot<=13;slot++){
    const idx=modelIndex(kit,slot)
    if(infantrySlots.includes(slot))assert.ok(idx>=infantryStart&&idx<infantryStart+36)
    else assert.equal(idx,slot)
   }
  }
 }
}
assert.equal(seen.size,12)
assert.equal(patrolMember(7,0),X.troops[0])
const paint=['#15a912','#AABB44',...paints.map((_,i)=>i),1,1,1]
const legacy={outfit:[0,2,3,4,5,6,7,8,9,10,11,12,13]}
const read=s=>readPaint({localStorage:{getItem:key=>JSON.stringify(key===saveKey?s??null:legacy)}})
assert.deepEqual(read().outfit,[0,...Array(12).fill(1)])
assert.deepEqual(read({outfit:paint,last:paint}).outfit,paint)
assert.deepEqual(read({outfit:Array(13).fill(14),last:paint}).outfit,mountKit(legacy.outfit))
for(let i=0;i<=13;i++)assert.equal(modelIndex(paint,i),i)
assert.deepEqual(mountKit(paint),paint.map(v=>Number(!!v)))
const bytes=gunzipSync(readFileSync('infantry.gz'))
let offset=0
for(let i=0;i<36;i++){
 const n=bytes.readUInt32LE(offset),indices=bytes.readUInt32LE(offset+4)
 assert(n>0&&indices>0&&indices%3===0)
 offset+=8+n*14
 for(let j=0;j<indices;j++,offset+=4)assert(bytes.readUInt32LE(offset)<n)
}
assert.equal(offset,bytes.length)
console.log('12 story NPCs, 12 matching infantry, 6 troop rotations, FrameZ, migration and 36 infantry meshes passed')
