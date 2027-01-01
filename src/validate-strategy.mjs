import assert from 'node:assert/strict'
import {campaign} from './mission.mjs'
import {locations,roadDistance} from './world.mjs'
import {roadPath,guardChoices} from './strategy.mjs'
for(const town of locations.slice(1)){const path=roadPath(locations[0],town);assert(path,town.name);for(let i=0;i<=20;i++){const p=path.sample(path.max*i/20,1.2);assert(roadDistance(p.x,p.z)<3,town.name)}}
let seed=500;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
let transits=0,changed=0
for(let game=0;game<6;game++){
 const m=campaign(random,null,true),local=m.blocks[0].site,initial=JSON.stringify(m.blocks[0].units)
 const all=()=>m.blocks.flatMap(b=>b.units)
 for(let i=0;i<1200;i++){
  m.background(.25,local)
  if(i%40===0){
   assert.equal(all().length,200);assert.equal(new Set(all().map(u=>u.side+u.id)).size,200)
   for(const b of m.blocks){for(const side of ['X','Z'])assert(b.units.filter(u=>u.side===side&&u.hp).length<=4)
    if(b.site.convoy){transits++;for(const u of b.units){assert(roadDistance(u.x,u.z)<3);if(u.s>1000)changed++}}
   }
   assert.equal(JSON.stringify(m.blocks[0].units),initial)
  }
 }
 assert(m.orders.X&&m.orders.Z)
}
assert(transits>0&&changed>0)
assert.equal(guardChoices(0,1000,true,false,false).best,'reinforce')
assert.equal(guardChoices(1,1000,true,false,false).best,'hold')
assert.equal(guardChoices(3,1000,true,true,true).best,'support')
assert.equal(guardChoices(3,150,true,true,true).best,'retreat')
console.log('All 39 settlements connected; 200 unique units preserved, road travel, local ownership, capacity and personality roles passed.',transits,changed)
