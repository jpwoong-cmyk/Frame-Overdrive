import {resolveUpgrade} from '../../../src/upgrades.mjs'
import {verifyEconomy} from '../../../src/economy.mjs'
// The game has its own identity space. No project Auth users or public RPCs.
import postgres from 'npm:postgres@3.4.7'
import {initialSave,validSave,paintValid} from '../../../src/cloud-data.mjs'
const sql=postgres(Deno.env.get('SUPABASE_DB_URL'),{prepare:false,max:1,idle_timeout:12,connect_timeout:8,fetch_types:false})
const origin='https://jpwoong-cmyk.github.io'
const headers={'access-control-allow-origin':origin,'access-control-allow-methods':'POST, OPTIONS',
 'access-control-allow-headers':'content-type, authorization, apikey','cache-control':'no-store','content-type':'application/json'}
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers})
const fail=(error,status=400)=>reply({error},status)
const bytes=new TextEncoder()
const hex=buffer=>Array.from(new Uint8Array(buffer),n=>n.toString(16).padStart(2,'0')).join('')
const secret=(n=32)=>hex(crypto.getRandomValues(new Uint8Array(n)))
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',bytes.encode(s)))
async function derive(code,salt){
 const key=await crypto.subtle.importKey('raw',bytes.encode(code),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes.encode(salt),iterations:600000},key,256))
}
async function allowed(bucket,max){
 const [row]=await sql`insert into frameoverdrive.request_limits as l(bucket,hits,renew_at)
  values(${bucket},1,now()+interval '5 minutes') on conflict(bucket) do update
  set hits=case when l.renew_at<=now() then 1 else l.hits+1 end,
      renew_at=case when l.renew_at<=now() then excluded.renew_at else l.renew_at end returning hits`
 return row.hits<=max
}
async function readBody(req){
 const reader=req.body?.getReader()
 if(!reader)return null
 const decoder=new TextDecoder()
 let data='',size=0
 while(true){
  const {done,value}=await reader.read()
  if(done)break
  size+=value.length
  if(size>512000){await reader.cancel();return null}
  data+=decoder.decode(value,{stream:true})
 }
 try{return JSON.parse(data+decoder.decode())}catch{return null}
}
const profile=row=>({id:row.frame_id,revision:Number(row.revision),data:row.snapshot})
async function session(req,body){
 const token=req.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
 if(!token)return fail('session',401)
 const digest=await hash(token)
 if(body.op==='logout'){
  await sql`update frameoverdrive.pilots set session_hash=null,expires_at=null where session_hash=${digest}`
  return reply({ok:true})
 }
 const [current]=await sql`select frame_id,revision,snapshot from frameoverdrive.pilots where session_hash=${digest} and expires_at>now()`
 if(!current)return fail('session',401)
 if(body.op==='load')return reply(profile(current))
 if(body.op==='upgrade'){
  if(!await allowed('save:'+digest,180))return fail('limit',429)
  if(Number(current.revision)!==body.revision)return fail('conflict',409)
  const result=resolveUpgrade(current.frame_id,current.snapshot,body.order,
   ()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296)
  if(!result)return fail('upgrade')
  const next={...current.snapshot,...result.patch}
  if(!validSave(current.frame_id,next)||bytes.encode(JSON.stringify(next)).length>500000)return fail('save')
  // Only one attempt can spend this spare at this revision.
  const [row]=await sql`update frameoverdrive.pilots set
   snapshot=${sql.json(next)},revision=revision+1,updated_at=now()
   where session_hash=${digest} and expires_at>now() and revision=${body.revision}
   returning revision`
  return row?reply({...result,revision:Number(row.revision)}):fail('conflict',409)
 }
 if(!Number.isSafeInteger(body.revision)||!validSave(current.frame_id,body.data))return fail('save')
 if(!await allowed('save:'+digest,180))return fail('limit',429)
 if(Number(current.revision)===body.revision&&!verifyEconomy(current.frame_id,current.snapshot,body.data,body.order))return fail('save')
 // Lost responses and page transitions can send a save twice.
 const [row]=await sql`update frameoverdrive.pilots set
   snapshot=${sql.json(body.data)},revision=revision+1,updated_at=now()
   where session_hash=${digest} and expires_at>now() and revision=${body.revision}
   returning revision`
 if(row)return reply({revision:Number(row.revision)})
 const [same]=await sql`select revision from frameoverdrive.pilots where session_hash=${digest}
  and expires_at>now() and snapshot=${sql.json(body.data)}`
 return same?reply({revision:Number(same.revision)}):fail('conflict',409)
}
async function account(req,body){
 const id=typeof body.id==='string'?body.id.trim().normalize('NFC'):''
 const handle=id.toLowerCase(),code=body.code
 if(!/^[\p{L}\p{N}_. -]{1,24}$/u.test(id)||handle.length>24)return fail('id')
 if(typeof code!=='string'||code.trim().length<12||code.length>80)return fail('code')
 const ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'unknown'
 if(!await allowed('auth:'+await hash(ip),50)||!await allowed(body.op+':'+await hash(handle),10))return fail('limit',429)
 if(Math.random()<.08)await sql`delete from frameoverdrive.request_limits where renew_at<now()`
 const token=secret(),digest=await hash(token)
 if(body.op==='register'){
  if(!paintValid(body.paint))return fail('paint')
  const salt=secret(16),key=secret(16).toUpperCase()
  const verifier=await derive(code,salt),recovery=await hash(key)
  const data=initialSave(id,body.paint)
  const [row]=await sql`insert into frameoverdrive.pilots(handle,frame_id,salt,verifier,recovery_hash,session_hash,expires_at,snapshot)
    values(${handle},${id},${salt},${verifier},${recovery},${digest},now()+interval '12 hours',${sql.json(data)})
    on conflict(handle) do nothing returning frame_id,revision,snapshot`
  return row?reply({...profile(row),token,key}):fail('taken',409)
 }
 if(body.op==='recover'){
  if(typeof body.key!=='string'||!/^[a-fA-F0-9]{32}$/.test(body.key))return fail('credentials',401)
  const old=await hash(body.key.toUpperCase()),key=secret(16).toUpperCase()
  const salt=secret(16),verifier=await derive(code,salt),recovery=await hash(key)
  const [row]=await sql`update frameoverdrive.pilots set verifier=${verifier},salt=${salt},recovery_hash=${recovery},
   session_hash=null,expires_at=null where handle=${handle} and recovery_hash=${old} returning frame_id`
  return row?reply({key}):fail('credentials',401)
 }
 const [pilot]=await sql`select salt from frameoverdrive.pilots where handle=${handle}`
 const salt=pilot?.salt??secret(16),verifier=await derive(code,salt)
 // One active session per pilot. A superseded device cannot overwrite progress.
 const [row]=await sql`update frameoverdrive.pilots set session_hash=${digest},expires_at=now()+interval '12 hours'
  where handle=${handle} and salt=${salt} and verifier=${verifier} returning frame_id,revision,snapshot`
 return row?reply({...profile(row),token}):fail('credentials',401)
}
Deno.serve(async req=>{
 if(req.headers.has('origin')&&req.headers.get('origin')!==origin)return fail('origin',403)
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(req.method!=='POST')return fail('method',405)
 if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return fail('content',415)
 try{
  const body=await readBody(req)
  if(['save','load','logout','upgrade'].includes(body?.op))return await session(req,body)
  if(['register','login','recover'].includes(body?.op))return await account(req,body)
  return fail('request')
 }catch(error){
  // Never log request bodies, database URLs, codes, keys or tokens.
  console.error('Frame cloud',error?.name,String(error?.code||'').slice(0,12))
  return fail('unavailable',503)
 }
})
