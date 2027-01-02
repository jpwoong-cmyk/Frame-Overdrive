import {saves} from './save-keys.mjs'
const key=saves.wallet
export function balance(id,storage=localStorage){
 const n=Number(storage.getItem(key(id)))
 return Number.isSafeInteger(n)&&n>=0?n:0
}
// Each visit owns one settlement, even if the results panel is opened again.
export function payout(id,storage=localStorage){
 let paid=false
 return result=>{
  if(!paid&&result?.status==='victory'){
   storage.setItem(key(id),String(balance(id,storage)+result.coins))
   paid=true
  }
  return balance(id,storage)
 }
}
