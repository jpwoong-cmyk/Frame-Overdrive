import {saves} from './save-keys.mjs'
export const repairCost=25
export const repairPrice=shell=>repairCost+(shell?5:0)
export function price(id){
 if(id.startsWith('plate-'))return id==='plate-5'?30:20
 return ({colossus01:120,technician01:90,boulder01:75,striker01:40,nova01:65,hail01:80,vanguard01:80})[id]||50
}
export const marketKey=id=>saves.hunt(id)+'.market'
export function offer(dealer,t,day=Math.floor(Date.now()/86400000)){
 return {...t,tier:0,condition:100,serial:'shop-'+day+'-'+dealer.i+'-'+t.id}
}
export const resale=t=>Math.round(price(t.id)*(.25+.1*t.tier))

// Product IDs accepted by the cloud. validate-operation checks catalogue parity.
export const ids=[
 [
  "colossus01"
 ],
 [
  "striker01",
  "nova01",
  "prism01"
 ],
 [
  "boulder01",
  "technician01"
 ],
 [
  "lumen01",
  "lance01",
  "breach01",
  "scatterjaw01",
  "arc01",
  "furnace01",
  "needle01",
  "jackal01"
 ],
 [
  "plate-5",
  "plate-6",
  "plate-7",
  "plate-8",
  "plate-9"
 ],
 [
  "rattler01",
  "ironfang01",
  "spark01",
  "ember01",
  "pulse01"
 ],
 [
  "plate-10",
  "plate-11",
  "plate-12",
  "plate-13"
 ],
 [
  "hail01",
  "vanguard01"
 ],
 [
  "speed",
  "damp",
  "jump"
 ],
 [
  "reactor",
  "impact"
 ],
 [
  "plate-1",
  "plate-2",
  "plate-3",
  "plate-4"
 ],
 [
  "striker01",
  "prism01",
  "speed",
  "plate-1"
 ]
]
// Check a purchase or sale inside the same revision as the inventory write.
export function verifyEconomy(id,previous,next,order,now=Date.now()){
 const wallet=saves.wallet(id),bag=saves.hunt(id)+'.salvage',key=marketKey(id)
 const old=JSON.parse(previous[bag]),items=JSON.parse(next[bag])
 const a=JSON.parse(previous[key]||'{"slots":{},"bought":[]}'),b=JSON.parse(next[key]||'{"slots":{},"bought":[]}')
 if((a.starterLevel??0)!==(b.starterLevel??0))return false
 const cash=Number(previous[wallet]||0),delta=Number(next[wallet]||0)-cash
 const same=(l,r)=>JSON.stringify(l)===JSON.stringify(r)
 const crew=saves.crew(id),oldCrew=JSON.parse(previous[crew]||'[]'),nextCrew=JSON.parse(next[crew]||'[]')
 const priorIds=new Set(oldCrew.map(a=>a.id))
 const shells=new Map(oldCrew.map(a=>[a.id,a.shell??null]))
 if(nextCrew.some(a=>priorIds.has(a.id)&&(a.shell??null)!==shells.get(a.id)))return false
 if(!order?.repair){
  // Legacy slots 0–3 are the original HQ crew. New IDs require a paid repair.
  if(nextCrew.some(u=>u.id>=4&&!priorIds.has(u.id)))return false
  const kept=new Set(b.chassis?.map(h=>h.serial))
  if(a.chassis?.some(h=>!kept.has(h.serial)))return false
 }
 if(order?.repair){
  const chassis=a.chassis?.find(t=>t.serial===order.repair)
  if(!chassis||!same(items,old)||delta!==-repairPrice(order.shell)||!same(a.slots,b.slots)||!same(a.bought,b.bought))return false
  const unit=nextCrew.at(-1)
  return unit?.origin===chassis.origin&&(unit.shell??null)===(order.shell??null)&&unit.id>=4&&!priorIds.has(unit.id)&&!!unit.name&&!!unit.stats&&!unit.post&&unit.reserve===true&&unit.condition===100&&same(nextCrew.slice(0,-1),oldCrew)&&
   same(b.chassis,a.chassis.filter(t=>t.serial!==order.repair))
 }
 if(!order){
  // Combat remains single-player. A victory can pay at most 100 survivors.
  if(delta<0||delta>100||!same(a.bought,b.bought))return false
  const count=items.length-old.length
  return count>=0&&same(items.slice(count),old)&&items.slice(0,count).every(t=>!t.level&&!t.serial?.startsWith('shop-'))
 }
 if(typeof order.serial!=='string'||!same(a.slots,b.slots))return false
 if(order.sell===true){
  const t=old.find(v=>v.serial===order.serial)
  return !!t&&!Object.values(a.slots).includes(t.serial)&&same(a.bought,b.bought)&&
    delta===resale(t)&&same(items,old.filter(v=>v!==t))
 }
 const t=items[0]
 if(!t||t.level||t.serial!==order.serial||!same(items.slice(1),old))return false
 const [,day,i]=t.serial.split('-')
 if(!Number.isInteger(+i)||!ids[+i]?.includes(t.id)||t.serial!=='shop-'+day+'-'+Number(i)+'-'+t.id)return false
 if(+day>Math.floor(now/86400000)+1||+day<Math.floor(now/86400000)-1)return false
 const bought=a.bought.filter(x=>x.split('-')[1]===day)
 return !bought.includes(t.serial)&&same(b.bought,[...bought,t.serial])&&t.condition===100&&t.tier===0&&
   t.kind===(t.id.startsWith('plate-')?'armour':'weapon')&&cash>=price(t.id)&&delta===-price(t.id)
}
