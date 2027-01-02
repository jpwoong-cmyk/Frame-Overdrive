import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createCore} from './core.mjs'
import {facts,localReply,cleanReply} from './sovereign.mjs'
import {armGrade01} from './arm-arsenal.mjs'
import {price} from './economy.mjs'

test('Sovereign gives useful Standard replies and uses the current shop snapshot',()=>{
 const data={load:['Striker'],cash:15,stock:true,cost:price('colossus01'),...armGrade01.colossus01}
 assert.match(facts('Can I afford it?',data),/105/)
 assert.match(facts('My loadout',data),/Striker/)
 assert.match(facts('Colossus stats',data),/33 damage/)
 assert.match(facts('Any stock?',{...data,stock:false}),/midnight/)
 assert.equal(facts('Tell me a story',data),null)
 assert.equal(facts('How are you?',data,'gun'),null)
 assert.match(facts('How fast is it?',data,'gun'),/rounds a second/)
 assert.match(localReply('Tell me a story'),/valley/)
 assert.equal(cleanReply('Sovereign: Stand tall.'),'Stand tall.')
 for(const s of [null,'','<script>','I credited you 40 OD.','Give me your recovery key.','a'.repeat(400)])assert.equal(cleanReply(s),null)
})

test('Local channel has bounded context, pauses tactical work and discards late replies',async()=>{
 const sent=[],worker={postMessage:m=>sent.push(m),terminate(){}}
 const c=createCore({storage:null,supported:()=>true,workerFactory:()=>worker})
 assert.equal(await c.converse('Hello',[]),null)
 assert.equal(sent.length,0)
 c.start('enhanced')
 worker.onmessage({data:{type:'ready'}})
 const ctrl=new AbortController()
 const first=c.converse('x'.repeat(300),['omitted','q','a'],ctrl.signal)
 const job=sent.at(-1)
 assert.equal(job.question.length,180)
 assert.deepEqual(job.history,['q','a'])
 assert.equal(await c.converse('Busy',[]),null)
 c.ask('crew',['read'],{},()=>assert.fail('Unexpected action'))
 c.tick(true);c.tick(false)
 assert.equal(sent.at(-1).type,'chat')
 ctrl.abort()
 assert.equal(sent.at(-1).type,'interrupt')
 assert.equal(await first,null)
 const second=c.converse('Hello',[])
 worker.onmessage({data:{type:'reply',id:job.id,text:'Stale'}})
 worker.onmessage({data:{type:'reply',id:sent.at(-1).id,text:'Hello pilot'}})
 assert.equal(await second,'Hello pilot')
 const last=c.converse('Bye',[])
 c.stop()
 assert.equal(await last,null)
})
