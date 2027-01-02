import {cloudMode,hosted,gameStorage,connect,disconnect,chooseMode,request,restore} from './cloud.mjs'
import {saves,eraseOldPilots} from './save-keys.mjs'
import {starter} from './hunt.mjs'
import {core,corePanel} from './core.mjs'
import {page} from './pages.mjs'
import {waitForLandscape} from './orientation.mjs'
import {enterBase,inSession} from './base.mjs'
import {rigMotion,platePhase,onlineAt} from './awakening.mjs'
import * as T from 'three'
import {readPack} from './assets.mjs'
import setMeta from './set-meta.json'
import skeleton from './skeleton.json'
import {paintEditor} from "./paint.mjs"
import {readPlates,wear,plateIndex,applyFinish,loadPlates} from './plate-style.mjs'
import {readPaint,infantryStart,infantrySlots,factions} from './roster.mjs'
const library=[],names=Object.keys(skeleton.p),ranges=skeleton.groups
/*MODEL*/
const $=x=>document.getElementById(x),V=T.Vector3,M=T.Matrix4
async function enterScreen(reason){
 if(!['ended','skipped'].includes(reason))return
 let host=document
 try{if(parent.document.documentElement.dataset.frameHost==='game')host=parent.document}catch{}
 if(!host.fullscreenEnabled||host.fullscreenElement)return
 const expand=()=>host.documentElement.requestFullscreen({navigationUI:'hide'})
 if(navigator.userActivation?.isActive){
  try{await expand();return}catch{}
 }
 // Autoplay does not grant fullscreen permission. Offer a deliberate gesture.
 const box=document.createElement('dialog')
 box.id='screenChoice'
 box.innerHTML='<div>FRAME OVERDRIVE</div><button>Enter fullscreen</button><button class="link">Play windowed</button>'
 document.body.append(box)
 const [yes,no]=box.querySelectorAll('button')
 yes.onclick=()=>{expand().catch(()=>{});box.close()}
 no.onclick=()=>box.close()
 box.onclose=()=>box.remove()
 box.showModal()
}
window.jDeaMouseBoot?.then(enterScreen)
async function init(){
 const resetPilot=eraseOldPilots()
 const cloud=cloudMode()
 const returning=await restore()
 // Load model data during the intro. Wait for playback to finish before starting WebGL.
 await Promise.all([ensureSet(1),window.jDeaMouseBoot])
const renderer=new T.WebGLRenderer({canvas:$('scene'),antialias:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(41,1,.04,40)
scene.background=new T.Color(0x10171b)
const body=new T.Group(),bones=names.map(()=>new M()),parts=[],power={value:0}
scene.add(body)
for(let i=0;i<14;i++){
 const mat=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{visibility:{value:1},power,coat:{value:new T.Vector4()},optics:{value:new T.Vector4(0,0,0,0)},accent:{value:0},bones:{value:bones},ghost:{value:0}}})
 const obj=new T.Mesh(geometryAt(i),mat);obj.frustumCulled=false;parts.push(obj);body.add(obj)
}
const eyes=parts[0].material.uniforms.optics.value
const animateFrame=rigMotion(bones,eyes)
let shutdownFrom=null
function pose(t,kit,mini){
 if(mini){
  for(const bone of bones)bone.identity()
  eyes.setScalar(0)
 }else animateFrame(t,kit,shutdownFrom)
 for(let i=1;i<14;i++){
  const part=parts[i],v=mini?1:platePhase(i,t)
  part.visible=v>0&&!!kit[i-1]
  if(!part.visible)continue
  applyFinish(part,kit,i)
  const side=i===1||i===4||i===5?0:i%2?-1:1
  const delta=1-v
  part.position.set(side*delta*(i<4?.26:.38),delta*(i===1?.5:i<5?.17:.04),delta*(side?.17:.45))
  const u=part.material.uniforms
  u.ghost.value=delta*.7;u.visibility.value=v;part.material.transparent=v<1
  part.material.depthWrite=v===1
  u.accent.value=.23*Math.sin(v*Math.PI)
 }
}
const room=new T.Group();scene.add(room)
function tex(w,h,draw){
 const a=document.createElement('canvas');a.width=w;a.height=h;const c=a.getContext('2d');draw(c,w,h)
 const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const grain=tex(512,512,c=>{
 const data=c.createImageData(512,512)
 for(let i=0;i<data.data.length;i+=4){let n=184+Math.random()*64;data.data.set([n,n,n,255],i)}
 c.putImageData(data,0,0)
 for(let i=0;i<1200;i++){c.fillStyle='rgba(30,32,33,.085)';c.fillRect(Math.random()*512,Math.random()*512,Math.random()*3,Math.random()*37)}
})
const steel=0x47545c,edge=0x222a31,dark=0x11191d,rust=0xd26831,light=0xaab3b3
function box(x,y,z,w,h,d,col,parent=room){
 const mat=typeof col==='number'?new T.MeshStandardMaterial({color:col,map:grain,roughness:.67}):col
 const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);parent.add(o);o.position.set(x,y,z);return o
}
function print(text,x,y,z,w,h,col,parent=room){
 const t=tex(768,256,c=>{c.fillStyle=col;c.textAlign='center';c.font='900 226px Arial';c.fillText(text,384,210,750)})
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));o.position.set(x,y,z);parent.add(o)
}
const lamp=new T.MeshBasicMaterial({color:0xfff1cf})
for(let i=-4;i<=4;i++){
 box(i*1.2,2.6,-.1,1.195,5.2,.19,0x57616a)
 box(i*1.2,.62,.02,1.19,1.24,.06,0x313d45)
 box(i*1.2,1.27,.025,1.196,.043,.04,rust)
 for(let j=0;j<9;j++)box(i*1.2,-.06,j*1.2+.6,1.194,.12,1.194,0x4b5358)
}
const west=new T.Group();room.add(west)
for(const sign of [-1,1]){
 const side=sign===-1?west:room
 box(sign*4.58,2.5,4.5,.18,5,9,steel,side)
 for(let i=0;i<9;i++)box(sign*4.46,.72,i+.5,.08,1.41,.99,edge,side)
 for(let i=0;i<3;i++)box(sign*4.36,3.1+i*.14,4.5,.1,.09,9,i?edge:rust,side)
}
for(const x of [-3.8,-.5,3.94]){
 box(x,2.45,.12,.31,4.9,.35,edge);box(x,2.45,.31,.16,4.9,.055,steel)
 for(let y=.2;y<5;y+=.8)box(x,y,.35,.24,.062,.05,dark)
}
box(0,.1,.09,9,.2,.16,dark)
for(let i=0;i<4;i++)box(0,3.52+i*.125,.13,9,.09,.11,i===1?rust:edge)
for(let x=-4;x<4;x+=.9)box(x,3.71,.205,.052,.58,.08,steel)
box(0,5,4.5,9,.15,9,edge)
print('01',2.83,2.47,.014,1.67,1.58,'#939d9e')
print('SERVICE   /   BAY',2.84,1.67,.017,1.42,.17,'#abb0ac')
for(let i=0;i<3;i++){
 box(.09+i*.126,2.1,.08,.067,2.65,.11,edge)
 box(.09+i*.126,1.9,.15,.09,.14,.05,steel)
}
box(.22,.98,.14,.6,.6,.27,steel)
for(let i=0;i<5;i++)box(.2,1.1-.052*i,.29,.33,.02,.03,dark)
for(const x of [-2.1,2.2]){
 box(x,3.38,.32,2.44,.16,.4,dark)
 box(x,3.315,.49,2.19,.066,.085,lamp)
 const l=new T.PointLight(x<0?0xffae65:0xd4ebff,8,5);l.position.set(x,3.12,.85);scene.add(l)
}
const amb=new T.HemisphereLight(0xd0e5ff,0x839195,1.25);scene.add(amb)
const keyLight=new T.PointLight(0xffcf99,21,8);keyLight.position.set(3.3,4,3.2);scene.add(keyLight)
const shadow=tex(128,128,c=>{let g=c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'#000e');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)})
function shade(x,z,w,h){
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}));o.rotation.x=-Math.PI/2;o.position.set(x,.012,z);room.add(o);return o
}
const contact=[shade(0,0,1.19,1.53),shade(0,0,1.19,1.53)]
const baseShade=shade(2.42,1.51,4,3.1);shade(-2,.73,4.3,2.7)
for(let i=0;i<19;i++)box(1+i*.18,.006,3.34,.098,.006,.31,0xe5a444).rotation.y=-.44
for(let x of [.75,4.37])box(x,.005,1.89,.043,.007,3.1,0xd49c4c)
function wire(points,r,col){
 const geo=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),48,r,8,false)
 room.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:col})))
}
wire([[.2,.72,.24],[.16,.08,.56],[-.12,.05,1.94],[.63,.05,2.5],[1.13,.05,2.14],[.82,.055,1.56]],.043,0x0c1115)
box(.8,.085,1.5,.2,.15,.37,edge).rotation.y=.52
box(.74,.089,1.39,.22,.16,.056,rust).rotation.y=.52
const doors=[]
box(-2,1.61,.14,2.24,3.12,.15,edge)
for(let s of [-1,1]){
 box(-2+s*1.12,1.62,.55,.082,3.13,.93,steel)
 const hinge=new T.Group();hinge.position.set(-2+s*1.12,0,1);room.add(hinge);doors.push(hinge)
 const x=-s*.551
 box(x,1.63,.01,1.09,3.06,.068,0x667679,hinge)
 for(let y of [.42,2.77])for(let i=0;i<5;i++)box(x,y+i*.048,.055,.6,.024,.038,edge,hinge)
 box(x*1.7,1.65,.094,.064,.39,.105,dark,hinge)
 box(x,2.48,.064,.46,.143,.03,edge,hinge)
 print(s<0?'A-01':'A-02',x,2.48,.082,.35,.11,'#ffda90',hinge)
 for(let y of [.32,1.55,2.92])box(0,y,.046,.07,.165,.096,light,hinge)
}
for(let y of [.12,1.65,3.15])box(-2,y,.57,2.31,.093,1,steel)
for(let y of [1.565,3.06])box(-2,y,.66,1.85,.04,.11,lamp)
print('FRAME',-2,2.5,.25,1.42,.39,'#afbfc3')
print('CHASSIS   /   01',-2,2.17,.25,1.18,.13,'#ffa658')
const glow=new T.PointLight(0x98ebff,0,2.2);glow.position.set(-2,1.68,1.09);scene.add(glow)
const storage=gameStorage(),slot=saves.pilot,reduced=matchMedia('(prefers-reduced-motion: reduce)')
let account=JSON.parse(storage.getItem(slot)||'null'),mode='',view=0,start=0,busy=false,turn=-.18
// Registration starts from Steel, independent of previous development saves.
const previous=readPaint({localStorage:storage})
const original=previous.outfit.map((v,i)=>v||previous.last[i]||1)
const draft=original.slice()
const saved=()=>readPaint({localStorage:storage}).outfit
let kit=saved(),baseRender=null
function fitPlayer(styles){
 wear(kit,styles)
 parts.forEach((part,i)=>{part.geometry=geometryAt(plateIndex(kit,i))})
}
async function restorePlates(){
 const styles=readPlates(account.id)
 try{
  await loadPlates({ensureSet},styles)
  fitPlayer(styles)
 }catch(e){console.warn('Unable to load fitted armour',e)}
}
function render(){
 if(baseRender)return baseRender()
 const mobile=matchMedia("(max-aspect-ratio: 4/5)").matches,wide=camera.aspect
 const mix=T.MathUtils.lerp,step=T.MathUtils.smoothstep
 const approach=step(view,0,1),open=step(view,.68,1.34),low=step(view,1.36,2.2),awake=step(start,.1,.55),rise=step(start,1.1,2.19)
 const mini=view>1.36
 doors.forEach((o,i)=>o.rotation.y=(i?1:-1)*1.78*open)
 glow.intensity=open*1.5
 body.position.set(mini?-2:2.43,mini?.185:.009,mini?.69:1.15)
 body.rotation.y=mini?turn:-.33
 body.scale.setScalar(mini?.365:1);power.value=mini?1:awake
 pose(start,mini?draft:kit,mini)
 if(!mini)for(const [i,k] of ['Foot.R','Foot.L'].entries()){
  const p=new V(...skeleton.p[k]).applyMatrix4(bones[names.indexOf(k)]).applyEuler(body.rotation).add(body.position)
  contact[i].position.set(p.x,.015,p.z+.05)
  contact[i].material.opacity=.8*step(start,.3,1.47)
 }
 const height=mix(1.29+rise*.38,2.36-low*1.51,approach)
 const dist=mobile?mix(8,4.85-1.52*low,approach):mix(7.4+.43*rise,3.65,approach)
 // Raise the image inside the viewport without moving the camera below the locker shelf.
 const shift=mobile?.219+.049*low:0
 camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*shift,innerWidth,innerHeight)
 const center=mix(2.39-.18*rise,-2,approach)
 const h=dist*Math.tan(camera.fov*Math.PI/360)*2
 const offset=mobile?0:Math.min(h*wide*(.19+.045*low),3)
 const target=new V(center-offset,height,mix(1.3,.67,approach))
 camera.position.copy(target).add(new V(mix(-.62,0,approach),mix(1.13,.14,approach),dist))
 camera.lookAt(target);renderer.render(scene,camera)
}
function resize(){
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight;camera.fov=matchMedia("(max-aspect-ratio: 4/5)").matches?63:Math.max(39,Math.min(63,46/camera.aspect));camera.updateProjectionMatrix();render()
}
window.addEventListener('resize',resize)
// Keep the login and paint screens event-driven. Only an active pilot idles.
let idleFrame=0,lastFrame=0
function syncIdle(){
 cancelAnimationFrame(idleFrame);lastFrame=0
 if(mode!=='hq'||busy||document.hidden||reduced.matches)return
 function tick(now){
  if(!lastFrame)lastFrame=now
  if(now-lastFrame>=1000/31){
   start+=Math.min(.12,(now-lastFrame)/1000);lastFrame=now
   render()
  }
  idleFrame=requestAnimationFrame(tick)
 }
 idleFrame=requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange',syncIdle)
reduced.addEventListener('change',()=>{
 if(mode==='hq'&&!busy&&reduced.matches){start=7;render()}
 syncIdle()
})
function anim(v,s,ms){
 cancelAnimationFrame(idleFrame)
 busy=true;$('panel').inert=true;document.body.classList.add('busy')
 shutdownFrom=s===0&&start>=onlineAt?start:null
 const a=view,b=Math.min(start,onlineAt)
 let last=performance.now(),elapsed=0
 return new Promise(done=>{
  function tick(now){
   if(!document.hidden)elapsed+=T.MathUtils.clamp(now-last,0,250)
   last=now
   const k=reduced.matches?1:Math.min(1,elapsed/ms)
   view=a+(v-a)*k;start=b+(s-b)*k;render()
   if(k<1)requestAnimationFrame(tick)
   else{shutdownFrom=null;busy=false;$('panel').inert=false;document.body.classList.remove('busy');done()}
  }
  requestAnimationFrame(tick)
 })
}
const words=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('')
async function digest(s,salt){
 const enc=new TextEncoder(),k=await crypto.subtle.importKey('raw',enc.encode(s),'PBKDF2',false,['deriveBits'])
 const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:600000},k,256)
 return Array.from(new Uint8Array(b)).join('-')
}
const err=s=>$('error').textContent=s
$('pilotMode').textContent=cloud?'HQ 05  /  Cloud pilot':'HQ 05  /  Local pilot'
$('switchPilot').textContent=cloud?'Use local pilot':'Use cloud pilot'
$('switchPilot').onclick=chooseMode
$('pin').minLength=cloud?12:4
function panel(m,title){
 document.body.classList.toggle("painting",m==="paint");mode=m;err('');$('title').hidden=!title;$('title').textContent=title||'';$('brand').hidden=!!title
 $('access').hidden=!['login','register','reset'].includes(m);$('detail').replaceChildren()
 $('reset').hidden=m!=='reset';$('key').required=m==='reset';$('recover').hidden=m!=='login'
 $('pinLabel').textContent=m==='reset'?'New Frame Code':'Frame Code';$('pin').autocomplete=m==='login'?'current-password':'new-password'
 $('alternate').textContent=m==='login'?'Register':'Back'
 $('switchPilot').hidden=!hosted||m!=='login'
 if(m==='login'&&cloud&&!account)err('Cloud pilots start fresh. Use local pilot for your device save.')
 if(m==='login'&&!cloud&&!account&&resetPilot){
  err('Development reset. Register again to start fresh. You can reuse your Frame ID.')
 }
 $('submit').textContent=m==='register'?'Paint   ↓':m==='reset'?'Reset code':'Activate'
 $('state').textContent=m==='hq'?'01   /   ONLINE':m==='paint'?'FRAME   /   DRAG TO ROTATE':m==='register'?'01   /   ENROLMENT':'01   /   OFFLINE'
}
function route(reg){
 const target=reg?'registerframe.html':'login.html'
 if(location.protocol==='file:')history.replaceState(null,'',reg?'#register':'#login')
 else{
  history.replaceState(null,'',page(target))
 }
}
async function login(){
 $('pin').value='';$('key').value='';$('pilot').value=account?.id||'';route(false)
 if(view||start)await anim(0,0,start?2250:1400)
 panel('login')
}
async function register(){
 if(account)return err('This garage already has a pilot. Activate it or recover its code.')
 route(true);await anim(1.36,0,2450);panel('register','Register Frame')
 $('pin').value='';err(cloud?'Choose a unique Frame Code of 12–80 characters.':'Choose a local code of at least 4 characters.')
}
$('alternate').onclick=()=>mode==='login'?register():login()
$('recover').onclick=()=>{if(!account&&!cloud)return err('No Frame registered in this browser.');panel('reset','Recover Frame Code');$('pin').value='';if(cloud)err('Enter your cloud recovery key and a new code of at least 12 characters.')}
function button(parent,text,fn,primary=false){
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;if(primary)b.className='primary';parent.append(b);return b
}
function info(text,tag='p'){const p=document.createElement(tag);p.textContent=text;$('detail').append(p);return p}
const canvas=$('scene')
let dragging=null,turnFrame=0
canvas.onpointerdown=e=>{
 if(mode!=='paint'||busy)return
 dragging=[e.pointerId,e.clientX,turn]
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!dragging||e.pointerId!==dragging[0]||busy)return
 turn=dragging[2]+(e.clientX-dragging[1])*.015
 if(!turnFrame)turnFrame=requestAnimationFrame(()=>{turnFrame=0;render()})
}
canvas.onlostpointercapture=()=>{dragging=null}
function paintsPanel(){
 panel('paint','FRAME armour')
 paintEditor($('detail'),draft,render)
 const nav=info('','nav')
 button(nav,'Register',create,true)
 button(nav,'↑ Back',async()=>{await anim(1.36,0,950);panel('register','Register Frame')})
}
async function create(){
 if(busy||account)return
 $('panel').inert=true
 try{
  if(cloud){
   err('Registering cloud pilot…')
   const result=await request('register',{id:$('pilot').value.trim(),code:$('pin').value,paint:draft.slice()})
   connect(result);account={id:result.id};kit=saved()
   $('pin').value='';panel('key','Recovery key')
   info('Save this key now. You need it to reset your cloud Frame Code on any device.')
   info(result.key,'code');button(info('','nav'),'Enter HQ',activate,true)
   return
  }
  const key=words(9).toUpperCase(),salt=words(16)
  const record={id:$('pilot').value.trim(),salt,verify:await digest($('pin').value,salt),recover:await digest(key,salt+'R')}
  if(storage.getItem(slot))throw Error()
  const outfit=draft.slice()
  const rollback=starter(record.id,storage,Math.random,outfit)
  try{storage.setItem(slot,JSON.stringify(record))}catch(e){rollback();throw e}
  account=record;kit=outfit
  $('pin').value='';panel('key','Recovery key')
  info('Keep this key to reset your Frame Code in this browser. It appears only once.')
  info(key,'code');button(info('','nav'),'Enter HQ',activate,true)
 }catch(e){err(cloud?e.message:'Could not register. Check browser storage or reload.')}
 finally{$('panel').inert=false}
}
async function activate(){
 $('pin').value='';route(false);kit=saved()
 await restorePlates()
 if(view)await anim(0,0,1850)
 $('state').textContent='01   /   ACTIVATING'
 await anim(0,reduced.matches?7:onlineAt,onlineAt*1000)
 online()
 if(!core().pref())corePanel();else core().resume()
}
function online(){
 panel('hq','Welcome, '+account.id)
 syncIdle()
 info(cloud?'FRAME   /   Cloud pilot · Autosave on':'FRAME   /   Systems online')
 button(info('','nav'),'Open garage',()=>walk(false),true)
 button($('detail'),'Core settings',corePanel).className='link'
 button($('detail'),'Power down',async()=>{
  if(!cloud)return login()
  $('panel').inert=true
  try{await disconnect();location.replace(page('login.html'))}
  catch(e){err(e.message);$('panel').inert=false}
 }).className='link'
}
async function walk(returning){
 if(baseRender||mode!=='hq')return
 if(!await waitForLandscape(true)){
  if(returning)history.replaceState(null,'','#hq')
  return
 }
 if(baseRender||mode!=='hq')return
 mode='base';cancelAnimationFrame(idleFrame)
 baseRender=enterBase({scene,room,body,bones,eyes,camera,grain,tex,shadow,contact,pose,renderer,kit,account,reduced,start,returning,wall:west,baseShade,
  home:{skeleton,names,studio:{renderer,fitPlayer,ensureSet,geometryAt,parts,grain,tex,
   // Keep the shared chassis. Only this remote call uses the named armour in HQ.
   release(id){
    if(id<3)return
    for(let i=1+(id-1)*13;i<=id*13;i++){
     library[i]?.dispose();library[i]=null;meshOffsets[i]=null
    }
    modelLoads.delete(id)
   }
  },restore(){
   baseRender=null;start=7;resize();online();$('detail').querySelector('.primary').focus()
  }}})
}
window.addEventListener('pageshow',e=>{
 if(e.persisted&&(cloud||baseRender))location.reload()
})
$('access').onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 const id=$('pilot').value.trim(),pin=$('pin').value
 if(!id)return err('Enter a Frame ID.')
 if(mode==='register'){await anim(2.2,0,1150);paintsPanel();return}
 if(!cloud&&!account)return err('No pilot on this device yet. Select Register.')
 $('panel').inert=true
 try{
  if(cloud){
   if(mode==='reset'){
    err('Verifying recovery key…')
    const result=await request('recover',{id,code:pin,key:$('key').value.trim()})
    $('key').value='';$('pin').value=''
    panel('key','New recovery key')
    info('Your Frame Code was reset. Save this replacement key. The previous key has expired.')
    info(result.key,'code');button(info('','nav'),'Back to login',login,true);return
   }
   err('Loading cloud pilot…')
   const result=await request('login',{id,code:pin})
   connect(result);account={id:result.id};$('pilot').value=result.id
   await activate();return
  }
  if(id!==account.id)return err('Check your Frame ID.')
  if(mode==='reset'){
   if(await digest($('key').value.trim().toUpperCase(),account.salt+'R')!==account.recover)return err('Check your recovery key.')
   account.verify=await digest(pin,account.salt);storage.setItem(slot,JSON.stringify(account));await login();err('Code reset. Activate with the new code.');return
  }
  if(await digest(pin,account.salt)!==account.verify)return err('Check your Frame Code.')
  await activate()
 }catch(e){err(cloud?e.message:'Use a secure browser context with local storage enabled.')}
 finally{$('panel').inert=false}
}
resize()
$('pilot').value=account?.id||''
if(inSession(account)||returning&&account)await restorePlates()
if(inSession(account)){start=7;render();online();walk(true)}
else if(returning&&account){start=7;render();online();core().resume()}
else if(!account&&(location.hash==='#register'||(location.pathname.endsWith('registerframe.html')&&!location.hash)))await register()
else {
 panel('login')
 if(cloud&&sessionStorage.getItem('frame.cloud.interrupted')){
  err('The last session ended before sync finished. Activate to load the last cloud save.')
  sessionStorage.removeItem('frame.cloud.interrupted')
 }
}
}
init().catch(e=>{
 console.error(e)
 $('error').textContent='Could not open HQ. Enable WebGL 2 and local storage, then reload. '
 const fallback=document.createElement('a')
 fallback.href='garage.html?mode=valley';fallback.textContent='Open World in overhead mode';fallback.style.color='inherit'
 $('error').append(fallback)
})
