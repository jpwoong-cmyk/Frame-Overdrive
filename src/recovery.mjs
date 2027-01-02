import {moods} from './personality.mjs'
import {saves} from './save-keys.mjs'
import {marketKey,repairPrice} from './economy.mjs'
export const traits=['power','agility','durability','precision','efficiency','intelligence','compatibility']
export const label=a=>a.name||'FRAME '+String(a.id+1).padStart(2,'0')
export const validName=n=>typeof n==='string'&&/^[\p{L}\p{N} _.-]{1,20}$/u.test(n)&&n.trim()===n
export const rollChassis=(unit,rng=Math.random,player=true)=>unit.parts&&unit.hp===0&&rng()<(player ? .05 : .005)?
 {serial:crypto.randomUUID(),origin:unit.side,parts:unit.parts.slice()}:null
export function inventory(id,s){return JSON.parse(s.getItem(marketKey(id))||'{"slots":{},"bought":[]}')}
export function recover(id,s,item){
 const state=inventory(id,s)
 ;(state.chassis??=[]).push(item)
 s.setItem(marketKey(id),JSON.stringify(state))
}
export function activate(id,s,serial,name,rng=Math.random,shell=null){
 const repairCost=repairPrice(shell)
 if(shell!==null&&!['X','Z'].includes(shell))throw Error("Unknown armour")
 const state=inventory(id,s),i=state.chassis?.findIndex(t=>t.serial===serial)??-1
 const wallet=saves.wallet(id),cash=Number(s.getItem(wallet)||0)
 if(i<0||cash<repairCost||!validName(name))throw Error('Check the name and OD balance.')
 const [hull]=state.chassis.splice(i,1),roster=JSON.parse(s.getItem(saves.crew(id))||'[]')
 const next=roster.reduce((n,a)=>Math.max(n,a.id+1),state.nextId||4)
 state.nextId=next+1
 const stats=Object.fromEntries(traits.map(k=>[k,85+Math.floor(rng()*31)]))
 const a={id:next,name,shell,mood:Math.floor(rng()*moods.length),stats,origin:hull.origin,role:Math.floor(rng()*4),post:null,condition:100,reserve:true}
 roster.push(a)
 const entries=[[marketKey(id),JSON.stringify(state)],[saves.crew(id),JSON.stringify(roster)],[wallet,String(cash-repairCost)],[saves.colours(id)+'.'+next,JSON.stringify(Array(13).fill(1))]]
 if(s.exchange)s.exchange(entries,{repair:serial,shell})
 else{
  const prior=entries.map(([k])=>[k,s.getItem(k)])
  try{for(const [k,v] of entries)s.setItem(k,v)}
  catch(e){for(const [k,v] of prior)v==null?s.removeItem(k):s.setItem(k,v);throw e}
 }
 return a
}
