import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initialSave,validSave} from './cloud-data.mjs'
import {marketKey,verifyEconomy} from './economy.mjs'
import {saves} from './save-keys.mjs'
import {activate,rollChassis,recover} from './recovery.mjs'
import {shellFor,modelIndex} from './roster.mjs'
import {full} from './integrity.mjs'
import {campaign} from './mission.mjs'
import {crossing,limitStride} from './crossing.mjs'
import {regionAt} from './world.mjs'
import {reserves} from './squad.mjs'
import {moodOf} from './personality.mjs'

test('chassis rates, paid conversions, faction geometry and cloud round trip',()=>{
 const id='Test',d=initialSave(id),wallet=saves.wallet(id)
 const store={getItem:k=>d[k]??null,setItem:(k,v)=>d[k]=v}
 d[wallet]='85'
 for(const shell of [null,'X','Z']){
  const victim={hp:0,side:shell==='X'?'Z':'X',parts:full()}
  assert(!rollChassis(victim,()=>.005,false))
  assert(rollChassis(victim,()=>.005,true))
  assert(!rollChassis(victim,()=>.05,true))
  const h=rollChassis(victim,()=>.004999,false)
  recover(id,store,h)
  const before={...d}
  const unit=activate(id,store,h.serial,'Rose',()=>.4,shell)
  assert.equal(+before[wallet]-d[wallet],shell?30:25)
  assert(validSave(id,d))
  assert(verifyEconomy(id,before,d,{repair:h.serial,shell}))
  assert(!verifyEconomy(id,before,d,{repair:h.serial,shell:shell?'':'Z'}))
  assert.equal(moodOf(unit).name,'Grumpy')
  assert.equal(unit.origin,victim.side)
  if(shell)assert.notEqual(modelIndex(shellFor(unit),1),1)
  const crew=JSON.parse(d[saves.crew(id)])
  assert.equal(crew.at(-1).shell,shell)
  crew.at(-1).shell='Y'
  assert(!validSave(id,{...d,[saves.crew(id)]:JSON.stringify(crew)}))
  assert.equal(JSON.parse(d[marketKey(id)]).chassis.length,0)
 }
 assert.equal(+d[wallet],0)
})
const start=()=>campaign(()=>.42,null,true,true)
test('both directions of all 12 roads have a visible target at least 30 seconds away',()=>{
 const m=start()
 let n=0
 for(let i=0;i<9;i++)for(let j=0;j<9;j++){
  const r=crossing(m.roads,i,j)
  if(!r)continue
  n++
  assert.equal(regionAt(r.x,r.z),i)
  assert.equal(regionAt(r.gate.x,r.gate.z),j)
  const gap=Math.hypot(r.x-r.gate.x,r.z-r.gate.z)
  assert(gap>=240&&gap<249)
  const pos={...r.gate};limitStride(pos,r,30)
  assert(Math.hypot(pos.x-r.gate.x,pos.z-r.gate.z)>=6)
 }
 assert.equal(n,24)
})
test('hostile convoy, boss and 50 credited kills required together with no NPC credit',()=>{
 for(let region=0;region<9;region++){
  const m=start()
  assert(m.hit('Z',region));assert(!m.hit('X',region))
  const c=m.escort
  assert.equal(m.boss.site.region,c.to)
  assert.equal(c.from,region)
  const street=m.blocks.find(b=>!b.site.road)
  for(const b of m.blocks)for(const u of b.units)if(u.side==='Z'&&!u.escort)u.hp=0
  assert.equal(m.kills,0)
  assert(!m.check(1000))
  assert(m.wave(street.site,6))
  while(m.kills<50){
   for(const u of street.units)if(u.side==='Z'&&u.hp){u.hp=0;m.credit(u);m.credit(u)}
   if(m.kills<50)assert(m.wave(street.site,6))
  }
  assert.equal(m.kills,50)
  assert(!m.check(1000))
  for(const u of c.units)u.hp=0
  assert(!m.check(1000))
  m.boss.hp=0
  assert.equal(m.check(1000).coins,100)
 }
})
test('off-site companion credit, surviving posted ally and missed intercept',()=>{
 const m=start();m.hit('X')
 const b=m.blocks.find(b=>!b.site.road&&b.units.some(u=>u.side==='X'))
 for(const block of m.blocks)for(const u of block.units)if(u.side==='Z')u.hp=0
 assert(!m.check(1000,true))
 const g={post:b.site.name,hp:1000,gear:{armR:'striker01'},stats:{power:10000}}
 const away=reserves([g],m,()=>.1,()=>{},()=>{})
 away(2,null)
 assert.equal(m.kills,1)
 m.background(150,null)
 assert.equal(m.check(1000,true).status,'escaped')
})

test('the first hit, intercept and boss landing work in a playable sortie',async()=>{
 globalThis.matchMedia=()=>({matches:true})
 const T=await import('three')
 const {sortie,bootLoad}=await import('./patrols.mjs')
 const {lightRig,npcGear}=await import('./field-rig.mjs')
 const noop=()=>{}
 const s=sortie({scene:new T.Scene(),player:lightRig(bootLoad),
  npc:Array.from({length:8},(_,i)=>lightRig(npcGear[i%4])),
  createBoss:()=>lightRig({armR:'striker01'}),notice:noop,number:noop,sound:noop,
  bag:[],saveBag:()=>true,strategic:true,operations:true,seed:1})
 assert(s.travel(1))
 const m=s.mission,p=s.me.position,dt=1/24
 let entry=null,exit=null
 for(let i=0;i<3600&&!m.result;i++){
  if(m.escort&&entry===null){
   assert(s.travel(m.escort.to))
   assert(!s.travel(1))
   entry=i
  }
  const t=s.target,wish=new T.Vector3()
  if(s.route&&!m.escort.left)wish.set(s.route.gate.x-p.x,0,s.route.gate.z-p.z).normalize()
  else if(t&&t.position.distanceTo(p)>20)wish.copy(t.position).sub(p).setY(0).normalize()
  const yaw=t?Math.atan2(t.position.x-p.x,t.position.z-p.z):Math.PI
  s.advance(dt,{wish,yaw,slope:0,fire:!!t,run:true,jump:false,aim:()=>t?.boxes[1]?.position.clone()||new T.Vector3()})
  if(s.takeArrival()){exit=i;break}
 }
 assert(entry!==null&&exit!==null)
 assert.equal(m.escort.left,0)
 assert(m.kills>=3)
 assert((exit-entry)*dt>=30)
 assert.equal(s.site,m.boss.site)
})
