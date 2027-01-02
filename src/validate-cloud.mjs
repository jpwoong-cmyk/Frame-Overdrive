import {recordFor} from './record.mjs'
import assert from 'node:assert/strict'
import {saves} from './save-keys.mjs'
import {initialSave,validSave} from './cloud-data.mjs'
const id='Cloud Test',local=new Map([['frame.hq.pilot.v2','{"id":"Local"}']]),tab=new Map()
const memory=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)})
globalThis.localStorage=memory(local)
globalThis.sessionStorage=memory(tab)
globalThis.location=new URL('https://example.test/')
globalThis.window=globalThis.document={addEventListener(){},querySelector(){return null}}
const {gameStorage,connect,restore,flush,disconnect}=await import('./cloud.mjs')
delete globalThis.document
const data=initialSave(id)
assert(validSave(id,data))
assert(!validSave('Another',data))
for(const k of [saves.pilot,saves.active,'frame.core.preference.v1','other.app','__proto__'])assert(!validSave(id,{...data,[k]:'{}'}))
const {createCrew}=await import('./crew.mjs')
const {rememberGear,readGear}=await import('./equipment.mjs')
const {balance,payout}=await import('./wallet.mjs')
const {readPosts}=await import('./posts.mjs')
const {stock,stash}=await import('./hunt.mjs')
const token='test'
let server=structuredClone({id,data,revision:1}),writes=0
globalThis.fetch=async(url,{headers,body})=>{
 assert.equal(headers.Authorization,'Bearer '+token)
 assert(!body.includes('Local'))
 const q=JSON.parse(body)
 if(q.op==='save'){
  assert.equal(q.revision,server.revision)
  assert(validSave(id,q.data))
  server={id,data:q.data,revision:server.revision+1}
  writes++
  return Response.json({revision:server.revision})
 }
 return Response.json(q.op==='load'?server:{ok:true})
}
connect({...server,token})
assert.equal(balance(id),0)
assert.deepEqual(readGear(),{armR:'striker01'})
const crew=createCrew(id)
assert.equal(crew.actors.length,1)
const a=crew.actors[0]
assert.equal(crew.recruit((a.id+1)%4),undefined)
a.armour.save(Array(13).fill('#003377'))
gameStorage().setItem(stash(id),JSON.stringify([{id:'nova01',kind:'weapon',label:'Nova',condition:64}]))
assert.equal(stock(id).counts.nova01,1)
a.gear.save({armR:'nova01'})
assert(crew.assign(a,'West relay'))
rememberGear({armL:'striker01'})
payout(id)({status:'victory',coins:29})
const first=flush()
payout(id)({status:'victory',coins:3})
await first
assert.equal(writes,2)
assert.equal(await restore(),true)
assert.equal(balance(id),32)
assert.deepEqual(recordFor(id,gameStorage()),{wins:2,losses:0,streak:2})
assert.deepEqual(readGear(),{armL:'striker01'})
assert.equal(readPosts(id)[0].gear.armR,'nova01')
assert.equal(readPosts(id)[0].kit[0],'#003377')
assert.equal(stock(id).items.length,1)
assert.equal(local.size,1)
assert.equal(local.get(saves.pilot),'{"id":"Local"}')
await disconnect()
assert.equal(tab.size,0)
console.log('Cloud pilot round trip, queued saves, deployments, equipment, OD, salvage and local isolation passed')
