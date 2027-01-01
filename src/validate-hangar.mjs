// Run alongside validate-awakening.mjs from the project's src folder.
import assert from 'node:assert/strict'
import {Matrix4,Vector4,Vector3} from 'three'
import {rigMotion,onlineAt} from './awakening.mjs'
import {approach,dock,duration} from './path.mjs'
import {names,rest} from './kinematics.mjs'
import {cycleLength,stride} from './transfer.mjs'
import {zones as stations,floor} from './layout.mjs'
const kit=Array(13).fill(1),eyes=new Vector4()
const bones=names.map(()=>new Matrix4()),pose=rigMotion(bones,eyes)
const joint=k=>rest[k].clone().applyMatrix4(bones[names.indexOf(k)])
let distance=0,last=approach(0),cross=0,maxSlide=0
const feet=new Map()
for(let i=0;i<=duration*120;i++){
 const t=i/120,p=approach(t)
 assert(p.position.x<=last.position.x+1e-6)
 assert(p.phase>=last.phase&&p.weight>=0&&p.weight<=1)
 assert(Math.abs(last.yaw-p.yaw)<.06)
 if(p.position.x<-.5&&p.position.x>-3.75)assert(p.position.z>2.55)
 if(Math.abs(p.position.x+4.6)<.45){assert(p.position.z>2.5&&p.position.z<4.55);cross++}
 distance+=p.position.distanceTo(last.position)
 pose(onlineAt+t,kit)
 stride(bones,eyes,p.phase,p.weight,t,0,p.look)
 for(const m of bones)assert(Math.abs(m.determinant()-1)<1e-6)
 for(const sign of ['L','R']){
  const foot=joint('Foot.'+sign).applyAxisAngle(new Vector3(0,1,0),p.yaw).add(p.position)
  const ph=(p.phase+(sign==='L'?0:.5))%1
  if(p.weight===1&&ph>.16&&ph<.35&&feet.has(sign)&&t>2.4&&t<4.5)
    maxSlide=Math.max(maxSlide,foot.distanceTo(feet.get(sign)))
  feet.set(sign,foot)
 }
 last=p
}
assert(cross>10&&maxSlide<.004)
assert(last.position.distanceTo(dock)<1e-6&&last.weight===0)
assert(Math.abs(distance-cycleLength*last.phase)<.01)
assert.deepEqual(stations.map(s=>s.id),['recruit','equipment','world','repair','lounge','deployment','training'])
for(const a of stations){
 assert(floor.legal(a))
 for(const b of stations)if(a!==b)assert(Math.hypot(a.x-b.x,a.z-b.z)>2.58)
}
console.log({distance,maxSlide,doorwaySamples:cross,stations:stations.length})
