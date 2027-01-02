import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector4} from 'three'
import {initialSave,validSave} from './cloud-data.mjs'
import {saves} from './save-keys.mjs'
import {verifyEconomy,marketKey} from './economy.mjs'
import {tuning} from './exchange.mjs'
import {rollDrop,stash} from './hunt.mjs'
import {modelIndex,factions,patrolMember} from './roster.mjs'
import {applyFinish,fittedPlates,loadPlates,plateIndex,readPlates,repaint,wear,donorFinish} from './plate-style.mjs'

function roll(slot,side,skin,boss=false){
 const values=[.58,(slot-.5)/13,.75,.5]
 return rollDrop(()=>values.shift(),boss,{side,skin})
}
function coat(kit,i){
 const value=new Vector4()
 applyFinish({material:{uniforms:{coat:{value}}}},kit,i)
 return value.toArray()
}
test('each new plate matches its patrol geometry and finish, including shared Steel pieces',async()=>{
 for(const side of ['X','Z'])for(let skin=0;skin<12;skin++){
  const troop=side==='X'?patrolMember(1+Math.floor(skin/2),skin%2):factions.Z.troops[0]
  const bag=Array.from({length:13},(_,i)=>roll(i+1,side,skin))
  const slots=Object.fromEntries(bag.map(a=>['pilot.'+a.id,a.serial]))
  const kit=Array(13).fill('#fff000'),packs=[]
  wear(kit,fittedPlates(bag,{slots}))
  await loadPlates({ensureSet:p=>packs.push(p)},kit.styles)
  assert.deepEqual(packs,[side==='X'?'infantry':2])
  for(let i=1;i<=13;i++){
   assert(bag[i-1].label.includes(troop.family||'FrameZ'))
   assert.equal(plateIndex(kit,i),modelIndex(troop,i))
   assert.deepEqual(coat(kit,i),coat(troop,i))
   assert.equal(kit[i-1],donorFinish)
  }
 }
 assert.equal(rollDrop(()=>.8,false,{side:'Z',skin:0}).source,undefined)
})
test('mixed armour survives cloud validation, repaint, removal and transfer to a different shell',()=>{
 const id='Pilot',data=initialSave(id),store={getItem:k=>data[k]??null}
 const prior={...data},owner=JSON.parse(data[saves.crew(id)])[0].id
 const helmet=roll(1,'Z',0,true),arm=roll(6,'X',0),items=[helmet,arm]
 const state={slots:{'pilot.plate-1':helmet.serial,'pilot.plate-6':arm.serial},bought:[]}
 const kit=Array(13).fill(2)
 data[stash(id,store)]=JSON.stringify(items)
 function check(){
  data[marketKey(id)]=JSON.stringify(state)
  assert(validSave(id,data)&&verifyEconomy(id,prior,data,null))
  wear(kit,readPlates(id,'pilot',store))
 }
 check()
 assert.equal(plateIndex(kit,1),14)
 assert.equal(plateIndex(kit,6),modelIndex(factions.X.troops[0],6))
 assert.equal(plateIndex(kit,7),7)
 const protection=tuning(id,'pilot',store).protection
 const draft=kit.slice()
 draft[0]='#0000ff'
 assert.deepEqual(repaint(kit,draft,state),Array(13).fill(2))
 check()
 assert.deepEqual(coat(kit,1),[0,0,1,1])
 assert.equal(tuning(id,'pilot',store).protection,protection)
 delete state.slots['pilot.plate-1']
 state.slots[owner+'.plate-1']=helmet.serial
 check()
 assert.equal(kit[0],2)
 assert.equal(plateIndex(kit,1),1)
 const other=Array(13).fill(1)
 other.shell=factions.X.troops[4]
 wear(other,readPlates(id,owner,store))
 assert.deepEqual(coat(other,1),[0,0,1,1])
 assert.equal(plateIndex(other,1),14)
 assert.equal(plateIndex(other,6),modelIndex(other.shell,6))
 const original=other.slice()
 original[0]=donorFinish
 repaint(other,original,state)
 check()
 wear(other,readPlates(id,owner,store))
 assert.deepEqual(coat(other,1),[0,0,0,0])
 assert.equal(tuning(id,'pilot',store).protection+tuning(id,owner,store).protection,protection)
})
test('unattributed, shop, invalid and other-owner items never override the factory kit',()=>{
 const t=roll(7,'X',1)
 for(const item of [{...t,source:undefined},{...t,source:'X12'},{...t,source:'X-1'},{...t,serial:'shop-12345-4-plate-7'}]){
  assert(!fittedPlates([item],{slots:{'pilot.plate-7':item.serial}}).some(Boolean))
 }
 assert(!fittedPlates([t],{slots:{'pilot.plate-6':t.serial}}).some(Boolean))
 assert(!fittedPlates([t],{slots:{'0.plate-7':t.serial}}).some(Boolean))
})
