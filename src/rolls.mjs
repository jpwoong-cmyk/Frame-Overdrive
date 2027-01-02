import {factor,level} from './upgrades.mjs'
// A copy's serial seeds its roll. Never read multipliers directly from a save.
export const rarity=['Basic','Intermediate','Rare']
export function stamp(item,boss=false,random=Math.random){
 const tier=(boss?1:0)+(random()<.25?1:0)
 return {...item,tier,serial:crypto.randomUUID()}
}
export function bonus(t){
 if(!t?.serial)return {}
 let seed=2166136261
 for(const c of t.serial)seed=Math.imul(seed^c.charCodeAt(0),16777619)
 const draw=n=>Math.floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n)
 const keys=t.kind==='armour'?['protection','protection','protection']:
 ['speed','damp','jump'].includes(t.id)?['mobility','mobility','mobility']:
 ['technician01','boulder01'].includes(t.id)?['capacity','capacity','capacity']:
 ['reactor','impact'].includes(t.id)?['power','rate','velocity']:['power','rate','range']
 const out={}
 for(let i=0;i<=t.tier&&i<3;i++){
  const key=keys.splice(draw(keys.length),1)[0]
  out[key]=(out[key]||0)+(key==='protection'?1+draw(2):5+draw(11))
 }
 return out
}
export const details=t=>rarity[t.tier||0]+' · '+(Object.entries(bonus(t)).map(([k,n])=>'+'+n+(k==='protection'?' HP reduction':'% '+(k==='rate'?'fire rate':k))).join(' · ')||'Standard')
export function calibrated(spec,t){
 if(!t?.serial&&!level(t))return spec
 const b=bonus(t),out={...spec,power:(1+(b.power||0)/100)*factor(t)}
 if(['technician01','boulder01'].includes(t.id))out.capacity=Math.round(spec.capacity*(1+(b.capacity||0)/100)*factor(t))
 if(b.rate)out.period/=1+b.rate/100
 if(b.range)out.range*=1+b.range/100
 if(b.velocity)out.speed*=1+b.velocity/100
 return out
}
