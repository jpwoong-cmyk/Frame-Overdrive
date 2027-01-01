import assert from 'node:assert/strict'
import * as T from 'three'
import {campaign,streetCapacity} from './mission.mjs'
import {balance,payout} from './wallet.mjs'
import {locations,districts,regionAt,roadDistance} from './world.mjs'
import {sortie} from './patrols.mjs'
import {lightRig,npcGear} from './field-rig.mjs'
import {fieldLoad} from './field-loadout.mjs'
globalThis.matchMedia=()=>({matches:false})
const memory=new Map(),store={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}
let seed=46
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const noop=()=>{}
const first=[]
for(let k=0;k<40;k++){
 const m=campaign(random)
 first.push(m.blocks[0].units[0].z)
 assert.deepEqual(m.alive,{X:100,Z:100})
 assert.equal(m.landing({x:10,z:12}),null)
 assert.equal(m.landing(-1),null)
 assert.equal(m.landing(9),null)
 for(let i=0;i<districts.length;i++){
  const site=m.landing(i)
  assert.equal(regionAt(site.x,site.z),i)
  assert(m.regional(i).X&&m.regional(i).Z)
 }
 const mobile=m.roads.flatMap(b=>b.units)
 const origins=mobile.map(u=>regionAt(u.x,u.z))
 const before=JSON.stringify(m.blocks[0].units)
 for(let i=0;i<700;i++)m.background(.25,locations[0])
 assert(mobile.some((u,i)=>regionAt(u.x,u.z)!==origins[i]))
 assert(mobile.every(u=>roadDistance(u.x,u.z)<4))
 assert(m.roads.some(b=>!b.only&&b.units.some(u=>u.hp<222)))
 assert(m.roads.every(b=>!b.only||b.units.every(u=>u.hp===222)))
 assert.equal(m.check(1000),null)
 for(const side of ['X','Z'])assert.equal(districts.reduce((n,_,i)=>n+m.regional(i)[side],0),m.alive[side])
 assert.equal(before,JSON.stringify(m.blocks[0].units))
 assert(m.alive.X<100&&m.alive.Z<100)
 assert.equal(m.enemy,null)
 assert.equal(m.abort().coins,0)
 assert.equal(m.landing(1),null)
}
assert.equal(new Set(first).size,first.length)
function finish(side,win){
 const m=campaign(random)
 assert(m.hit(side))
 assert(!m.hit(m.ally))
 const drop=win?m.enemy:m.ally
 const all=m.blocks.flatMap(b=>b.units)
 for(const u of all.filter(u=>u.side===drop))u.hp=0
 for(const u of all.filter(u=>u.hp).slice(0,25))u.hp=0
 const report=m.check(10)
 assert.equal(report.status,win?'victory':'defeat')
 assert.equal(m.abort(),report)
 assert.equal(report.coins,win?75:0)
 const settle=payout('Pilot',store),old=balance('Pilot',store)
 assert.equal(settle(report),old+report.coins)
 assert.equal(settle(report),old+report.coins)
 assert.equal(balance('Other',store),0)
}
for(const side of ['X','Z']){finish(side,true);finish(side,false)}
assert.equal(balance('Pilot',store),150)
assert.equal(campaign().check(0).coins,0)
assert.equal(fieldLoad({armR:'boulder01',armL:'technician01'}).cap,'rattler01')
function fresh(){
 return sortie({scene:new T.Scene(),player:lightRig({armR:'striker01'}),npc:Array.from({length:streetCapacity*2},(_,i)=>lightRig(npcGear[i%4])),
 notice:noop,sound:noop,number:noop,bag:[],saveBag:noop})
}
function play(sim,n,fire){
 for(let i=0;i<n&&!sim.mission.result;i++){
  const target=sim.target,p=sim.me.position
  const yaw=target?Math.atan2(target.position.x-p.x,target.position.z-p.z):Math.PI
  sim.advance(1/60,{wish:new T.Vector3(),yaw,slope:0,fire,jump:false,run:false,aim:()=>target?.boxes[1]?.position.clone()||new T.Vector3()})
 }
}
for(const side of ['X','Z']){
 const sim=fresh()
 for(let k=0;k<18;k++){
  sim.travel(0)
  if(sim.troops.every(b=>b.side===side))break
 }
 assert(sim.troops.every(b=>b.side===side))
 assert.equal(sim.mission.enemy,null)
 const t=sim.target
 sim.me.position.set(t.position.x,t.position.y,t.position.z+8)
 play(sim,25,false)
 assert.equal(sim.me.hp,1000)
 assert.equal(sim.mission.enemy,null)
 play(sim,45,true)
 assert.equal(sim.mission.enemy,side)
 assert.equal(sim.me.side,side==='X'?'Z':'X')
 assert(t.hp<t.max)
 const u=t.unit,hp=u.hp,old=sim.site
 sim.me.hp=750
 sim.travel(1)
 assert.equal(sim.me.hp,750)
 assert.equal(regionAt(sim.me.position.x,sim.me.position.z),1)
 assert.equal(sim.mission.enemy,side)
 for(let k=0;k<18&&sim.site!==old;k++)sim.travel(0)
 assert.equal(sim.site,old)
 assert.equal(u.hp,hp)
 assert.equal(sim.troops.find(b=>b.unit===u)?.hp??0,hp)
}
const highway=fresh()
for(let j=0;j<30&&!highway.site?.road;j++)highway.travel(0)
assert(highway.site.road)
const contact=highway.target
const origin=contact.position.clone()
play(highway,120,false)
assert(contact.position.distanceTo(origin)>2)
assert(roadDistance(contact.position.x,contact.position.z)<5)
assert.equal(highway.mission.enemy,null)
const last=campaign(random)
last.hit('X')
const survivor=last.roads.flatMap(b=>b.units).find(u=>u.side==='X')
for(const u of last.blocks.flatMap(b=>b.units))if(u.side==='X'&&u!==survivor)u.hp=0
assert.equal(last.check(1000),null)
const drop=last.landing(regionAt(survivor.x,survivor.z))
assert(drop.site.road&&Math.hypot(drop.x-survivor.x,drop.z-survivor.z)<24)
survivor.hp=0
assert.equal(last.check(1000).coins,100)
console.log('40 rosters, nine regions, first-hit allegiance on both sides, travel, attrition and OD settlement passed.')
