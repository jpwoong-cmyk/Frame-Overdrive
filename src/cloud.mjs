import {readInventory,resolveUpgrade} from './upgrades.mjs'
import {saves} from './save-keys.mjs'
import {validSave} from './cloud-data.mjs'
import {page} from './pages.mjs'

const endpoint='https://fbkftuscwsghpxgeqgqk.supabase.co/functions/v1/frameoverdrive'
const key='frame.cloud.session.v1',choice='frame.cloud.mode.v1'
export const hosted=typeof location!=='undefined'&&/^https?:$/.test(location.protocol)&&!globalThis.FRAME_ASSETS
export const cloudMode=()=>hosted&&sessionStorage.getItem(choice)!=='local'
const messages={
 id:'Use up to 24 letters, numbers, spaces, dots, dashes or underscores.',
 code:'Use a unique Frame Code of 12–80 characters.',
 credentials:'Check your Frame ID and code or recovery key.',
 taken:'That Frame ID is taken. Choose another or activate it.',
 limit:'Too many attempts. Wait five minutes and try again.',
 session:'Session ended. Activate again.',conflict:'Another tab has a newer save.',
 upgrade:'Inventory changed. Reopen the Armoury and check both copies.',
 save:'Could not save this loadout.',request:'Save too large or invalid.',
 unavailable:'Cloud unavailable. Check your connection and retry.'
}
function failure(reason){return Object.assign(new Error(messages[reason]||messages.unavailable),{reason})}
export async function request(op,fields={},token){
 const body=JSON.stringify({op,...fields})
 const headers={'Content-Type':'application/json'}
 if(token)headers.Authorization='Bearer '+token
 let r,result
 try{
  r=await fetch(endpoint,{method:'POST',headers,body,credentials:'omit',cache:'no-store',
   keepalive:op==='save'&&body.length<48000,signal:AbortSignal.timeout(30000)})
  result=await r.json()
 }catch{throw failure('unavailable')}
 if(!r.ok||result.error)throw failure(result.error||'unavailable')
 return result
}
let current=null,timer,pending,notice
function persist(){sessionStorage.setItem(key,JSON.stringify(current))}
function clear(){
 clearTimeout(timer);current=null
 sessionStorage.removeItem(key);sessionStorage.removeItem(saves.active)
}
function show(error){
 if(!globalThis.document)return
 if(!notice){
  notice=document.createElement('button')
  notice.id='syncWarning';notice.setAttribute('role','alert')
  notice.style.cssText='position:fixed;top:8px;left:50%;transform:translateX(-50%);max-width:90vw;z-index:10000;padding:10px;background:#16232b;color:#ffbe8c;border:1px solid currentColor;font:600 13px Arial;cursor:pointer'
 }
 if(!error){notice.remove();return}
 const closed=['session','conflict'].includes(error.reason)
 notice.textContent=error.message+(closed?' Return to login':' Unsynced · Retry')
 notice.onclick=()=>{
  if(closed){
   if(current?.dirty&&!confirm('This tab has unsynced changes. Discard them and return to login?'))return
   clear();location.replace(page('login.html'))
  }else flush().catch(()=>{})
 }
 ;(document.querySelector('dialog[open]')||document.body).append(notice)
}
function schedule(delay){
 clearTimeout(timer)
 timer=setTimeout(()=>flush().catch(()=>{}),delay)
}
const adapter={
 getItem(k){
  if(!current)return null
  if(k===saves.pilot)return JSON.stringify({id:current.id})
  return current.data[k]??null
 },
 exchange(entries,order){
  if(pending||!current||current.dirty)throw failure('unavailable')
  const data={...current.data,...Object.fromEntries(entries)}
  if(!validSave(current.id,data)||new TextEncoder().encode(JSON.stringify(data)).length>500000)throw failure('save')
  const prior=current
  current={...current,data,sending:data,order,dirty:true}
  try{persist()}catch(e){current=prior;throw e}
  schedule(0)
 },
 setItem(k,v){
  if(!current)throw failure('session')
  if(current.data[k]===v)return
  const next={...current.data,[k]:v}
  if(!validSave(current.id,next)||new TextEncoder().encode(JSON.stringify(next)).length>500000)throw failure('save')
  const previous=current
  current={...current,data:next,dirty:true}
  try{persist()}catch(e){current=previous;throw e}
  if(k!==saves.needs(current.id))schedule(900)
  else if(!previous.dirty)schedule(60000)
 }
}
export function gameStorage(){return cloudMode()?adapter:globalThis.localStorage}
export function connect(result){
 const {id,data,revision,token}=result
 if(!token||!validSave(id,data))throw failure('save')
 current={id,data,revision,token,dirty:false}
 try{persist()}catch(e){current=null;throw e}
}
export function chooseMode(){
 if(current)return
 sessionStorage.removeItem(saves.active)
 sessionStorage.setItem(choice,cloudMode()?'local':'cloud')
 location.replace(page('login.html'))
}
export function flush(){
 if(pending)return pending
 if(!current?.dirty)return Promise.resolve()
 clearTimeout(timer)
 pending=(async()=>{
  while(current?.dirty){
   // Retry the same revision and payload after a page change or lost reply.
   current.sending??=current.data
   persist()
   const {token,sending,revision}=current
   const result=await request('save',{data:sending,revision,order:current.order},token)
   if(current?.token!==token)return
   current.dirty=current.data!==sending&&JSON.stringify(current.data)!==JSON.stringify(sending)
   current.revision=result.revision;delete current.sending;delete current.order
   persist()
  }
  show(null)
 })().catch(e=>{
  show(e)
  if(e.reason==='unavailable')schedule(15000)
  else if(e.reason==='limit')schedule(300000)
  throw e
 }).finally(()=>{pending=null})
 return pending
}
export async function restore(){
 if(!cloudMode())return false
 const stored=sessionStorage.getItem(key)
 if(!stored)return false
 try{
  current=JSON.parse(stored)
  if(!current?.token||!validSave(current.id,current.data))throw failure('session')
  await flush()
  const result=await request('load',{},current.token)
  connect({...result,token:current.token})
  return true
 }catch(e){
  if(e.reason==='session'||e.reason==='conflict'||!current?.token){
   if(current?.dirty)sessionStorage.setItem('frame.cloud.interrupted','1')
   clear();show(null);return false
  }
  // A temporary outage must never fall through to the local pilot.
  if(current?.token&&validSave(current.id,current.data)){
   if(current.dirty)show(e)
   return true
  }
  throw e
 }
}
export async function disconnect(){
 if(current){
  await flush()
  await request('logout',{},current.token)
 }
 clear()
}
if(hosted){
 const sync=()=>flush().catch(()=>{})
 window.addEventListener('online',sync)
 window.addEventListener('pagehide',sync)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)sync()})
}

export async function upgradeWeapon(id,order){
 if(!cloudMode()){
  const storage=gameStorage(),before=readInventory(id,storage)
  const result=resolveUpgrade(id,before,order)
  if(!result)throw failure('upgrade')
  const written=[]
  try{
   for(const [k,v] of Object.entries(result.patch)){storage.setItem(k,v);written.push(k)}
  }catch{
   for(const k of written.reverse())before[k]==null?storage.removeItem(k):storage.setItem(k,before[k])
   throw failure('save')
  }
  return result
 }
 await flush()
 if(current?.id!==id)throw failure('session')
 if(pending||current.dirty)throw failure('conflict')
 const {revision,token,data}=current
 pending=(async()=>{
  let result
  try{result=await request('upgrade',{revision,order},token)}
  catch(e){
   if(e.reason!=='unavailable')throw e
   // A lost reply might already have spent the spare. Check, never reroll.
   const saved=await request('load',{},token)
   if(saved.revision===revision)throw e
   if(saved.revision===revision+1){
    for(const roll of [0,.999]){
     const candidate=resolveUpgrade(id,data,order,()=>roll)
     if(candidate&&Object.entries({...data,...candidate.patch}).every(([k,v])=>saved.data[k]===v)
       &&Object.keys(data).every(k=>k in saved.data)&&Object.keys(saved.data).length===Object.keys({...data,...candidate.patch}).length){
      result={...candidate,revision:saved.revision};break
     }
    }
   }
   if(!result)throw failure('conflict')
  }
  if(current?.token!==token)throw failure('session')
  current.data={...current.data,...result.patch}
  current.revision=result.revision
  persist()
  return result
 })().catch(e=>{
  if(['session','conflict'].includes(e.reason))show(e)
  throw e
 }).finally(()=>{pending=null;if(current?.dirty)schedule(900)})
 return pending
}
