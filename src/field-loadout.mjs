import {working} from './integrity.mjs'
import {heavyGun,isUtility} from './arm-arsenal.mjs'
import {magazines,isSelected,profiles} from './range.mjs'
import {syncUtilities} from './utility.mjs'

// Magazine size belongs to the valley. Damage, range, heat, charge, paired
// sockets, pellets and volley size all come from the garage and arena.
export const capacities={
 rattler01:60,ironfang01:40,spark01:16,ember01:8,pulse01:10,
 lumen01:40,lance01:15,breach01:8,scatterjaw01:6,arc01:14,furnace01:8,needle01:36,jackal01:24,
 hail01:2,vanguard01:2,colossus01:60,striker01:30,nova01:10,prism01:20,
 reactor:5,impact:4
}
export const bootLoad={armR:'striker01'}
export const recoveryIds=['striker01','nova01']
export function armed(load){return Object.entries(load).some(([slot,id])=>slot!=='shin'&&profiles[id]&&!isUtility(profiles[id]))}
export function fieldLoad(saved){
 // Support-only pilots need a weapon to choose a side. Leave the shelf untouched.
 const keys=Object.keys(saved).filter(k=>k!=='shin'&&saved[k])
 if(!keys.length)return {...saved,...bootLoad}
 if(keys.every(k=>isUtility(profiles[saved[k]])))return {...saved,cap:'rattler01'}
 return {...saved}
}
export function fitRight(load,id){
 if(!recoveryIds.includes(id))return false
 if(load.armL===heavyGun)delete load.armL
 load.armR=id
 return true
}
export function readSalvage(list){
 if(!Array.isArray(list))return []
 return list.filter(t=>t&&typeof t.label==='string'&&typeof t.id==='string').map(t=>{
  const id=t.id==='rattle'?'striker01':t.id==='pulse'?'nova01':null
  return t.kind==='weapon'&&id?{...t,id,label:profiles[id].name}:t
 })
}
const group=key=>key==='capL'||key==='capR'?'capPair':key==='templeL'||key==='templeR'?'templePair':key
export function setMounts(bot,gear){
 const mounts=magazines(gear.mounts())
 const old=bot.arms||[]
 bot.arms=mounts.filter(m=>!isUtility(m.spec)).map(m=>{
  const cap=capacities[m.id]
  if(!cap)throw new Error('Missing field magazine for '+m.id)
  const prev=old.find(a=>a.key===m.key&&a.id===m.id)
  // Rebuilding an outfit replaces the socket meshes. Preserve the surviving
  // emitters' heat and ammunition but never keep an old muzzle transform.
  return prev?{...prev,mesh:m.mesh}:{...m,ammo:cap,cap,reloading:0,thermalTime:bot.time}
 })
 bot.selectors=['',...new Set(bot.arms.map(m=>group(m.key)))]
 bot.modules=mounts.filter(m=>isUtility(m.spec))
 for(const [key,u] of Object.entries(bot.utilities)){
  if(!bot.modules.some(m=>m.key===key&&m.spec===u.spec))delete bot.utilities[key]
 }
 syncUtilities(bot,bot.modules)
 bot.mobility=gear.effects().mobility||1
 bot.active=0
}
export const active=bot=>bot.arms.filter(m=>working(bot,m)&&isSelected(m.key,bot.selectors[bot.active]))
