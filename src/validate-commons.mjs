import assert from 'node:assert/strict'
import {floor,berths,zones} from './layout.mjs'
import {spot} from './navigation.mjs'
import {createCrew,profiles,crewKey} from './crew.mjs'
import {catalogue} from './equipment.mjs'
import {routine} from './crew-rig.mjs'
import {rest} from './kinematics.mjs'
import {dock,approach,duration} from './path.mjs'
for(let t=0;t<duration;t+=.025){
 const {position:p}=approach(t)
 if(p.x-dock.x<=5.74)assert(floor.legal(spot(p.x-dock.x,p.z)))
}
const places=[...zones,...berths,spot(0,dock.z)]
for(const p of places)for(const b of places){
 const q=spot(p.x,p.z),r=spot(b.x,b.z)
 assert(floor.legal(q))
 const route=floor.path(q,r)
 let last=q
 for(const waypoint of route){assert(floor.clear(last,waypoint));last=waypoint}
 assert(last.distanceTo(r)<.05)
}
console.log('Routes checked:',places.length**2)
const ids=catalogue.flatMap(([category,title,...items])=>items.map(([id])=>id))
assert.equal(new Set(ids).size,26)
const original=new Map()
const memory={getItem:key=>original.get(key),setItem:(k,v)=>original.set(k,v)}
const r=new Set()
for(let seed=1;seed<=16;seed++){
 let n=seed
 const pilot='unit-'+seed
 const rng=()=>((n=n*16807%2147483647)/2147483647)
 let sim=createCrew(pilot,memory,rng)
 assert.equal(sim.actors.length,0)
 assert.equal(original.has(crewKey(pilot)),false)
 const target=seed%4
 assert.equal(sim.request(target),false)
 assert(!sim.recruit((sim.starterId+1)%4))
 const starter=sim.recruit(sim.starterId)
 assert(starter&&starter.condition===100&&starter.armour.slots.every(x=>x===1))
 for(let i=0;i<4;i++)assert(!sim.recruit(i))
 assert.equal(createCrew(pilot,memory).actors.length,1)
 // Preserve crews saved before the recruitment preview closed.
 memory.setItem(crewKey(pilot),JSON.stringify(profiles.map(({condition},id)=>({id,condition}))))
 sim=createCrew(pilot,memory,rng)
 assert.equal(sim.actors.length,4)
 const tasks=profiles.map(()=>new Set())
 const player={position:spot(-13.58,2.4)}
 for(let frame=0;frame<3400;frame++){
  if(frame===500){
   assert(sim.request(target));assert(!sim.request((target+1)%4))
  }
  sim.advance(.05,player)
  const claimed=new Set()
  for(const a of sim.actors){
   assert(floor.legal(a.position),JSON.stringify([seed,frame,a.position]))
   if(!a.goal)tasks[a.id].add(a.kind)
   for(const b of [a.spot,a.goal])if(b){assert(!claimed.has(b));claimed.add(b)}
  }
 }
 const restored=createCrew(pilot,memory)
 assert.equal(restored.actors[target].condition,100,'repair '+seed)
 for(const a of sim.actors){
  for(const k of tasks[a.id])r.add(k)
  assert(tasks[a.id].size>=2,'stuck '+seed+' '+a.id)
 }
}
assert.equal(createCrew('Other',memory).actors.length,0)
for(const action of ['dance','slack','read','study','repair','train','fit']){
 if(action!=='fit')assert(r.has(action))
 for(let i=0;i<100;i++){
  const {matrices,p}=routine(action,i*.1,0)
  for(const m of Object.values(matrices))assert(Math.abs(m.determinant()-1)<1e-5)
  for(const side of ['.L','.R'])for(const [a,b] of [['Thigh','Shin'],['Shin','Foot'],['UpperArm','Forearm'],['Forearm','Hand']]){
   const k=a+side,l=b+side
   assert(Math.abs(p[k].distanceTo(p[l])-rest[k].distanceTo(rest[l]))<.003,action+' '+a+' '+i)
  }
 }
}
console.log('16 simulated crews passed. Activities:',[...r])

// A starter spends time on the sofa alone. A saved neighbour can respond,
// while a posted companion must never occupy a cushion or join an exchange.
for(const [id,kind] of ['beat','slack','read','study'].entries()){
 const key='starter'+id,other=(id+1)%4
 const save=rows=>memory.setItem(crewKey(key),JSON.stringify(rows.map(id=>({id,condition:100}))))
 save([id])
 const solo=createCrew(key,memory)
 assert.equal(solo.actors[0].kind,kind)
 assert(solo.actors[0].spot.seat)
 for(let i=0;i<280;i++){solo.advance(.05);assert.equal(solo.actors[0].chat,null)}
 save([id,other])
 const pair=createCrew(key,memory)
 assert.equal(pair.starterId,id)
 const [a,b]=pair.actors
 assert(a.spot.seat&&b.spot.seat&&a.spot!==b.spot)
 pair.advance(.05)
 assert.equal(pair.actors.filter(x=>x.chat).length,1)
 for(let i=0;i<51;i++)pair.advance(.05)
 assert.equal(a.chat.with,b.id);assert.equal(b.chat.with,a.id)
 for(const actor of pair.actors){
  const seated=routine(actor.kind,actor.phase,actor.id,true,actor.chat)
  const normal=actor.position.clone().set(0,0,1).transformDirection(seated.matrices.Head)
  assert(normal.x*actor.chat.side>.6)
  for(const side of ['.L','.R'])for(const [from,to] of [['Thigh','Shin'],['Shin','Foot']]){
   const x=from+side,y=to+side
   assert(Math.abs(seated.p[x].distanceTo(seated.p[y])-rest[x].distanceTo(rest[y]))<.003)
  }
 }
 assert(pair.assign(a,'West relay'))
 pair.advance(.05)
 assert(!a.chat&&!b.chat&&!a.spot)
 assert.equal(createCrew(key,memory).starterId,id)
 assert(!pair.recruit(id))
}
console.log('Single starters, individual sofa poses, staggered turns and deployment passed')
