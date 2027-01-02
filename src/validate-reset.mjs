import assert from 'node:assert/strict'
import {activePilot,saves,eraseOldPilots} from './save-keys.mjs'
import {readPaint} from './roster.mjs'
import {readGear} from './equipment.mjs'
import {starter,stock} from './hunt.mjs'
import {balance,payout} from './wallet.mjs'
import {createCrew} from './crew.mjs'
import {readPosts} from './posts.mjs'

const id='Pilot A',pilot=encodeURIComponent(id)
const old={
 'frame.hq.active.v1':id,'frame.hq.pilot.v1':JSON.stringify({id}),
 'frame-overdrive.equipment.v1':'{"armL":"nova01"}',
 'frame-overdrive.signature-preview.v1':JSON.stringify({outfit:Array(13).fill(0)}),
 'frame-overdrive.player-paint.v1':JSON.stringify({outfit:Array(13).fill(4),last:Array(13).fill(4)}),
 ['frame.hq.od.v1.pilot.'+id]:'93',
 ['frame.hq.crew.v1.'+pilot]:'[{"id":1,"condition":33,"post":"West relay"}]',
 ['frame.hq.paint.v1.'+pilot+'.1']:JSON.stringify(Array(13).fill(5)),
 ['frame.hq.fittings.v1.'+pilot+'.1']:'{"armR":"prism01"}',
 ['frame.core.needs.v1.'+pilot]:'{"1":{"energy":1}}',
 ['frame.hunt.v1.'+pilot]:'1',
 ['frame.hunt.v1.'+pilot+'.salvage']:'[{"kind":"weapon","id":"nova01"}]',
 'valley.salvage.v1':'[{"kind":"weapon","id":"nova01"}]',
 'frame.hq.previous-paint':'old paint',
 'frame.hq.od.v1.pilot.other':'81','frame.hunt.v1.other.salvage':'[]'
}
const keep={'frame.core.preference.v1':'enhanced','valley.graphics.v04':'{}','other.app.setting':'value','frame.hq.crew.v10.Pilot':'do not delete'}
const map=new Map(Object.entries({...old,...keep}))
const storage={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
globalThis.localStorage=storage
assert.equal(activePilot(storage,storage),null)
assert.equal(storage.getItem(saves.pilot),null)
assert.deepEqual(readPaint(globalThis).outfit,Array(13).fill(1))
assert.deepEqual(readGear(),{})
const session=new Map([['frame.hq.active.v1',id],['unrelated','keep']])
const tab={get length(){return session.size},key:i=>[...session.keys()][i],removeItem:key=>session.delete(key)}
assert.equal(eraseOldPilots(storage,tab),true)
assert.deepEqual([...session],[['unrelated','keep']])
assert.deepEqual(Object.fromEntries(map),keep)
starter(id,storage,()=>.26)
storage.setItem(saves.pilot,JSON.stringify({id}))
assert.equal(activePilot(storage,storage),null)
storage.setItem(saves.active,id)
assert.equal(activePilot(storage,storage),id)
assert.deepEqual(readGear(),{armR:'striker01'})
assert.deepEqual(stock(id).items,[])
assert.deepEqual(readPosts(id),[])
const {actors}=createCrew(id,storage)
assert.equal(actors.length,1)
assert.equal(actors[0].id,1)
assert.equal(actors[0].condition,100)
assert.deepEqual(actors[0].gear.value,{})
assert.deepEqual(actors[0].armour.slots,Array(13).fill(1))
assert.notEqual(actors[0].needs.energy,1)
assert.equal(balance(id),0)
payout(id)({status:'victory',coins:9})
starter(id,storage)
assert.equal(balance(id),9)
const after=new Map(map)
storage.setItem('frame.hq.od.v1.pilot.other','17')
assert.equal(eraseOldPilots(storage,tab),false)
assert.deepEqual(map,after)
console.log('Reset erases previous pilots and sessions, preserves device data and keeps new progress')
