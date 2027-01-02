import {contacts} from './contacts.mjs'
import {dealers,price,market,offer} from './exchange.mjs'
import {balance} from './wallet.mjs'
import {stock} from './hunt.mjs'
import {calibrated,details} from './rolls.mjs'
import {profiles} from './range.mjs'
import {damage} from './combat.mjs'
import {facts,localReply} from './sovereign.mjs'

const labels=new Map(dealers.flatMap(v=>v.stock.map(t=>[t.id,t.label])))
const aliases={boulder01:'boulder',technician01:'technician',damp:'damper',impact:'impact','plate-1':'helmet'}
const has=(s,t)=>s.includes(' '+t.label.toLowerCase()+' ')||!!aliases[t.id]&&s.includes(' '+aliases[t.id]+' ')
export function snapshot(v,pilot,load){
 return readout(v,load,market(pilot),balance(pilot),stock(pilot)?.counts||{})
}
export function readout(v,load,state,cash,counts){
 const listings=v.stock.map(t=>{
  const item=offer(v,t)
  return {...item,cost:price(t.id),sold:state.bought.includes(item.serial)}
 })
 const mounted=Object.values(load)
 const armour=Array.from(labels.keys()).filter(k=>k.startsWith('plate-')&&state.slots['pilot.'+k])
 const fitted=[...new Set([...mounted,...armour])].filter(k=>labels.has(k))
 const names=keys=>[...new Set(keys.map(k=>labels.get(k)).filter(Boolean))]
 if(v.name==='Sovereign'){
  const listing=listings[0],today=calibrated(profiles[listing.id],listing)
  return {...today,damage:Math.round(today.damage*today.power),load:names([load.armL,load.armR]),
   owns:!!counts.colossus01,cash,cost:listing.cost,stock:!listing.sold,listings}
 }
 const zones=new Set(v.stock.filter(t=>t.kind==='weapon').map(t=>t.zone))
 const relevant=Object.entries(load).filter(([slot])=>zones.has(slot.replace(/[LR]$/,''))).map(([,k])=>k)
 for(const id of armour)if(v.stock.some(t=>t.id===id))relevant.push(id)
 return {listings,cash,load:names(relevant),fitted:names(fitted)}
}
function stats(t){
 const spec=profiles[t.id]
 if(!spec)return t.label+' · '+details(t)+'. '+(t.kind==='armour'?'Use Reinforce in the Armoury.':'Fits both forelegs as a set.')
 const a=calibrated(spec,t)
 if(a.kind==='guard')return t.label+' blocks up to '+a.absorb*100+'% automatically. Protection falls as its '+a.capacity+' durability wears down.'
 if(a.kind==='repair')return t.label+' repairs nearby allies at '+a.rate+' HP per second within '+a.range+' m. Repair capacity is '+a.capacity+'.'
 const per=a.kind==='spread'?'pellet':a.kind==='rocket'?'rocket':'hit'
 const range=a.range?', '+Number(a.range.toFixed(1))+' m':''
 return t.label+' · '+Math.round(damage[t.id]*a.power)+' damage per '+per+range+', '+Number(a.period.toFixed(3))+' s between shots. '+details(t)+'.'
}
export function answer(v,q,data,topic=''){
 const s=' '+q.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' '
 const p=contacts[v.name],{listings,load,cash}=data
 const named=listings.filter(t=>has(s,t))
 const item=named[0]||listings.find(t=>t.id===topic)||listings.find(t=>t.label===p.pick)||listings[0]
 const other=dealers.filter(d=>d!==v&&d.stock.some(t=>has(s,t)))
 const shop=/\b(cost|price|prices|buy|afford|stock|available|purchase|sell|shop|carry|sells|stats|supply)\b|how much/.test(s)
 if(!named.length&&other.length&&shop&&!/\b(speed|plasma) (of|gun|cannon)\b/.test(s)){
  const target=other[0].stock.find(t=>has(s,t))
  return {text:'Ask '+other.filter(d=>d.stock.some(t=>t.id===target.id)).map(d=>d.name).join(' or ')+' about '+target.label+'. You can switch vendors in the stock list.',topic:''}
 }
 if(v.name==='Sovereign')return {text:facts(q,data,topic),topic:/gun|gatling|colossus|heavy|stats/i.test(q)?'gun':''}
 const result=(text,id=item.id)=>({text,topic:id})
 const available=listings.filter(t=>!t.sold)
 const sold='That shipment sold out. I restock at midnight UTC.'
 const prices=items=>items.map(t=>t.label+' '+t.cost+' OD').join(' · ')
 if(/discount|bargain|free gear|for free|credit|loan/.test(s))return result('Advice is free. The prices on the board stand.')
 if(/balance|how (much|many).*do i have/.test(s))return result('You have '+cash+' OD.')
 if(/sell my|can i sell|trade in|spare equipment/.test(s))return result('Take spare equipment off your Frame first. Choose Sell in the stock list. Starter gear stays with you.')
 if(/loadout|equipped|my (guns?|build|gear|weapons?|frame)|recommend|upgrade|should i|advice/.test(s)){
  const worn=load.length?'I see '+load.join(' and ')+'. ':data.fitted.length?'You’re running '+data.fitted.join(' and ')+'. ':'No fittings showing here. '
  return result(worn+p.tip)
 }
 if(/compare|difference|better|versus| vs /.test(s)||named.length>1){
  if(named.length>1&&/cost|price|how much/.test(s))return result(named.map(t=>t.sold?t.label+' sold out':prices([t])).join(' · '))
  if(named.length>1)return result(named.slice(0,2).map(t=>t.sold?t.label+' sold out.':stats(t)).join(' '))
  return result(p.tip)
 }
 if(/restock|reset|new stock/.test(s))return result('One of each listing per pilot. My stock resets at midnight UTC.')
 if(/what.*(sell|stock|carry|available|offer)|what.*have.*sale|inventory|prices|in stock|your stock|show.*stock/.test(s)&&!named.length)
  return result(available.length?prices(available)+'. Ask about any item by name.':sold,'')
 if(/price|cost|afford|how much(?! damage)|\bod\b|buy|stock|purchase|available|sold out/.test(s)){
  if(!named.length&&!topic){
   if(!available.length)return result(sold)
   const within=available.filter(t=>t.cost<=cash)
   if(/afford/.test(s))return result('You have '+cash+' OD. '+(within.length?prices(within)+'.':'My lowest price today is '+Math.min(...available.map(t=>t.cost))+' OD.'))
   return result(prices(available)+'. You have '+cash+' OD.','')
  }
  return result(item.sold?item.label+' sold out. Try again at midnight UTC.':prices([item])+'. You have '+cash+' OD. '+(cash<item.cost?'You need another '+(item.cost-cash)+' OD.':'Use Buy in the stock list when ready.'))
 }
 if(named.length||/\b(stats|damage|range|rate|capacity|durability|protection|power|bonus)\b/.test(s)||topic&&/^(tell me more|more|how does it work|what about it|how fast is it)$/.test(s.trim()))
  return result(item.sold?item.label+' sold out. I restock at midnight UTC.':stats(item))
 if(/earn|farm|boss|commander|missions?|world|victory|allies|framez|patrol|rare|loot|drop|rarity|grade/.test(s))
  return result(facts(q,data),'')
 return result(null,'')
}
export function fallback(v,q,turn=0){
 if(v.name==='Sovereign')return localReply(q,turn)
 const p=contacts[v.name],s=q.toLowerCase()
 if(/story|history|past|remember/.test(s))return p.story
 if(/joke|funny|laugh/.test(s))return p.joke
 if(/who are you|yourself|your name|\b(hello|hi|hey)\b/.test(s))return p.hello
 if(/how are you|how.*going|your day/.test(s))return p.idle
 if(/thank|bye|later/.test(s))return 'Take care out there. '+v.name+' signing off.'
 if(/armou?r|colou?r|tip|fight|help/.test(s))return p.tip
 return [p.tip,'That’s outside my department. Ask me about '+p.pick+' or ask for a story.',p.idle][turn%3]
}
