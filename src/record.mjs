import {marketKey} from './economy.mjs'

// The existing per-pilot inventory snapshot travels with both local and cloud saves.
function inventory(id,storage){
 return JSON.parse(storage.getItem(marketKey(id))||'{"slots":{},"bought":[]}')
}
export function validRecord(r){
 return !!r&&['wins','losses','streak'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0)&&r.streak<=r.wins
}
function readRecord({record:r}){
 return validRecord(r)?r:{wins:0,losses:0,streak:0}
}
export function recordFor(id,storage){return readRecord(inventory(id,storage))}
export function recordResult(id,status,storage){
 if(!id||!['victory','disabled','defeat','timeout','escaped'].includes(status))return
 const data=inventory(id,storage),r=readRecord(data)
 if(status==='victory'){r.wins++;r.streak++}
 else{r.losses++;r.streak=0}
 data.record=r
 storage.setItem(marketKey(id),JSON.stringify(data))
}
