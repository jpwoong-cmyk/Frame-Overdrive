import {gameStorage} from './cloud.mjs'
import {saves} from './save-keys.mjs'
import {saveKey,readPaint,colour,isHex,paints} from './roster.mjs'

export function companionKit(pilot,id,profile,storage=gameStorage()){
 const key=saves.colours(pilot)+'.'+id
 const original=Array.from({length:13},(_,i)=>[2,3,4,8,9,12,13].includes(i+1)?profile.trim:profile.color)
 let slots
 try{slots=JSON.parse(storage.getItem(key))}catch{}
 const valid=Array.isArray(slots)&&slots.length===13&&slots.every(v=>isHex(v)||(Number.isInteger(v)&&v>=0&&v<paints.length))
 return {slots:valid?slots:original.slice(),original,save(next){storage.setItem(key,JSON.stringify(next))}}
}

export function playerKit(slots,storage=gameStorage()){
 let last=readPaint({localStorage:storage}).last
 return {slots,original:Array(13).fill(1),save(next){
  const remembered=next.map((v,i)=>v||last[i])
  storage.setItem(saveKey,JSON.stringify({outfit:next,last:remembered}))
  last=remembered
 }}
}

export function paintCrew(parts,slots){
 for(let i=1;i<parts.length;i++){
  const part=parts[i],finish=slots[i-1]
  part.visible=!!finish
  const v=part.material.uniforms.coat.value
  if(!finish||finish===1){v.set(0,0,0,0);continue}
  const n=parseInt(colour(finish).slice(1),16)
  v.set((n>>16)/255,((n>>8)&255)/255,(n&255)/255,1)
 }
}
