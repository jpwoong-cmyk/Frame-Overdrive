// The worker owns this database. Pilot and equipment saves live elsewhere.
export function openCoreStore(){
 let pending
 async function access(mode,action){
  pending??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('frame-core-files-v1',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('files')
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
   req.onblocked=()=>reject(Error('IndexedDB blocked'))
  })
  const db=await pending
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('files',mode)
   const request=action(tx.objectStore('files'))
   tx.oncomplete=()=>resolve(request.result)
   tx.onabort=()=>reject(tx.error||Error('IndexedDB transaction aborted'))
  })
 }
 return {
  get:key=>access('readonly',s=>s.get(key)),
  put:(key,value)=>access('readwrite',s=>s.put(value,key)),
  remove:key=>access('readwrite',s=>s.delete(key)),
  keys:()=>access('readonly',s=>s.getAllKeys())
 }
}

async function fingerprint(bytes){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('.')
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
export function createCoreCache(record,report=()=>{},{
 store=openCoreStore(),request=fetch,legacy=globalThis.caches,wait=sleep,timeout=120000
}={}){
 const manifest=new URL('tensor-cache.json',record.model).href
 const sizes=new Map(),complete=new Set(),running=new Map(),queue=[]
 let slots=2,total=0,done=0
 function schedule(fn){
  return new Promise((resolve,reject)=>{
   const run=()=>{slots--;fn().then(resolve,reject).finally(()=>{slots++;queue.shift()?.()})}
   if(slots)run();else queue.push(run)
  })
 }
 function checkURL(url){
  if(url!==record.model_lib&&(!url.startsWith(record.model)||!/^([\w.-]+)$/.test(url.slice(record.model.length))))
   throw Error('Unexpected core file path')
 }
 function validate(url,bytes){
  if(!(bytes instanceof ArrayBuffer)||!bytes.byteLength||
    (sizes.has(url)&&sizes.get(url)!==bytes.byteLength))throw Error('Incomplete download')
  if(url===record.model_lib&&new DataView(bytes).getUint32(0)!==0x0061736d)throw Error('Invalid runtime download')
  if(url.endsWith('.json')){
   const data=JSON.parse(new TextDecoder().decode(bytes))
   if(url===manifest){
    if(!Array.isArray(data.records)||!data.records.length)throw Error('Invalid download manifest')
    const entries=data.records.map(r=>{
     const key=new URL(r.dataPath,record.model).href
     checkURL(key)
     if(!/^params_shard_\d+\.bin$/.test(r.dataPath)||!Number.isSafeInteger(r.nbytes)||r.nbytes<=0)throw Error('Invalid download manifest')
     return [key,r.nbytes]
    })
    sizes.clear();total=0
    for(const [key,length] of entries){sizes.set(key,length);total+=length}
   }
   return data
  }
 }
 async function readResponse(url,response,touch){
  if(response.status!==200)throw Error('Download HTTP '+response.status)
  let bytes
  // Reset the stall timeout on each chunk, including on slow mobile links.
  if(touch&&sizes.has(url)&&response.body){
   const reader=response.body.getReader(),out=new Uint8Array(sizes.get(url))
   let offset=0
   try{
    while(true){
     const chunk=await reader.read()
     if(chunk.done)break
     touch()
     if(offset+chunk.value.length>out.length)throw Error('Oversized download')
     out.set(chunk.value,offset);offset+=chunk.value.length
    }
    if(offset!==out.length)throw Error('Incomplete download')
    bytes=out.buffer
   }catch(error){await reader.cancel().catch(()=>{});throw error}
  }else bytes=await response.arrayBuffer()
  validate(url,bytes)
  return bytes
 }
 async function download(url,signal){
  for(let attempt=0;attempt<=3;attempt++){
   signal?.throwIfAborted()
   const controller=new AbortController()
   const abort=()=>controller.abort()
   signal?.addEventListener('abort',abort,{once:true})
   let timer
   const touch=()=>{clearTimeout(timer);timer=setTimeout(abort,timeout)}
   touch()
   let status
   try{
    const response=await request(url,{signal:controller.signal,credentials:'omit',cache:'no-store'})
    status=response.status
    return await readResponse(url,response,touch)
   }catch(error){
    signal?.throwIfAborted()
    if(attempt===3||(status>=400&&status<500&&![408,425,429].includes(status))){
     console.warn('FrameXZ download failed',url.split('/').pop(),status,error)
     throw Error('Network download failed for '+url.split('/').pop(),{cause:error})
    }
   }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
   report({stage:'retry',retry:attempt+1,done,total})
   await wait(1000*2**attempt)
  }
 }
 async function obtain(url,signal){
  signal?.throwIfAborted()
  const saved=await store.get(url)
  if(saved){
   try{
    validate(url,saved.bytes)
    if(await fingerprint(saved.bytes)===saved.digest)return saved.bytes
   }catch{/* Replace just this entry if it was damaged. */}
   await store.remove(url)
  }
  const cacheName=url===record.model_lib?'webllm/wasm':url.endsWith('mlc-chat-config.json')?'webllm/config':'webllm/model'
  let bytes
  try{
   const old=await legacy?.match(url,{cacheName})
   if(old)bytes=await readResponse(url,old)
  }catch{/* Legacy Cache Storage may be unavailable. */}
  const migrated=!!bytes
  bytes??=await download(url,signal)
  signal?.throwIfAborted()
  await store.put(url,{bytes,digest:await fingerprint(bytes)})
  // Remove a migrated v0.7 file only after its replacement transaction commits.
  if(migrated)try{await (await legacy.open(cacheName)).delete(url)}catch{}
  return bytes
 }
 async function load(url,signal){
  checkURL(url)
  if(!running.has(url))running.set(url,schedule(()=>obtain(url,signal)).finally(()=>running.delete(url)))
  const bytes=await running.get(url)
  if(sizes.has(url)&&!complete.has(url)){
   complete.add(url);done+=bytes.byteLength
   report({stage:'files',done,total})
  }
  return bytes
 }
 return {
  async hasAllKeys(keys){const saved=new Set(await store.keys());return keys.every(key=>saved.has(key))},
  async addToCache(url,type,signal){await load(url,signal)},
  async fetchWithCache(url,type,signal){
   const bytes=await load(url,signal)
   return type==='json'?JSON.parse(new TextDecoder().decode(bytes)):bytes
  },
  async deleteInCache(url){checkURL(url);await store.remove(url)}
 }
}
