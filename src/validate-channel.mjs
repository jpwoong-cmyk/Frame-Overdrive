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

import {contacts} from './contacts.mjs'
import {dealers} from './exchange.mjs'
import {answer,fallback,readout} from './vendor-dialogue.mjs'

test('All 12 remote calls have a distinct voice, story, workshop and prompt grounded in real stock',()=>{
 assert.deepEqual(Object.keys(contacts).sort(),dealers.map(d=>d.name).sort())
 for(const key of ['persona','pitch','hello','division','idle','bought','sold']){
  assert.equal(new Set(dealers.map(d=>contacts[d.name][key])).size,12,key)
 }
 for(const question of ['Tell me a story','Tell me a joke']){
  assert.equal(new Set(dealers.map(d=>fallback(d,question))).size,12)
 }
 for(const v of dealers){
  const state={slots:{},bought:[]},data=readout(v,{armR:'striker01'},state,120,{})
  const ask=q=>answer(v,q,data).text
  const pick=contacts[v.name].pick||'Colossus'
  assert(v.stock.some(t=>t.label===pick))
  assert(ask('My loadout'))
  assert.equal(ask('Tell me a story'),null)
  assert.match(ask('How much OD do I have?'),/120/)
  for(const item of data.listings){
   const reply=ask(item.label+' stats')
   assert(reply.includes(item.label),reply)
   assert.doesNotMatch(reply,/NaN|undefined|Infinity/)
   assert(ask('Price of '+item.label+'?').includes(price(item.id)+' OD'),item.label)
   state.bought.push(item.serial)
  }
  const sold=readout(v,{},state,0,{})
  assert.match(answer(v,'What do you sell?',sold).text,/midnight/i)
 }
})

test('Switching vendors keeps dialogue local to each channel',async()=>{
 const sent=[],worker={postMessage:m=>sent.push(m),terminate(){}}
 const c=createCore({storage:null,supported:()=>true,workerFactory:()=>worker})
 c.start('compact');worker.onmessage({data:{type:'ready'}})
 const signal=new AbortController()
 const one=c.converse('Hello',[],signal.signal,'Bastion')
 const prev=sent.at(-1)
 assert.equal(prev.vendor,'Bastion')
 signal.abort()
 assert.equal(await one,null)
 const two=c.converse('Hi',[],undefined,'Mirage')
 const next=sent.at(-1)
 assert.equal(next.vendor,'Mirage')
 assert.deepEqual(next.history,[])
 worker.onmessage({data:{type:'reply',id:prev.id,text:'Late reply'}})
 worker.onmessage({data:{type:'reply',id:next.id,text:'General supply'}})
 assert.equal(await two,'General supply')
 c.stop()
})

test('Stock, equipment and recommendations match the current pilot',()=>{
 const v=dealers.find(d=>d.name==='Carapace')
 const data=readout(v,{},{slots:{'pilot.plate-5':'one','1.plate-6':'two'},bought:[]},25,{})
 assert.deepEqual(data.load,['Torso'])
 const ask=q=>answer(v,q,data).text
 assert.match(ask('What can I afford?'),/Right shoulder/)
 assert.doesNotMatch(ask('What can I afford?'),/Torso/)
 assert.match(ask('Who sells Hail?'),/Requiem/)
 assert.match(ask('Can I buy Torso?'),/another 5 OD/)
})
