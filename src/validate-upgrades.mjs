import test from 'node:test'
import assert from 'node:assert/strict'
import {saves} from './save-keys.mjs'
import {initialSave,validSave} from './cloud-data.mjs'
import {ids,marketKey,verifyEconomy} from './economy.mjs'
import {resolveUpgrade,copies} from './upgrades.mjs'
import {applyCopies} from './exchange.mjs'
import {profiles,magazines} from './range.mjs'
import {calibrated,bonus} from './rolls.mjs'
import {upgradeWeapon} from './cloud.mjs'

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
 await assert.rejects(upgradeWeapon(id,order(a,b)))
 assert.deepEqual(d,before)
 globalThis.localStorage=storage(d)
 await upgradeWeapon(id,order(a,b))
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
 await cloud.upgradeWeapon(id,order({id:'striker01'},items[0]))
 await cloud.flush()
 assert.deepEqual(calls,['save','upgrade','load','save'])
 assert.equal(JSON.parse(snapshot[key]).starterLevel,1)
 assert.equal(snapshot[cash],'89')
 assert.deepEqual(JSON.parse(snapshot[bag]),[items[1]])
})
