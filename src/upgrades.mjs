import {saves} from './save-keys.mjs'
import {ids,marketKey} from './economy.mjs'

export const risks=[0,0,0,0,0,5,10,15,20,25,30]
export const validLevel=n=>Number.isInteger(n)&&n>=0&&n<risks.length
export const level=t=>validLevel(t?.level)?t.level:0
export const factor=t=>1+level(t)*.05
export const effect=id=>id.startsWith('plate-')?'part durability':({speed:'sprint boost',jump:'jump boost',damp:'recoil reduction',boulder01:'guard capacity',technician01:'repair capacity'})[id]||'damage'

// Preserve the order of old, unnumbered items as new salvage is prepended.
export function copies(items,state={}){
 const old=[{id:'striker01',label:'Striker',kind:'weapon',ref:'starter',level:state.starterLevel||0,condition:100}]
 for(const t of items.slice().reverse())old.push({...t,ref:t.serial||'legacy-'+old.length})
 return old
}
export function assignments(items,state,loads){
 const slots={},taken=new Set(),todo=[]
 for(const [owner,load] of Object.entries(loads))for(const [mount,id] of Object.entries(load)){
  if(mount==='armL'&&id==='colossus01')continue
  todo.push([owner+'.'+mount,id])
 }
 for(const [slot,ref] of Object.entries(state.slots)){
  const t=items.find(v=>v.ref===ref)
  if(!t||taken.has(ref))continue
  if(t.kind==='armour'?/^(pilot|[0-9]+)\./.test(slot)&&slot.split('.')[1]===t.id:todo.some(([k,id])=>slot===k&&id===t.id)){
   slots[slot]=ref;taken.add(ref)
  }
 }
 for(const [slot,id] of todo)if(!slots[slot]){
  const t=items.find(v=>v.id===id&&!taken.has(v.ref))
  if(t){slots[slot]=t.ref;taken.add(t.ref)}
 }
 return slots
}

const gearKey=(id,owner)=>owner==='pilot'?saves.gear:saves.fittings(id)+'.'+owner
const bagKey=id=>saves.hunt(id)+'.salvage'
export function readInventory(id,storage){
 const crew=saves.crew(id),members=JSON.parse(storage.getItem(crew)||'[]')
 return Object.fromEntries([crew,marketKey(id),bagKey(id),saves.gear,...members.map(m=>gearKey(id,m.id))]
  .map(k=>[k,storage.getItem(k)]))
}

// Resolve from the saved inventory. Neither the odds nor the outcome come from the order.
export function resolveUpgrade(id,data,order,random=Math.random){
 if(!order||data[bagKey(id)]==null)return null
 const state=JSON.parse(data[marketKey(id)]||'{"slots":{},"bought":[]}')
 const bag=JSON.parse(data[bagKey(id)]),units=copies(bag,state)
 const target=units.find(t=>t.ref===order.target),spare=units.find(t=>t.ref===order.spare)
 if(!target||!spare||target===spare||spare.ref==='starter'||target.kind!==spare.kind||
    target.kind!==(target.id.startsWith('plate-')?'armour':'weapon')||
    target.kind==='armour'&&(!target.serial||!spare.serial)||
    target.id!==spare.id||target.id!==order.id||!ids.flat().includes(target.id)||
    level(target)!==order.level||level(spare)!==order.spareLevel||level(target)>=10)return null
 const owners=['pilot',...JSON.parse(data[saves.crew(id)]||'[]').map(m=>m.id)]
 const loads=Object.fromEntries(owners.map(owner=>[owner,JSON.parse(data[gearKey(id,owner)]||'{}')]))
 const slots=assignments(units,state,loads)
 if(Object.values(slots).includes(spare.ref))return null
 const next=level(target)+1,broken=risks[next]>0&&random()<risks[next]/100
 const patch={},kept=[],refs=new Map([['starter','starter']])
 if(target.kind==='armour'&&state.platePaint){
  delete state.platePaint[spare.ref]
  if(broken)delete state.platePaint[target.ref]
 }
 if(target.ref==='starter')state.starterLevel=broken?0:next
 // Retain the original fields and re-index pre-serial references after removals.
 for(let i=1;i<units.length;i++){
  const unit=units[i],item=bag[bag.length-i]
  if(unit===spare||unit===target&&broken)continue
  kept.push(unit===target?{...item,level:next}:item)
  refs.set(unit.ref,item.serial||'legacy-'+kept.length)
 }
 state.slots={}
 for(const [slot,ref] of Object.entries(slots)){
  if(refs.has(ref)){state.slots[slot]=refs.get(ref);continue}
  // Plates only occupy market slots. Never clear a weapon when a plate breaks.
  if(target.kind==='armour')continue
  const [owner,mount]=slot.split('.'),load=loads[owner]
  delete load[mount]
  if(target.id==='colossus01')delete load.armL
  patch[gearKey(id,owner)]=JSON.stringify(load)
 }
 patch[bagKey(id)]=JSON.stringify(kept.reverse())
 patch[marketKey(id)]=JSON.stringify(state)
 return {patch,broken}
}
