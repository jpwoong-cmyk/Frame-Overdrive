import {gameStorage} from './cloud.mjs'
import {marketKey} from './economy.mjs'
import {stash} from './hunt.mjs'
import {colour,isHex,paints,modelIndex,plateSource,zTroops} from './roster.mjs'

// Only the editor and renderer use -1. Absence of a per-copy paint means factory finish.
export const donorFinish=-1
export function fittedPlates(items,state,owner='pilot'){
 const styles=Array(13).fill(null)
 for(const item of items){
  if(item.kind!=='armour'||typeof item.serial!=='string'||!item.serial||item.serial.startsWith('shop-')||
     state.slots[owner+'.'+item.id]!==item.serial||!/^plate-([1-9]|1[0-3])$/.test(item.id))continue
  const donor=item.source==='Z'&&Number.isInteger(item.trace)?zTroops[item.trace-1]||zTroops[0]:plateSource(item.source)
  if(!donor)continue
  const v=state.platePaint?.[item.serial]
  const finish=isHex(v)||Number.isInteger(v)&&v>=0&&v<paints.length?v:donorFinish
  styles[Number(item.id.slice(6))-1]={donor,serial:item.serial,finish}
 }
 return styles
}
export function readPlates(pilot,owner,storage=gameStorage()){
 const state=pilot&&JSON.parse(storage.getItem(marketKey(pilot))||'null')
 if(!state?.slots)return Array(13).fill(null)
 return fittedPlates(JSON.parse(storage.getItem(stash(pilot,storage))||'[]'),state,owner)
}
// Keep the array identity used by sockets, poses and the live preview.
export function wear(kit,styles){
 kit.under??=kit.slice()
 kit.styles=styles
 for(let i=0;i<13;i++)kit[i]=styles[i]?.finish??kit.under[i]
}
export function repaint(kit,next,state){
 const base=kit.under.slice()
 for(let i=0;i<13;i++){
  const plate=kit.styles[i],v=next[i]
  if(!plate){base[i]=v;continue}
  if(v===donorFinish){if(state.platePaint)delete state.platePaint[plate.serial]}
  else (state.platePaint??={})[plate.serial]=v
 }
 return base
}
export function plateIndex(kit,slot){
 return modelIndex(kit.styles?.[slot-1]?.donor||kit.shell||kit,slot)
}
export async function loadPlates(studio,styles,shell){
 const packs=new Set()
 for(let i=0;i<13;i++){
  const donor=styles[i]?.donor||shell
  if(donor&&modelIndex(donor,i+1)!==i+1)packs.add(donor.set===2?2:'infantry')
 }
 await Promise.all([...packs].map(id=>studio.ensureSet(id)))
}
export function applyFinish(part,kit,slot){
 const {zTrace}=part.material.uniforms
 const shell=kit.styles?.[slot-1]?.donor||kit.shell||kit
 if(zTrace)zTrace.value=shell.set===2?shell.trace||1:0
 const u=part.material.uniforms.coat.value
 const plate=kit.styles?.[slot-1],v=kit[slot-1]
 let tint=kit.color
 if(plate&&v===donorFinish)tint=plate.donor.color
 if(!plate&&v===1)tint=kit.shell?.color
 // Default shells use their own materials. Explicit paint also works on
 // converted FrameX companions when the slot has no recovered plate.
 const baked=!plate&&kit.shell?.set===2
 if(!tint&&(!v||v===donorFinish||v===1&&!plate||baked)){u.set(0,0,0,0);return}
 const n=parseInt((tint||colour(v)).slice(1),16)
 u.set((n>>16)/255,((n>>8)&255)/255,(n&255)/255,tint?2:1)
}
