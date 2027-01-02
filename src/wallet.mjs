import {gameStorage} from './cloud.mjs'
import {recordResult} from './record.mjs'
import {saves} from './save-keys.mjs'
const key=saves.wallet
export function balance(id,storage=gameStorage()){
 const n=Number(storage.getItem(key(id)))
 return Number.isSafeInteger(n)&&n>=0?n:0
}
// Each visit owns one settlement, even if the results panel is opened again.
export function payout(id,storage=gameStorage()){
 let paid=false,recorded=false
 return result=>{
  if(!paid&&result?.status==='victory'){
   storage.setItem(key(id),String(balance(id,storage)+result.coins))
   paid=true
  }
  if(result&&!recorded){recordResult(id,result.status,storage);recorded=true}
  return balance(id,storage)
 }
}
