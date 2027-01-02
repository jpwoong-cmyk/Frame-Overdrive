import assert from 'node:assert/strict'
import {initialSave,validSave} from './cloud-data.mjs'
import {verifyEconomy} from './economy.mjs'
import {dealers,trade,offer,marketKey,market} from './exchange.mjs'
import {stock,legacyStock} from './hunt.mjs'
import {recordFor} from './record.mjs'
import {saves} from './save-keys.mjs'
import {balance,payout} from './wallet.mjs'
import {wallStock} from './tool-wall.mjs'

const id='Pilot',data=initialSave(id),s={getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v}
const check=(wins,losses,streak)=>assert.deepEqual(recordFor(id,s),{wins,losses,streak})
const wall=()=>wallStock(stock(id,s).counts).map(([key])=>key).sort()
const settle=(status,coins=0)=>{
 const before={...data},pay=payout(id,s)
 pay(null)
 pay({status,coins})
 const first={...data}
 pay({status,coins})
 assert.deepEqual(data,first)
 assert(validSave(id,data))
 assert(verifyEconomy(id,before,data))
}
data[saves.salvage]=JSON.stringify([{kind:'weapon',id:'nova01'},{kind:'armour',id:'plate-1'}])
const old=legacyStock('Old',[{armL:'colossus01'},{cap:'spark01'}],s)
assert.deepEqual(Object.keys(old).sort(),['colossus01','nova01','spark01','striker01'])
delete data[saves.salvage]
data[saves.wallet(id)]='120'
check(0,0,0)
assert.deepEqual(wall(),['striker01'])
settle('victory',20)
settle('victory',4)
check(2,0,2)
settle('withdrawn')
settle('uncommitted')
check(2,0,2)
assert.equal(balance(id,s),144)
const vendor=dealers[1],gun=offer(vendor,vendor.stock.find(t=>t.id==='nova01'))
trade(id,vendor,gun,false,s)
assert.deepEqual(wall(),['nova01','striker01'])
check(2,0,2)
settle('defeat')
check(2,1,0)
assert(market(id,s).bought.includes(gun.serial))
trade(id,vendor,gun,true,s)
assert.deepEqual(wall(),['striker01'])
check(2,1,0)
settle('victory',1)
settle('timeout')
check(3,2,0)
settle('victory',1)
settle('disabled')
check(4,3,0)
assert.deepEqual(recordFor('Other',s),{wins:0,losses:0,streak:0})
data[marketKey(id)]=JSON.stringify({...market(id,s),record:{wins:4,losses:3,streak:5}})
assert(!validSave(id,data))
console.log('HQ records, settlement, save compatibility and owned weapon refresh passed')
