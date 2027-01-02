import {moods} from './personality.mjs'
import {validName,traits} from './recovery.mjs'
import {validRecord} from './record.mjs'
import {marketKey} from './economy.mjs'
import {saves} from './save-keys.mjs'
import {starter} from './starter.mjs'

export function initialSave(id,outfit){
 const data={}
 const store={getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v,removeItem:k=>delete data[k]}
 starter(id,store,Math.random,outfit)
 return data
}
export const paintValid=a=>Array.isArray(a)&&a.length===13&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=7||typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const gear=x=>object(x)&&Object.entries(x).every(([k,v])=>/^(arm[LR]|shoulder[LR]|cap|temple|core|shin)$/.test(k)&&typeof v==='string'&&/^[a-z0-9]{1,40}$/.test(v))
const member=n=>Number.isSafeInteger(n)&&n>=0
const integrity=p=>Array.isArray(p)&&p.length===13&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=100)
const condition=n=>Number.isInteger(n)&&n>=1&&n<=100
const roster=x=>Array.isArray(x)&&x.every(a=>object(a)&&member(a.id)&&condition(a.condition)&&
 (a.shell==null||a.id>=4&&['X','Z'].includes(a.shell))&&(a.mood==null||member(a.mood)&&a.mood<moods.length)&&
 (a.name==null||validName(a.name))&&(a.id<4||a.role!=null)&&(a.role==null||member(a.role)&&a.role<4)&&
 (!a.stats||traits.every(k=>Number.isInteger(a.stats[k])&&a.stats[k]>=85&&a.stats[k]<=115))&&
 (a.parts==null||integrity(a.parts))&&(a.post==null||typeof a.post==='string'&&a.post.length<=64))&&
 new Set(x.map(a=>a.id)).size===x.length&&x.filter(a=>!a.reserve&&!a.post).length<=4
const needs=x=>object(x)&&Object.entries(x).every(([k,v])=>/^[0-9]+$/.test(k)&&object(v)&&['energy','boredom','social'].every(n=>Number.isFinite(v[n])&&v[n]>=0&&v[n]<=100))
const serial=s=>typeof s==='string'&&/^(?:[0-9a-f-]{36}|shop-\d{4,7}-\d{1,2}-[a-z0-9-]{1,40})$/.test(s)
import {validLevel} from './upgrades.mjs'
const market=m=>object(m)&&(m.starterLevel===undefined||validLevel(m.starterLevel))&&(m.nextId==null||member(m.nextId)&&m.nextId>=4)&&(m.starterLost==null||typeof m.starterLost==="boolean")&&(m.chassis==null||Array.isArray(m.chassis)&&m.chassis.every(t=>object(t)&&serial(t.serial)&&['X','Z'].includes(t.origin)&&integrity(t.parts)))&&(m.record===undefined||validRecord(m.record))&&object(m.slots)&&Array.isArray(m.bought)&&m.bought.length<=64&&m.bought.every(serial)&&
 new Set(Object.values(m.slots)).size===Object.keys(m.slots).length&&Object.entries(m.slots).every(([k,v])=>
 /^(pilot|[0-9]+)\.(arm[LR]|shoulder[LR]|cap|temple|core|shin|plate-([1-9]|1[0-3]))$/.test(k)&&
 (serial(v)||v==='starter'||typeof v==='string'&&/^legacy-\d+$/.test(v)))
const bag=x=>Array.isArray(x)&&x.every(a=>object(a)&&['weapon','armour'].includes(a.kind)&&typeof a.id==='string'&&/^[a-z0-9-]{1,40}$/.test(a.id)&&typeof a.label==='string'&&a.label.length<=64&&condition(a.condition)&&
 (a.level===undefined||validLevel(a.level)&&(a.kind==='weapon'||serial(a.serial)&&/^plate-([1-9]|1[0-3])$/.test(a.id)))&&
 (a.serial===undefined?a.tier===undefined:serial(a.serial)&&[0,1,2].includes(a.tier)))&&
 new Set(x.filter(t=>t.serial).map(t=>t.serial)).size===x.filter(t=>t.serial).length

// Values follow the game's Storage interface. Never restore arbitrary browser keys.
export function validSave(id,data){
 if(!object(data))return false
 const checks=new Map([
  [saves.paint,x=>object(x)&&paintValid(x.outfit)&&paintValid(x.last)],
  [saves.gear,gear],[saves.crew(id),roster],[saves.hunt(id),x=>x===1],
  [saves.hunt(id)+'.salvage',bag]
 ])
 if([...checks.keys()].some(k=>!Object.hasOwn(data,k)))return false
 checks.set(saves.wallet(id),n=>Number.isSafeInteger(n)&&n>=0)
 checks.set(saves.needs(id),needs)
 checks.set(marketKey(id),market)
 for(const k of Object.keys(data))for(const [prefix,check] of [[saves.colours(id),paintValid],[saves.fittings(id),gear]]){
  if(k.startsWith(prefix+'.')&&/^\d+$/.test(k.slice(prefix.length+1)))checks.set(k,check)
 }
 for(let i=0;i<4;i++){
  checks.set(saves.colours(id)+'.'+i,paintValid)
  checks.set(saves.fittings(id)+'.'+i,gear)
 }
 try{return Object.entries(data).every(([k,v])=>typeof v==='string'&&checks.get(k)?.(JSON.parse(v)))}catch{return false}
}
