import {radio} from './radio.mjs'
import {facts,localReply,cleanReply} from './sovereign.mjs'
import {core} from './core.mjs'
import {workshop} from './transmission.mjs'
import {price,offer,market} from './exchange.mjs'
import {calibrated} from './rolls.mjs'
import {stock} from './hunt.mjs'
import {balance} from './wallet.mjs'
import {armGrade01} from './arm-arsenal.mjs'

export function contact(hud,pilot,player,v,studio,reduced,hangUp){
 const el=document.createElement('div')
 el.id='vendorCall';el.setAttribute('aria-label','Sovereign transmission')
 el.innerHTML=`
 <div class="video">
  <div class="signal"><span>Connecting</span><div><button class="mute">Sound on</button><button class="hang">End call</button></div></div>
  <div class="identity"><small>FRAMEX &nbsp; / &nbsp; HEAVY WEAPONS</small><h2>Sovereign</h2></div>
 </div>
 <div class="channel">
  <div class="lineTitle"><span>Link established</span><button class="stock">Stock &nbsp; ›</button></div>
  <div class="transcript" role="log" aria-label="Conversation" aria-live="polite"></div>
  <div class="suggest"><button>My loadout</button><button>Colossus stats</button><button>Tell me a story</button></div>
  <form><input type="text" maxlength="180" aria-label="Message Sovereign" placeholder="Message Sovereign…" autocomplete="off" required><button>Send</button></form>
 </div>`
 hud.append(el);hud.classList.add('transmitting')
 const pick=s=>el.querySelector(s),video=pick('.video'),log=pick('.transcript'),input=pick('input'),form=pick('form')
 const life=new AbortController(),voice=radio(),brain=core()
 const spec=armGrade01.colossus01
 const status=pick('.lineTitle span'),signal=pick('.signal span')
 let paint,started=performance.now(),spoken=0,end=0,turn=0,topic='',history=[],lastActivity=started,ready=false
 let request=null,greeted=false,teased=false
 let rect=video.getBoundingClientRect()
 const measure=()=>{
  rect=video.getBoundingClientRect()
  log.scrollTop=log.scrollHeight
 }
 const viewport=window.visualViewport
 function size(){
  el.style.height=viewport.height+'px'
  el.style.top=viewport.offsetTop+'px'
  measure()
 }
 if(viewport){
  size()
  for(const ev of ['scroll','resize'])viewport.addEventListener(ev,size,{signal:life.signal})
 }
 if(getComputedStyle(hud.querySelector('#fitPanel')).display==='none')pick('.hang').focus({preventScroll:true})
 const observer=new ResizeObserver(measure);observer.observe(video)
 voice.unlock()
 function snapshot(){
  const load=[...new Set([player.value.armL,player.value.armR].map(k=>armGrade01[k]?.name).filter(Boolean))]
  const listing=offer(v,v.stock[0]),today=calibrated(spec,listing)
  return {...today,damage:Math.round(today.damage*today.power),load,owns:!!stock(pilot)?.counts.colossus01,cash:balance(pilot),cost:price('colossus01'),
   stock:!market(pilot).bought.includes(listing.serial)}
 }
 function line(text,mine=false){
  const p=document.createElement('p')
  p.textContent=text;p.className=mine?'pilotLine':'vendorLine'
  p.setAttribute('aria-label',(mine?'You. ':'Sovereign. ')+text)
  log.append(p);if(log.children.length>24)log.firstChild.remove()
  log.scrollTop=log.scrollHeight
 }
 function say(text,source='Standard'){
  if(life.signal.aborted)return
  lastActivity=spoken=performance.now();end=spoken+Math.min(3600,text.length*26)
  status.textContent='Sovereign  /  '+source
  line(text);voice.speak(text)
 }
 function greet(){
  if(greeted||life.signal.aborted)return
  greeted=true
  const data=snapshot()
  say(data.owns?'Back already, pilot? Tell me you’ve given that Colossus a proper workout.':
   'Stand tall, pilot. I’m Sovereign. You’ve reached the heavy weapons bench. What are you taking into battle?')
 }
 const timer=setTimeout(greet,reduced.matches?0:780)
 workshop(studio,v,life.signal).then(draw=>{
  if(!draw)return
  started=performance.now();paint=draw;ready=true
  signal.textContent='Live  /  FX 01'
  video.classList.add('linked')
 }).catch(()=>{
  if(life.signal.aborted)return
  signal.textContent='Audio only';video.classList.add('failed')
 })
 function waiting(on){
  for(const b of el.querySelectorAll('form button,.suggest button'))b.disabled=on
  form.setAttribute('aria-busy',String(on))
 }
 async function send(q){
  q=q.trim().slice(0,180)
  if(!q||request)return
  voice.unlock();voice.stop();greeted=true
  line(q,true);input.value=''
  request=new AbortController()
  const job=request
  waiting(true);status.textContent='Sovereign  /  Receiving…'
  let text=facts(q,snapshot(),topic),source='Standard'
  if(/gun|gatling|colossus|heavy|stats/i.test(q))topic='gun'
  else topic=''
  if(!text&&brain.state==='ready'){
   const tier=brain.tier
   try{text=cleanReply(await brain.converse(q,history,job.signal))}catch{}
   if(text)source=tier==='enhanced'?'Enhanced':'Compact'
  }else if(!reduced.matches)await new Promise(done=>setTimeout(done,300))
  if(job.signal.aborted||life.signal.aborted)return
  if(!text)text=localReply(q,turn++)
  request=null;waiting(false);history=[q,text]
  say(text,source)
 }
 form.onsubmit=e=>{e.preventDefault();send(input.value)}
 for(const b of el.querySelectorAll('.suggest button'))b.onclick=()=>send(b.textContent)
 pick('.mute').onclick=e=>{
  const off=voice.toggle()
  e.currentTarget.textContent=off?'Sound off':'Sound on'
  if(!off)voice.speak('Online')
 }
 pick('.hang').onclick=hangUp
 pick('.stock').onclick=()=>{
  hud.classList.add('stockOpen')
  hud.querySelector('#fitPanel select')?.focus({preventScroll:true})
 }
 return {
  react(sale,item){
   if(life.signal.aborted)return
   greeted=true;request?.abort();request=null;waiting(false)
   say(sale?'A fair trade. I’ll find a good home for that '+item.label+'.':
    'Now that’s a weapon worthy of a warrior. Free both arms in the Armoury to fit it. Try to stay upright.')
  },
  render(){
   const now=performance.now()
   if(!teased&&greeted&&!request&&!document.hidden&&now-lastActivity>48000&&!input.value&&!hud.classList.contains('stockOpen')){
    teased=true;say('Are you choosing a weapon, pilot, or admiring my armour?')
   }
   if(!ready||!rect.width||!rect.height||document.hidden)return
   const power=now<end&&!reduced.matches ? .55+.45*Math.sin((now-spoken)*.028) : 0
   paint(rect,(now-started)/1000,power,reduced.matches)
  },
  close(){
   clearTimeout(timer);request?.abort();life.abort();observer.disconnect();voice.dispose()
   el.remove();hud.classList.remove('transmitting','stockOpen')
  }
 }
}
