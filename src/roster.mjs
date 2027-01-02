import {saves} from './save-keys.mjs'
import sets from './set-meta.json' with {type:'json'}

// Paint IDs are independent of the model pack numbers. Custom colours are stored per slot.
export const paints=['Bare','Steel','Red','Blue','Green','Gold','Violet','Graphite']
export const swatches=['#d6dce1','#8897a8','#d63838','#3778da','#32896a','#edb634','#8857be','#424b59']
export const isHex=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)
export const colour=v=>isHex(v)?v:swatches[v]
export const finishName=v=>isHex(v)?'Custom':paints[v]
export const mountKit=slots=>slots.map(x=>x?1:0)
export const saveKey=saves.paint
export function readPaint(store){
 const slots=x=>Array.isArray(x)&&x.length===13
 const valid=x=>slots(x)&&x.every(v=>isHex(v)||(Number.isInteger(v)&&v>=0&&v<paints.length))
 try{
  const saved=JSON.parse(store.localStorage.getItem(saveKey))
  if(valid(saved?.outfit)&&valid(saved.last))return {outfit:saved.outfit,last:saved.last.map(v=>v||1)}
 }catch{}
 return {outfit:Array(13).fill(1),last:Array(13).fill(1)}
}

const families=sets.slice(3)
export const traceNames=['Cyan','Amber','Jade','Crimson','Indigo','Citron']
export const traceFor=skin=>Number.isInteger(skin)&&skin>=0?1+skin%traceNames.length:1
export const zTroops=traceNames.map((name,i)=>({role:'infantry',set:2,trace:i+1,name}))
export const zBoss={role:'commander',set:2,trace:7,boss:true}
export const factions={
 X:{
  story:families.map(({name},i)=>({name,role:'story',set:i+3})),
  troops:families.map(({name,color},i)=>({family:name,role:'infantry',index:i,color}))
 },
 Z:{story:[],troops:zTroops}
}
export const shellFor=a=>a.shell==='X'?factions.X.troops[a.id%factions.X.troops.length]:a.shell==='Z'?zTroops[a.id%zTroops.length]:null
export function patrolMember(round,slot){
 return slot<2?factions.X.troops[((round-1)*2+slot)%families.length]:factions.Z.troops[0]
}
// Blender provides the caps and pauldrons. The remaining slots use fitted bodywork.
export const packedSlots=[1,6,7]
export const partsPerSuit=13
export const infantryStart=1+(sets.length-1)*13
export function modelIndex(kit,slot){
 if(!slot||Array.isArray(kit))return slot
 if(kit.set)return slot+13*(kit.set-1)
 return infantryStart+kit.index*partsPerSuit+slot-1
}

// Only regular infantry packs can supply combat salvage.
export function plateSource(source){
 if(source==='Z')return factions.Z.troops[0]
 if(typeof source==='string'&&/^X([0-9]|1[01])$/.test(source))return factions.X.troops[Number(source.slice(1))]
 return null
}
