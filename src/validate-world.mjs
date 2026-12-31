import assert from 'node:assert/strict'
import {routes,locations,shore,channel,spans,districts,regionAt,roadDistance,lakes} from './world.mjs'
import {solids,ground,buildings,roads,crossings,safe} from './region.mjs'
import {landing} from './landing.mjs'
import {squad,patrolRoute} from './encounters.mjs'
// The original Kestrel sites and Hangar 01 must survive continent changes.
const valley=locations.filter(p=>p.region===0)
assert.deepEqual(valley.map(p=>[p.name,p.x,p.z]),[
 ['Bridgehead',0,-27],['North works',0,-246],['West relay',-360,14],
 ['East depot',520,-246],['South yard',0,442],['High pass',-360,-570],['Far station',520,804]
])
assert.deepEqual(roads,[-360,0,520])
assert.deepEqual(crossings,[-570,-246,14,442,804])
const placed=(name,x,z)=>buildings.some(b=>b.name===name&&b.x===x&&b.z===z)
assert.ok(safe(0,34)&&placed('Hangar',0,34))
for(const x of roads)assert.ok(placed('Truss',x,-68))
for(const {x,z} of valley.slice(1)){
 assert.ok(placed('Control',x-24,z+9)&&placed('Relay',x-29,z-6))
 for(let i=0;i<3;i++){
  assert.ok(placed('Tank',x+27,z+10*i-10)&&placed('Cargo'+i,x+12,z+13+4*i))
  assert.ok(placed('Barrier',x-11,z-12-5*i))
 }
}
assert.equal(locations.length,39)
assert.equal(districts.length,9)
assert.equal(spans.length,7)
for(const p of locations){
 const {x,z,region,name}=p
 assert.equal(regionAt(x,z),region,name)
 assert.ok(shore(x,z)>65,name)
 assert.ok(roadDistance(x,z)<.1,name)
 assert.equal(ground(x,z+27),0,name)
 assert.ok(!solids.some(b=>Math.abs(x-b.x)<b.w+1&&Math.abs(z+27-b.z)<b.d+1),name)
}
for(const road of routes){
 for(let j=1;j<road.length;j++)for(let t=0;t<=1;t+=.025){
  const [x,z]=road[j].map((a,k)=>a*t+road[j-1][k]*(1-t))
  assert.ok(shore(x,z)>15)
  if(Math.abs(z-channel(x))<18)assert.ok(spans.some(a=>Math.abs(x-a)<3))
 }
}
for(const x of spans)for(let i=-25;i<=25;i++)assert.equal(ground(x,channel(x)+i),0)
for(const [x,z] of lakes)assert.equal(landing(x,z),null)
assert.equal(landing(45000,45000),null)
for(const [x,z] of [[-10000,10000],[0,-27000],[0,45],[32000,4200],[-25600,22100]]){
 const a=landing(x,z)
 assert.ok(a&&Math.hypot(a.x-x,a.z-z)<70)
 assert.ok(shore(a.x,a.z)>20)
 assert.ok(!solids.some(b=>Math.abs(a.x-b.x)<b.w+1&&Math.abs(a.z-b.z)<b.d+1))
}
let seed=426
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
for(const cap of [2,3])assert.equal(new Set(Array.from({length:180},()=>squad(rand,cap).join('v'))).size,cap*cap)
const sample=n=>{const at=patrolRoute(n);return routes.flat().filter(([x,z])=>at(x,z))}
assert.deepEqual(sample(7),sample(7));assert.notDeepEqual(sample(7),sample(8))
console.log('Regions, landings, routes, bridges and patrol variation passed.')
