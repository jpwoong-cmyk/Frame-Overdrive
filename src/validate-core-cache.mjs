import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createCoreCache} from './core-cache.mjs'
import {config,classifyCoreError} from './core-models.mjs'
const record=config('enhanced'),root=record.model,manifest=root+'tensor-cache.json'
const entries=Array.from({length:8},(_,i)=>({dataPath:'params_shard_'+i+'.bin',nbytes:4}))
const keys=entries.map(r=>root+r.dataPath)
const db=new Map(),old=new Map([[keys[0],'abcd'],[keys[1],'x']])
const store={get:k=>db.get(k),put:(k,v)=>db.set(k,v),remove:k=>db.delete(k),keys:()=>db.keys()}
const legacy={match:k=>old.has(k)?new Response(old.get(k)):undefined,open:()=>({delete:k=>{assert(db.has(k));old.delete(k)}})}
let simultaneous=0,peak=0,events=[],counts=new Map()
async function request(url,options){
 assert.equal(options.cache,'no-store')
 const count=(counts.get(url)||0)+1
 counts.set(url,count)
 simultaneous++;peak=Math.max(peak,simultaneous)
 await new Promise(r=>setTimeout(r,3))
 simultaneous--
 if(url===manifest)return Response.json({records:entries})
 if(url===keys[2]&&count===1)return new Response('ab')
 if(url===keys[3]&&count===1)throw new DOMException('Cache.add() encountered a network error','NetworkError')
 if(url===keys[4]&&count===1)return new Response('fail',{status:503})
 if(url===keys[5]&&count===1)return new Response(new ReadableStream({start(c){c.error(Error('body interrupted'))}}))
 return new Response('abcd')
}
const cache=()=>createCoreCache(record,e=>events.push(e),{store,request,legacy,wait:async()=>{}})
let c=cache()
assert.deepEqual((await c.fetchWithCache(manifest,'json')).records,entries)
assert.equal(await c.hasAllKeys(keys),false)
await Promise.all([...keys,keys[0]].map(k=>c.addToCache(k,'arraybuffer')))
assert.equal(peak,2);assert.equal(await c.hasAllKeys(keys),true)
assert(!counts.has(keys[0]));assert.equal(old.has(keys[0]),false)
assert.equal(counts.get(keys[1]),1)
for(const k of keys.slice(2,6))assert.equal(counts.get(k),2)
assert.equal(events.filter(e=>e.stage==='retry').length,4)
assert.equal(events.at(-1).done,32)
let before=new Map(counts)
c=cache();await c.fetchWithCache(manifest,'json')
for(const k of keys)assert.equal((await c.fetchWithCache(k,'arraybuffer')).byteLength,4)
assert.deepEqual(counts,before)
new Uint8Array(db.get(keys[6]).bytes)[0]=0
await c.fetchWithCache(keys[6],'arraybuffer')
before.set(keys[6],2);assert.deepEqual(counts,before)
db.delete(keys[7]);let tries=0
const failed=createCoreCache(record,()=>{},{store,legacy,wait:async()=>{},request:async()=>{tries++;throw Error('Disconnected')}})
await assert.rejects(failed.addToCache(keys[7]),err=>classifyCoreError(err)==='NETWORK')
assert.equal(tries,4);assert(!db.has(keys[7]))
c=cache();await c.fetchWithCache(manifest,'json')
await Promise.all(keys.map(k=>c.addToCache(k)))
before.set(keys[7],2);assert.deepEqual(counts,before)
await assert.rejects(c.addToCache('https://example.org/unknown'),/Unexpected/)
const aborted=new AbortController();aborted.abort()
await assert.rejects(c.addToCache(keys[0],'arraybuffer',aborted.signal),{name:'AbortError'})
const quota=createCoreCache(record,()=>{},{store:{...store,get:()=>null,put:()=>{throw new DOMException('Full','QuotaExceededError')}},request,legacy})
await assert.rejects(quota.addToCache(keys[0]),err=>classifyCoreError(err)==='STORAGE')
const worker=readFileSync(new URL('../core-worker.js',import.meta.url),'utf8')
assert.match(worker,/artifactCache:\w+\.frameCache/)
assert(worker.includes('frame-core-files-v1'))
console.log('Two transfers, three retries, reload, migration, truncation, corruption repair, cancellation and quota passed')
