import sets from './set-meta.json' with {type:'json'}

// Paint IDs are independent of the model pack numbers. Custom colours are stored per slot.
export const paints=['Bare','Steel','Red','Blue','Green','Gold','Violet','Graphite']
export const swatches=['#d6dce1','#8897a8','#d63838','#3778da','#32896a','#edb634','#8857be','#424b59']
export const isHex=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)
export const colour=v=>isHex(v)?v:swatches[v]
export const finishName=v=>isHex(v)?'Custom':paints[v]
export const mountKit=slots=>slots.map(x=>x?1:0)
export const saveKey='frame-overdrive.player-paint.v1'
export function readPaint(store){
 const slots=x=>Array.isArray(x)&&x.length===13
 const valid=x=>slots(x)&&x.every(v=>isHex(v)||(Number.isInteger(v)&&v>=0&&v<paints.length))
 try{
  const saved=JSON.parse(store.localStorage.getItem(saveKey))
  if(valid(saved?.outfit)&&valid(saved.last))return {outfit:saved.outfit,last:saved.last.map(v=>v||1)}
  const old=JSON.parse(store.localStorage.getItem('frame-overdrive.signature-preview.v1'))
  if(slots(old?.outfit))return {outfit:mountKit(old.outfit),last:Array(13).fill(1)}
 }catch{}
 return {outfit:Array(13).fill(1),last:Array(13).fill(1)}
}

const families=sets.slice(3)
export const factions={
 X:{
  story:families.map(({name},i)=>({name,role:'story',set:i+3})),
  troops:families.map(({name,color},i)=>({family:name,role:'infantry',index:i,color}))
 },
 Z:{story:[],troops:[{role:'infantry',set:2}]}
}
export function patrolMember(round,slot){
 return slot<2?factions.X.troops[((round-1)*2+slot)%families.length]:factions.Z.troops[0]
}
export const infantrySlots=[1,6,7]
export const infantryStart=1+(sets.length-1)*13
export function modelIndex(kit,slot){
 if(!slot||Array.isArray(kit))return slot
 if(kit.set)return slot+13*(kit.set-1)
 const i=infantrySlots.indexOf(slot)
 return i<0?slot:infantryStart+kit.index*3+i
}
