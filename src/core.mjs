import {page} from './pages.mjs'
import {tiers,validChoices,coreFaults,checkCoreGPU} from './core-models.mjs'
const key='frame.core.preference.v1'
export function createCore({storage=globalThis.localStorage,workerFactory=()=>new Worker(page('core-worker.js')),now=()=>performance.now(),supported=()=>typeof Worker!=='undefined'&&globalThis.isSecureContext===true&&!!navigator.gpu}={}){
 let chat=null
 let stage="checking",retry=0,worker=null,state='standard',progress=0,active=null,seq=0,last=-Infinity,allowed=false,queue=new Map(),listeners=new Set(),tier=null,failure=null
 const pref=()=>{try{return storage?.getItem(key)||null}catch{return null}}
 const update=()=>{for(const f of listeners)f({state,progress,tier,failure})}
 function stop(next='standard',code=null){
  chat?.finish(null)
  worker?.terminate();worker=null;active=null;queue.clear();state=next;failure=code;stage="checking";retry=0;progress=0;allowed=false;update()
 }
 function fail(code){
  // Failed cores must not automatically retry on every page transition.
  if(tier&&pref()===tier)try{storage?.setItem(key,'standard')}catch{}
  stop('unavailable',Object.hasOwn(coreFaults,code)?code:'RUNTIME')
 }
 function start(choice,save=true){
  if(save)try{storage?.setItem(key,choice)}catch{}
  if(choice==='standard'){tier=null;stop();return}
  if(!Object.hasOwn(tiers,choice)||!supported()){tier=choice;fail('GPU');return}
  if(worker&&tier===choice)return
  stop();tier=choice;state='loading';update()
  try{
   const w=worker=workerFactory()
   w.onmessage=({data:m})=>{
    if(w!==worker)return
    if(m.type==='reply'&&chat?.id===m.id){chat.finish(m.text);return}
    if(m.type==='progress'){stage=m.stage||'files';retry=m.retry||0;progress=Math.max(0,Math.min(1,Number(m.progress)||0));update()}
    else if(m.type==='ready'){state='ready';progress=1;update()}
    else if(m.type==='error')fail(m.code)
    else if(m.type==='decision'&&active?.id===m.id){
     const job=active;active=null
     if(allowed&&now()-job.sent<20000&&job.choices.includes(m.choice))job.apply(m.choice)
    }
   }
   w.onerror=e=>{if(w===worker){console.warn('FrameXZ core worker:',e.message);fail('WORKER')}}
   w.postMessage({type:'load',tier:choice})
  }catch(error){console.warn('FrameXZ core startup:',error);fail('WORKER')}
 }
 // Dialogue uses the existing local worker while the hangar scheduler is paused.
 function converse(question,history,signal,vendor='Sovereign'){
  if(state!=='ready'||active||chat||signal?.aborted)return Promise.resolve(null)
  return new Promise(resolve=>{
   const id=++seq
   const finish=value=>{
    if(chat?.id!==id)return
    clearTimeout(timer);signal?.removeEventListener('abort',cancel)
    chat=null;resolve(value)
   }
   const cancel=()=>{worker?.postMessage({type:'interrupt'});finish(null)}
   const timer=setTimeout(cancel,8500)
   chat={id,finish}
   signal?.addEventListener('abort',cancel,{once:true})
   try{worker.postMessage({type:'chat',id,vendor,question:question.slice(0,180),history:history.slice(-2)})}
   catch{finish(null)}
  })
 }
 function ask(id,choices,context,apply){
  if(state!=='ready'||!validChoices(choices)||typeof apply!=='function')return false
  if(active?.key===id)return false
  if(queue.size>=16&&!queue.has(id))return false
  queue.set(id,{key:id,choices:[...choices],context,apply,at:now()});return true
 }
 function tick(ok=true){
  allowed=ok
  if(state!=='ready')return
  const time=now()
  if(active&&time-active.sent>22000){fail('TIMEOUT');return}
  if(!ok){queue.clear();if(active&&!active.cancelled){active.cancelled=true;active.apply=()=>{};worker.postMessage({type:'interrupt'})}return}
  if(active||chat||time-last<12000)return
  for(const [id,job] of queue){queue.delete(id);if(time-job.at>30000)continue
   active={...job,id:++seq,sent:time};last=time
   worker.postMessage({type:'decide',id:active.id,choices:job.choices,context:job.context});break
  }
 }
 return {start,stop,ask,tick,pref,converse,resume(){if(!worker&&Object.hasOwn(tiers,pref()))start(pref(),false)},get state(){return state},get stage(){return stage},get retry(){return retry},get progress(){return progress},get failure(){return failure},subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)},get tier(){return tier}}
}
let singleton
export function core(){return singleton??=createCore()}
export async function recommend(){
 if(globalThis.FRAME_PLAYTEST)return {tier:'standard',reason:'Offline playtest · Standard Core.'}
 if(typeof navigator==='undefined'||!navigator.gpu||!globalThis.isSecureContext)return {tier:'standard',reason:'Device core acceleration unavailable.'}
 try{
  const fault=await checkCoreGPU();if(fault)return {tier:'standard',reason:'Device does not meet the optional core requirements.'}
  const st=await navigator.storage?.estimate?.().catch(()=>null)
  const free=st?.quota!==undefined?st.quota-(st.usage||0):Infinity
  const ram=navigator.deviceMemory||0,mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)
  if(free<450e6||(ram>0&&ram<=2))return {tier:'standard',reason:'Limited device storage or memory.'}
  return {tier:!mobile&&ram>=8&&free>1.3e9?'enhanced':'compact',reason:mobile?'Mobile-friendly recommendation.':'Recommended for this device.'}
 }catch{return {tier:'standard',reason:'Core acceleration could not be checked.'}}
}
export const coreOptions=[
 {id:'standard',name:'Standard',size:'No download',desc:'Built-in tactical core. Low device load.'},
 {id:'compact',name:'Compact',size:'~300 MB',desc:'Adaptive decisions with a smaller device footprint.'},
 {id:'enhanced',name:'Enhanced',size:'~900 MB',desc:'Richer decisions for more capable devices.'}
]
export function availableCores(recommended){
 return recommended==='enhanced'?['standard','compact','enhanced']:recommended==='compact'?['standard','compact']:['standard']
}
export async function corePanel({onClose}={}){
 if(document.getElementById('frameCore'))return
 const c=core(),d=document.createElement('dialog');d.id='frameCore';d.setAttribute('aria-labelledby','coreHeading')
 d.innerHTML='<form method="dialog"><header class="core-header"><div><div class="core-brand">FRAME OVERDRIVE <span>/ FRAMEXZ CORE</span></div><h2 id="coreHeading">Select your core</h2></div><button class="core-close" value="close" aria-label="Close core selection">×</button></header><p class="core-note">Checking device compatibility…</p><fieldset class="core-choices" aria-label="Core configuration"></fieldset><div class="core-footer"><div class="core-information"><p class="core-state" role="status"></p><progress max="1" value="0" hidden aria-label="Core installation progress"></progress><p class="core-detail">Optional downloads are stored locally. Select a core, then activate it.</p></div><div class="core-actions"><button type="button" data-standard hidden>Use standard</button><button type="button" data-load>Activate standard</button></div></div></form>'
 document.body.append(d)
 const note=d.querySelector('.core-note'),heading=d.querySelector('h2'),choices=d.querySelector('.core-choices'),status=d.querySelector('.core-state'),bar=d.querySelector('progress'),load=d.querySelector('[data-load]'),standard=d.querySelector('[data-standard]'),detail=d.querySelector('.core-detail')
 let rec=null,selected='standard'
 const inputs=new Map(),labels=new Map()
 for(const option of coreOptions){
  const label=document.createElement('label');label.className='core-card';label.dataset.id=option.id
  label.innerHTML='<input type="radio" name="tier"><span class="core-radio" aria-hidden="true"></span><span class="core-art"><img src="'+(globalThis.FRAME_PLAYTEST?'data:image/webp;base64,'+globalThis.FRAME_ASSETS[option.id+'.webp']:'art/cores/'+option.id+'.webp')+'" alt="" width="500" height="500" decoding="async"></span><span class="core-copy"><span class="core-name">'+option.name+' Core</span><span class="core-size">'+option.size+'</span><span class="core-desc">'+option.desc+'</span><span class="core-availability" aria-live="polite"></span></span>'
  const r=label.querySelector('input');r.value=option.id;r.checked=option.id===selected;r.disabled=option.id!=='standard'
  r.addEventListener('change',()=>{if(r.checked&&!r.disabled){selected=option.id;sync()}})
  inputs.set(option.id,r);labels.set(option.id,label);choices.append(label)
 }
 function sync(){
  const active=c.tier??'standard',state=c.state,progress=c.progress
  const ready=state==='ready'&&active===selected,loading=state==='loading'&&active===selected
  heading.textContent=state==='loading'?'Initialising FrameX/Z Core':'Select your core'
  const percent=Math.round(progress*100)+'%'
  const activity=c.stage==='retry'?'Retrying download · '+c.retry+'/3':c.stage==='loading'?'Loading '+active+' core · '+percent:c.stage==='files'?'Core files ready · '+percent:'Checking local core files…'
  status.textContent=state==='ready'?coreOptions.find(o=>o.id===active)?.name+' core online.':state==='loading'?activity:state==='unavailable'?'Core initialization failed · '+(c.failure||'RUNTIME'):'Standard core online.'
  status.dataset.error=String(state==='unavailable');bar.hidden=state!=='loading';if(c.stage==='checking')bar.removeAttribute('value');else bar.value=progress
  for(const o of coreOptions){
   const r=inputs.get(o.id),tag=labels.get(o.id).querySelector('.core-availability')
   const unavailable=!!rec&&!availableCores(rec.tier).includes(o.id)
   r.disabled=(!rec&&o.id!=='standard')||unavailable;r.checked=o.id===selected
   let tagState='available',tagText='Available'
   if(!rec&&o.id!=='standard'){tagState='checking';tagText='Checking device'}
   else if(unavailable){tagState='unavailable';tagText='Device limited'}
   else if(state==='ready'&&o.id===active){tagState='active';tagText='Core online'}
   else if(state==='loading'&&o.id===active){tagState='active';tagText='Initialising'}
   else if(rec?.tier===o.id){tagState='recommended';tagText='Recommended'}
   tag.dataset.state=tagState;tag.textContent=tagText
  }
  const chosen=coreOptions.find(o=>o.id===selected)
  load.disabled=loading||inputs.get(selected).disabled
  load.textContent=ready?'Continue':loading?'Initialising…':selected==='standard'?'Activate standard':state==='unavailable'&&active===selected?'Retry '+chosen.name.toLowerCase()+' core':'Prepare '+chosen.name.toLowerCase()+' core'
  standard.hidden=selected==='standard'&&state!=='loading'
  detail.textContent=loading?'Completed files are saved on this device. Interrupted files retry automatically.':state==='unavailable'?(coreFaults[c.failure]||coreFaults.RUNTIME)+' Standard core remains active.':selected==='standard'?'No additional data required.':chosen.size+' optional download. Data is cached on this device; the browser may clear it.'
 }
 const unsubscribe=c.subscribe(sync)
 function useStandard(){c.start('standard');d.close()}
 load.onclick=()=>{if(inputs.get(selected).disabled)return;if(selected==='standard'){useStandard();return}if(c.state==='ready'&&c.tier===selected){d.close();return}c.start(selected)}
 standard.onclick=useStandard
 d.addEventListener('close',()=>{unsubscribe();d.remove();onClose?.()},{once:true})
 d.showModal();sync()
 rec=await recommend();if(!d.isConnected)return
 const enabled=availableCores(rec.tier),previous=c.pref()
 selected=enabled.includes(previous)?previous:rec.tier
 note.textContent=rec.reason+' Choose any compatible core. Selecting a core does not begin a download.'
 sync()
}
if(typeof window!=='undefined'){window.addEventListener('pagehide',()=>core().stop());window.addEventListener('pageshow',e=>{if(e.persisted)core().resume()})}
