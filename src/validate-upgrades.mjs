import test from 'node:test'
import assert from 'node:assert/strict'
import {saves} from './save-keys.mjs'
import {initialSave,validSave} from './cloud-data.mjs'
import {ids,marketKey,verifyEconomy} from './economy.mjs'
import {resolveUpgrade,copies} from './upgrades.mjs'
import {applyCopies} from './exchange.mjs'
import {profiles,magazines} from './range.mjs'
import {calibrated,bonus} from './rolls.mjs'
import {upgradeItem} from './cloud.mjs'

const id='Test',bag=saves.hunt(id)+'.salvage',key=marketKey(id),cash=saves.wallet(id)
const weapon=(id,level)=>({id,kind:'weapon',serial:crypto.randomUUID(),label:id,tier:2,condition:53,...(level===undefined?{}:{level})})
const order=(a,b)=>({target:a.serial||'starter',spare:b.serial,id:a.id,level:a.level||0,spareLevel:b.level||0})
const save=(items,state={})=>({...initialSave(id),[bag]:JSON.stringify(items),[key]:JSON.stringify({slots:{},bought:[],...state}),[cash]:'87'})
const storage=d=>({getItem:k=>d[k]??null,setItem:(k,v)=>d[k]=v,removeItem:k=>delete d[k]})
test('exact risk boundaries, no OD, fixed roll, cap and one spare on every outcome',()=>{
 for(const [level,risk] of [0,0,0,0,.05,.10,.15,.20,.25,.30].entries()){
  const a=weapon('nova01',level),b=weapon(a.id),c=weapon(a.id,2),d=save([a,b,c])
  const q=order(a,b)
  for(const roll of [0,risk]){
   const result=resolveUpgrade(id,d,q,()=>{assert.ok(risk);return roll})
   const after={...d,...result.patch}
   assert(validSave(id,after))
   assert.equal(result.broken,roll<risk)
   assert.equal(after[cash],d[cash])
   assert.deepEqual(JSON.parse(after[bag]),result.broken?[c]:[{...a,level:level+1},c])
   assert(!verifyEconomy(id,d,after))
   assert(!resolveUpgrade(id,after,q))
  }
 }
 const a=weapon('nova01',10),b=weapon(a.id)
 assert(!resolveUpgrade(id,save([a,b]),order(a,b)))
})
test('starter survives a break, additional Strikers can be destroyed',()=>{
 const spare=weapon('striker01'),other=weapon('striker01',9)
 const d=save([spare,other],{starterLevel:4}),starter=copies([],{starterLevel:4})[0]
 const result=resolveUpgrade(id,d,order(starter,spare),()=>0)
 assert.equal(JSON.parse(result.patch[key]).starterLevel,0)
 assert.deepEqual(JSON.parse(result.patch[bag]),[other])
 assert.equal(JSON.parse(result.patch[key]).slots['pilot.armR'],'starter')
 assert.equal(result.patch[saves.gear],undefined)
 const broken=resolveUpgrade(id,d,order(other,spare),()=>0)
 assert.deepEqual(JSON.parse(broken.patch[bag]),[])
 assert.equal(JSON.parse(broken.patch[key]).starterLevel,4)
 assert(!resolveUpgrade(id,d,{...order(other,spare),spare:'starter',spareLevel:4}))
})
test('equipped companion and paired arms, unbound slots, invalid materials and stale orders',()=>{
 const a=weapon('colossus01',5),b=weapon(a.id),c=weapon('nova01'),p={...weapon('plate-2'),kind:'armour'}
 const d=save([b,a,p,c],{slots:{'pilot.plate-2':p.serial}}),q=order(a,b)
 const member=JSON.parse(d[saves.crew(id)])[0],gear=saves.fittings(id)+'.'+member.id
 d[gear]=JSON.stringify({armL:a.id,armR:a.id,core:'impact'})
 assert(!resolveUpgrade(id,d,order(b,a)))
 for(const invalid of [order(a,a),order(a,c),order(a,p),{...q,level:0},{...q,spare:'missing'}])assert(!resolveUpgrade(id,d,invalid))
 const {patch}=resolveUpgrade(id,d,q,()=>0)
 assert.deepEqual(JSON.parse(patch[gear]),{core:'impact'})
 assert.deepEqual(JSON.parse(patch[key]).slots,{'pilot.armR':'starter','pilot.plate-2':p.serial})
 assert(validSave(id,{...d,...patch}))
})
test('all weapon models scale in field loadouts, both sockets and capacities included',()=>{
 for(const model of new Set(ids.flat().filter(v=>!v.startsWith('plate-')))){
  const a=weapon(model,10),legs=['speed','jump','damp'].includes(model)
  const slot=legs?'shin':model==='colossus01'?'armR':'temple'
  const data=save([a],{slots:{['pilot.'+slot]:a.serial}})
  globalThis.localStorage=storage(data)
  const gear={mounts:()=> (model==='colossus01'?['armHeavy']:['templeL','templeR']).map(key=>({id:model,key})),effects:()=>({[model]:2})}
  applyCopies(gear,id)
  if(legs){assert.equal(gear.effects()[model],3);continue}
  const spec=profiles[model]
  assert(spec,model)
  for(const m of magazines(gear.mounts())){
   if(spec.capacity)assert.equal(m.spec.capacity,Math.round(spec.capacity*(1+bonus(a).capacity/100)*1.5))
   else assert.equal(m.spec.power,calibrated(spec,{...a,level:0}).power*1.5)
  }
 }
 const data=save([],{starterLevel:6,slots:{'pilot.armR':'starter'}})
 globalThis.localStorage=storage(data)
 const gear={mounts:()=>[{key:'armR',id:'striker01'}]}
 applyCopies(gear,id)
 assert.equal(magazines(gear.mounts())[0].spec.power,1.3)
})
test('older inventories, local write rollback, forged drops and invalid levels',async()=>{
 const a=weapon('nova01'),b=weapon('nova01'),d=save([a,b]),before=structuredClone(d)
 globalThis.localStorage={...storage(d),setItem(k,v){if(k===key)throw Error('full');d[k]=v}}
 await assert.rejects(upgradeItem(id,order(a,b)))
 assert.deepEqual(d,before)
 globalThis.localStorage=storage(d)
 await upgradeItem(id,order(a,b))
 assert.equal(JSON.parse(d[bag])[0].level,1)
 assert(validSave(id,d))
 assert(!verifyEconomy(id,before,{...before,[bag]:JSON.stringify([weapon('nova01',2),a,b])}))
 assert(!verifyEconomy(id,before,{...before,[key]:JSON.stringify({slots:{},bought:[],starterLevel:7})}))
 for(const value of [-1,11,1.5,'3',null]){
  assert(!validSave(id,save([weapon('nova01',value)])))
  assert(!validSave(id,save([],{starterLevel:value})))
 }
})

test('cloud retry reads a committed result without repeating the attempt',async()=>{
 const items=[weapon('striker01'),weapon('striker01')],data=save(items)
 const tab={}
 globalThis.sessionStorage=storage(tab)
 globalThis.location=new URL('https://example.test/')
 globalThis.window=globalThis.document={addEventListener(){}}
 const cloud=await import('./cloud.mjs?testUpgrade')
 delete globalThis.document
 const calls=[]
 let snapshot=data,revision=3
 globalThis.fetch=async(url,{body})=>{
  const q=JSON.parse(body)
  calls.push(q.op)
  if(q.op==='load')return Response.json({revision,data:snapshot,id})
  assert.equal(q.revision,revision)
  if(q.op==='save'){
   assert(verifyEconomy(id,snapshot,q.data))
   snapshot=q.data
   return Response.json({revision:++revision})
  }
  assert.equal(q.op,'upgrade')
  assert(!q.data)
  const result=resolveUpgrade(id,snapshot,q.order)
  snapshot={...snapshot,...result.patch};revision++
  cloud.gameStorage().setItem(cash,'89')
  throw Error('response lost')
 }
 cloud.connect({id,data,token:'test',revision})
 cloud.gameStorage().setItem(cash,'88')
 await cloud.upgradeItem(id,order({id:'striker01'},items[0]))
 await cloud.flush()
 assert.deepEqual(calls,['save','upgrade','load','save'])
 assert.equal(JSON.parse(snapshot[key]).starterLevel,1)
 assert.equal(snapshot[cash],'89')
 assert.deepEqual(JSON.parse(snapshot[bag]),[items[1]])
})

import {fittedPlates,wear} from './plate-style.mjs'
import {full,impactPart,restorePart} from './integrity.mjs'
import {fighter,registerHit} from './combat.mjs'
import {tuning} from './exchange.mjs'
const plate=(part,level,source='X0')=>({...weapon('plate-'+part,level),kind:'armour',source})
test('all thirteen plates share the weapon risks, consume exactly one matching spare and retain donor paint',()=>{
 for(let i=1;i<=13;i++){
  for(const [n,risk] of [0,0,0,0,.05,.10,.15,.20,.25,.30].entries()){
   const a=plate(i,n),b=plate(i,1,'Z'),c=plate(i,2),gun=weapon('striker01',4)
   const slot='pilot.'+a.id
   const d=save([a,b,c,gun],{slots:{[slot]:a.serial,'pilot.armR':gun.serial},
    platePaint:{[a.serial]:'#ff1199',[b.serial]:5,[c.serial]:2}})
   const q=order(a,b)
   for(const roll of [0,risk]){
    const result=resolveUpgrade(id,d,q,()=>roll),next={...d,...result.patch}
    const state=JSON.parse(next[key]),items=JSON.parse(next[bag])
    const broken=roll<risk
    assert.equal(result.broken,broken)
    assert(validSave(id,next))
    assert(!verifyEconomy(id,d,next))
    assert.equal(state.slots[slot],broken?undefined:a.serial)
    assert.equal(state.slots['pilot.armR'],gun.serial)
    assert.equal(state.platePaint[b.serial],undefined)
    assert.equal(state.platePaint[c.serial],2)
    assert.deepEqual(items,broken?[c,gun]:[{...a,level:n+1},c,gun])
    assert.equal(next[saves.gear],d[saves.gear])
    assert.equal(next[cash],d[cash])
    const kit=Array(13).fill(7)
    wear(kit,fittedPlates(items,state))
    assert.equal(kit[i-1],broken?7:'#ff1199')
    if(!broken)assert.equal(kit.styles[i-1].serial,a.serial)
    assert(!resolveUpgrade(id,next,q))
   }
  }
 }
})
test('plate upgrades respect side, item kind, max level and all companion fittings',()=>{
 const a=plate(6,9),b=plate(6,1),wrong=plate(7,1),fake=weapon('plate-6',1)
 const d=save([a,b,wrong,fake]),owner=JSON.parse(d[saves.crew(id)])[0].id
 d[key]=JSON.stringify({slots:{[owner+'.plate-6']:a.serial},bought:[]})
 for(const q of [order(a,a),order(b,a),order(a,wrong),order(a,fake)])assert(!resolveUpgrade(id,d,q))
 const ok={...d,...resolveUpgrade(id,d,order(a,b),()=>.8).patch}
 assert.equal(tuning(id,owner,storage(ok)).plateFactors[5],1.5)
 assert.equal(tuning(id,'pilot',storage(ok)).plateFactors,undefined)
 const fail={...d,...resolveUpgrade(id,d,order(a,b),()=>0).patch}
 assert.equal(tuning(id,owner,storage(fail)).plateFactors,undefined)
 assert.equal(fail[saves.fittings(id)+'.'+owner],d[saves.fittings(id)+'.'+owner])
 a.level=10
 assert(!resolveUpgrade(id,save([a,b]),order(a,b)))
 a.level=11
 assert(!validSave(id,save([a,b])))
 assert(!verifyEconomy(id,save([]),save([b])))
})
test('part durability in World, distant squad damage, repairs and practice',()=>{
 const a=plate(5,10),d=save([a],{slots:{'pilot.plate-5':a.serial}})
 globalThis.localStorage=storage(d)
 const gear={mounts:()=>[],effects:()=>({})}
 applyCopies(gear,id)
 const bot=()=>({max:1000,parts:full(),plateFactors:gear.plateFactors})
 const ordinary=bot(),armoured=bot(),remote=bot()
 delete ordinary.plateFactors
 remote.guard={tuning:{plateFactors:gear.plateFactors}}
 delete remote.plateFactors
 for(const target of [ordinary,armoured,remote]){
  impactPart(target,4,102)
  impactPart(target,5,22)
  assert.equal(target.parts[5],90)
 }
 assert.equal(ordinary.parts[4],85)
 assert.equal(armoured.parts[4],90)
 assert.equal(remote.parts[4],90)
 restorePart(armoured,102)
 assert.equal(armoured.parts[4],100)
 const shooter=fighter(0,1),victim=fighter(0,0)
 victim.plateFactors=gear.plateFactors
 assert.equal(registerHit(shooter,victim,{id:'nova01'},{part:4}),44)
 assert.equal(registerHit(shooter,victim,{id:'nova01'},{part:5}),66)
})
