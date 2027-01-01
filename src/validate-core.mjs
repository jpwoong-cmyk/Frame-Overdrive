import assert from 'node:assert/strict'
import {createCore} from './core.mjs'
import {config,parseChoice} from './core-models.mjs'
const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
let time=0,worker,created=0,choice
const core=createCore({storage,supported:()=>true,now:()=>time,workerFactory:()=>{created++;return worker={messages:[],postMessage(m){this.messages.push(m)},terminate(){this.dead=true}}}})
assert.equal(core.state,'standard');assert.equal(created,0)
core.start('standard');assert.equal(created,0)
core.start('compact');assert.equal(worker.messages[0].tier,'compact')
const reply=m=>worker.onmessage({data:m})
reply({type:'ready'});assert.equal(core.state,'ready')
assert(!core.ask('invalid',['<script>'],{},()=>{}))
assert(core.ask('crew-1',['read','rest'],{},v=>choice=v))
core.tick(true);const id=worker.messages.at(-1).id
reply({type:'decision',id,choice:'delete-save'});assert.equal(choice,undefined)
time+=12001;core.ask('crew-1',['read','rest'],{},v=>choice=v);core.tick(true)
reply({type:'decision',id:worker.messages.at(-1).id,choice:'read'});assert.equal(choice,'read')
time+=12001;core.ask('crew-1',['read'],{},()=>{throw Error('stale action')});core.tick(true);const active=worker.messages.at(-1).id;core.tick(false);reply({type:'decision',id:active,choice:'read'})
core.start('standard');assert(worker.dead);assert.equal(core.state,'standard')
assert.equal(parseChoice('{"choice":"read"}',['read']),'read')
assert.equal(parseChoice('{"choice":"read","code":"evil"}',['read']),null)
assert.match(config('compact').model,/resolve\/[a-f0-9]{40}\//)
assert.match(config('enhanced').model_lib,/\/[a-f0-9]{40}\//)
console.log('Consent, no-download standard mode, pinned records, bounded scheduler, action validation, pause and cancellation passed.')


const {availableCores,coreOptions}=await import('./core.mjs')
assert.deepEqual(availableCores('standard'),['standard'])
assert.deepEqual(availableCores('compact'),['standard','compact'])
assert.deepEqual(availableCores('enhanced'),['standard','compact','enhanced'])
assert.deepEqual(coreOptions.map(o=>o.id),['standard','compact','enhanced'])
const {readFileSync}=await import('node:fs')
for(const o of coreOptions){
 const img=readFileSync(new URL('../art/cores/'+o.id+'.webp',import.meta.url))
 assert.equal(img.subarray(0,4).toString(),'RIFF')
 assert.equal(img.subarray(8,12).toString(),'WEBP')
}
const preview=readFileSync(new URL('../cores.html',import.meta.url),'utf8')
assert(preview.includes('FRAMEXZ CORE')&&preview.includes('art/cores/'))
console.log('All 3 visual cores are present and only compatible tiers can be selected.')

const {classifyCoreError,checkCoreGPU}=await import('./core-models.mjs')
assert.equal(classifyCoreError(new TypeError('Failed to fetch')),'NETWORK')
assert.equal(classifyCoreError({name:'QuotaExceededError'}),'STORAGE')
assert.equal(classifyCoreError(Error('GPU device lost')),'MEMORY')
assert.equal(classifyCoreError(Error('shader-f16 unsupported')),'LIMIT')
assert.equal(classifyCoreError(Error('unrecognised exception')),'RUNTIME')
const limits={maxBufferSize:268435456,maxStorageBufferBindingSize:134217728,maxComputeWorkgroupStorageSize:32768,maxStorageBuffersPerShaderStage:10}
const gpu=(features,l=limits)=>({requestAdapter:async()=>({features:new Set(features),limits:l})})
assert.equal(await checkCoreGPU(gpu(['shader-f16'])),null)
assert.equal(await checkCoreGPU(gpu([])),'LIMIT')
assert.equal(await checkCoreGPU(gpu(['shader-f16'],{...limits,maxBufferSize:1024})),'LIMIT')
assert.equal(await checkCoreGPU({requestAdapter:async()=>null}),'GPU')
core.start('enhanced');reply({type:'error',code:'NETWORK'})
assert.equal(core.failure,'NETWORK');assert.equal(core.state,'unavailable');assert.equal(core.pref(),'standard')
const count=created;core.resume();assert.equal(created,count)
core.start('compact');reply({type:'ready'});assert.equal(core.failure,null);assert.equal(core.state,'ready')
core.start('standard')
assert(readFileSync(new URL('./entry.html',import.meta.url),'utf8').includes('footer#state{'))
console.log('GPU requirements, bounded diagnostics, explicit retry and safe fallback passed.')
