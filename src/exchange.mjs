import {price,marketKey,offer,resale} from './economy.mjs'
export {price,marketKey,offer,resale}
import {saves} from './save-keys.mjs'
import {gameStorage,cloudMode,flush} from './cloud.mjs'
import {stash,armourParts} from './hunt.mjs'
import {catalogue} from './equipment.mjs'
import {factions} from './roster.mjs'
import {balance} from './wallet.mjs'
import {bonus,details} from './rolls.mjs'
const all=catalogue.flatMap(([zone,,...entries])=>entries.map(([id,label])=>({id,label,zone,kind:'weapon'})))
armourParts.forEach((label,i)=>all.push({id:'plate-'+(i+1),label,kind:'armour',zone:i<4?'head':i<9?'body':'legs'}))
const zones=['heavy','arm','support','temple','body','cap','legs','shoulder','shin','core','head','general']
function group(t){
 if(t.id==='colossus01')return 'heavy'
 if(['technician01','boulder01'].includes(t.id))return 'support'
 return t.zone
}
export const dealers=factions.X.story.map((a,i)=>{
 const area=['Heavy weapons','Forearms','Support','Side head','Upper armour','Head','Lower armour','Shoulders','Forelegs','Chest','Helmet armour','General supply'][i]
 return {...a,i,area,
  stock:all.filter(t=>group(t)===zones[i]||i===11&&['striker01','plate-1','speed','prism01'].includes(t.id))}
})
export function market(id,s=gameStorage()){
 return JSON.parse(s.getItem(marketKey(id))||'{"slots":{},"bought":[]}')
}
// Preserve the order of old, unnumbered items as new salvage is prepended.
export function copies(items){
 const old=[{id:'striker01',label:'Striker',kind:'weapon',ref:'starter',condition:100}]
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
export function tuning(id,owner='pilot',s=gameStorage()){
 if(!id)return {}
 const {slots}=market(id,s),items=JSON.parse(s.getItem(stash(id,s))||'[]')
 const result={protection:0}
 for(const [slot,ref] of Object.entries(slots)){
  const [who,key]=slot.split('.')
  if(who!==String(owner))continue
  const t=items.find(v=>v.serial===ref)
  if(!t)continue
  if(t.kind==='armour')result.protection+=bonus(t).protection||0
  else result[key]=t
 }
 return result
}
export function trade(id,dealer,t,sell,s=gameStorage()){
 const state=market(id,s),key=stash(id,s),bag=JSON.parse(s.getItem(key)||'[]')
 const cash=balance(id,s)
 let due=price(t.id)
 if(sell){
  const i=bag.findIndex(v=>v.serial&&v.serial===t.serial)
  if(i<0||Object.values(state.slots).includes(t.serial))throw Error('Remove the item from its Frame first.')
  due=-resale(bag[i]);bag.splice(i,1)
  if(state.platePaint)delete state.platePaint[t.serial]
 }else{
  const product=dealer.stock.find(p=>p.id===t.id)
  if(!product||offer(dealer,product).serial!==t.serial||state.bought.includes(t.serial))throw Error('Stock changed. Reopen the vendor.')
  if(cash<due)throw Error('Insufficient OD.')
  state.bought=state.bought.filter(x=>x.split('-')[1]===t.serial.split('-')[1])
  state.bought.push(t.serial);bag.unshift(offer(dealer,product))
 }
 const entries=[[key,JSON.stringify(bag)],[marketKey(id),JSON.stringify(state)],[saves.wallet(id),String(cash-due)]]
 if(s.exchange){
  s.exchange(entries,{sell:!!sell,serial:t.serial})
  return bag
 }
 const previous=entries.map(([k])=>s.getItem(k))
 try{for(const [k,v] of entries)s.setItem(k,v)}
 catch(e){entries.forEach(([k],i)=>previous[i]==null?s.removeItem(k):s.setItem(k,previous[i]));throw e}
 return bag
}
export function applyCopies(gear,id,owner){
 const load=tuning(id,owner),mounts=gear.mounts,effects=gear.effects
 gear.mounts=()=>mounts().map(m=>{
  const key=m.key==='armHeavy'?'armR':m.key.replace(/^(cap|temple)[LR]$/,'$1')
  return {...m,copy:load[key]?.id===m.id?load[key]:null}
 })
 gear.protection=load.protection||0
 if(load.shin)gear.effects=()=>{
  const state=effects()
  state.mobility=(state.mobility||1)*(1+(bonus(load.shin).mobility||0)/100)
  return state
 }
}

// Vendors are remote contacts. No vendor NPCs are spawned.
export function showShop(box,pilot,vendors,changed,selectedVendor=()=>{}){
 const add=(tag,label,fn)=>{
  const el=document.createElement(tag);el.textContent=label
  if(fn){el.type='button';el.onclick=fn}
  box.append(el);return el
 }
 box.className='vendorStore'
 function draw(selected,message=''){
  box.replaceChildren()
  const state=market(pilot)
  add('strong',balance(pilot)+' OD · Grade 01 · Basic')
  const choice=add('select','');choice.ariaLabel='Vendor'
  for(const v of vendors){
   const o=new Option(v.name+' · '+v.area,v.i)
   choice.add(o)
  }
  const v=selected||vendors[0]
  choice.value=v?.i??''
  choice.onchange=()=>draw(dealers[Number(choice.value)])
  selectedVendor(v)
  const status=add('p',message||'Remote channel open. Purchases go straight to your Armoury.')
  status.setAttribute('role','status')
  if(!v)return
  function row(t,sell){
   const cost=sell?resale(t):price(t.id)
   const b=add('button',(sell?'Sell ':'Buy ')+t.label+' · '+cost+' OD',async()=>{
    if(sell&&!confirm('Sell '+t.label+' for '+cost+' OD?'))return
    try{
     box.inert=true
     if(cloudMode()){
      status.textContent='Syncing inventory…'
      await flush()
      if(!box.isConnected)return
     }
     const bag=trade(pilot,v,t,sell)
     changed(bag,sell,t);draw(v,(sell?'Sold ':'Bought ')+t.label)
     if(cloudMode())await flush()
    }catch(e){status.textContent=e.message}
    finally{box.inert=false}
   })
   const desc=document.createElement('small');desc.textContent=details(t);b.append(desc)
   b.disabled=!sell&&balance(pilot)<cost
  }
  add('h3','Daily stock · resets at 00:00 UTC')
  const stock=v.stock.map(t=>offer(v,t)).filter(t=>!state.bought.includes(t.serial))
  for(const t of stock)row(t,false)
  if(!stock.length)add('p','Sold out today.')
  add('h3','Sell spare equipment')
  const worn=new Set(Object.values(state.slots))
  const spares=JSON.parse(gameStorage().getItem(stash(pilot))||'[]').filter(t=>t.serial&&!worn.has(t.serial))
  for(const t of spares)row(t,true)
  if(!spares.length)add('p','No spare drops or purchases. Starter and legacy gear stay with your crew.')
 }
 draw()
}
