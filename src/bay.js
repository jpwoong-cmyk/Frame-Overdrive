import * as T from 'three'
import {readPack} from './assets.mjs'
import setMeta from './set-meta.json'
import skeleton from './skeleton.json'
import {paintEditor} from "./paint.mjs"
import {colour,saveKey,readPaint,infantryStart,infantrySlots,factions,modelIndex} from './roster.mjs'
const library=[],names=Object.keys(skeleton.p),ranges=skeleton.groups
/*MODEL*/
const $=x=>document.getElementById(x),V=T.Vector3,M=T.Matrix4
async function init(){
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
function pose(sit,armour,kit){
 const chain={}
 function joint(name,parent,angle){
  const [x,y,z]=skeleton.p[name]
  chain[name]=bones[names.indexOf(name)].copy(chain[parent]||new M()).multiply(new M().makeTranslation(x,y,z)).multiply(new M().makeRotationX(angle*sit)).multiply(new M().makeTranslation(-x,-y,-z))
 }
 joint('Hips',null,0);chain.Hips.makeTranslation(0,-1.10*sit,0)
 joint('Spine','Hips',-.12);joint('Head','Spine',.46)
 for(const side of ['.L','.R']){
  joint('Thigh'+side,'Hips',-1.86);joint('Shin'+side,'Thigh'+side,.64);joint('Foot'+side,'Shin'+side,.33)
  joint('Guard'+side,'Spine',0);joint('UpperArm'+side,'Spine',-.19);joint('Forearm'+side,'UpperArm'+side,-.64);joint('Hand'+side,'Forearm'+side,.31)
 }
 for(let i=1;i<14;i++){
  const part=parts[i],v=T.MathUtils.smoothstep(armour, (13-i)*.055,(13-i)*.055+.33)
  part.visible=v>0&&!!kit[i-1];paint(part.material,kit[i-1])
  part.position.set((1-v)*(i%2?-1:1)*(i<4?0:.42),(1-v)*(i<4?.6:.12),.28*(1-v))
  part.material.uniforms.ghost.value=(1-v)*.75
  part.material.uniforms.visibility.value=v;part.material.transparent=v<1;part.material.uniforms.accent.value=0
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
for(const sign of [-1,1]){
 box(sign*4.58,2.5,4.5,.18,5,9,steel)
 for(let i=0;i<9;i++)box(sign*4.46,.72,i+.5,.08,1.41,.99,edge)
 for(let i=0;i<3;i++)box(sign*4.36,3.1+i*.14,4.5,.1,.09,9,i?edge:rust)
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
shade(2.42,1.51,4,3.1);shade(-2,.73,4.3,2.7)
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
print('STEEL-02',-2,2.5,.25,1.42,.39,'#afbfc3')
print('CHASSIS   /   01',-2,2.17,.25,1.18,.13,'#ffa658')
const glow=new T.PointLight(0x98ebff,0,2.2);glow.position.set(-2,1.68,1.09);scene.add(glow)
const storage=localStorage,slot='frame.hq.pilot.v1',reduced=matchMedia('(prefers-reduced-motion: reduce)')
let account=JSON.parse(storage.getItem(slot)||'null'),mode='',view=0,start=0,busy=false,turn=-.18
// Existing garage players keep their fitted plates unless they choose a new finish.
const previous=readPaint(window)
const original=previous.outfit.map((v,i)=>v||previous.last[i]||1)
const draft=original.slice()
const saved=()=>readPaint(window).outfit
let kit=saved()
function render(){
 const mobile=matchMedia("(max-aspect-ratio: 4/5)").matches,wide=camera.aspect
 const mix=T.MathUtils.lerp,step=T.MathUtils.smoothstep
 const approach=step(view,0,1),open=step(view,.68,1.34),low=step(view,1.36,2.2),awake=step(start,.1,.55),rise=step(start,.5,2.05)
 const mini=view>1.36
 doors.forEach((o,i)=>o.rotation.y=(i?1:-1)*1.78*open)
 glow.intensity=open*1.5
 body.position.set(mini?-2:2.43,mini?.185:.009,mini?.69:1.15)
 body.rotation.y=mini?turn:-.33
 body.scale.setScalar(mini?.365:1);power.value=mini?1:awake
 pose(mini?0:1-rise,mini?1:step(start,1.55,3.85),mini?draft:kit)
 const height=mix(1.3+rise*.33,2.36-low*1.51,approach)
 const dist=mobile?mix(8,4.85-1.52*low,approach):mix(7.2,3.65,approach)
 // Raise the image inside the viewport without moving the camera below the locker shelf.
 const shift=mobile?.219+.049*low:0
 camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*shift,innerWidth,innerHeight)
 const center=mix(2.39,-2,approach)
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
function anim(v,s,ms){
 busy=true;$('panel').inert=true;document.body.classList.add('busy')
 const a=view,b=start,t=performance.now()
 return new Promise(done=>{
  function tick(now){
   const k=reduced.matches?1:Math.min(1,Math.max(0,(now-t)/ms))
   view=a+(v-a)*k;start=b+(s-b)*k;render()
   if(k<1)requestAnimationFrame(tick)
   else{busy=false;$('panel').inert=false;document.body.classList.remove('busy');done()}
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
function panel(m,title){
 document.body.classList.toggle("painting",m==="paint");mode=m;err('');$('title').hidden=!title;$('title').textContent=title||'';$('brand').hidden=!!title
 $('access').hidden=!['login','register','reset'].includes(m);$('detail').replaceChildren()
 $('reset').hidden=m!=='reset';$('key').required=m==='reset';$('recover').hidden=m!=='login'
 $('pinLabel').textContent=m==='reset'?'New Frame Code':'Frame Code';$('pin').autocomplete=m==='login'?'current-password':'new-password'
 $('alternate').textContent=m==='login'?'Register':'Back'
 $('submit').textContent=m==='register'?'Paint   ↓':m==='reset'?'Reset code':'Activate'
 $('state').textContent=m==='hq'?'01   /   ONLINE':m==='paint'?'STEEL-02   /   DRAG TO ROTATE':m==='register'?'01   /   ENROLMENT':'01   /   OFFLINE'
}
function route(reg){
 const target=reg?'registerframe.html':'login.html'
 if(location.protocol==='file:')history.replaceState(null,'',reg?'#register':'#login')
 else history.replaceState(null,'',target)
}
async function login(){
 $('pin').value='';$('key').value='';$('pilot').value=account?.id||'';route(false)
 if(view||start)await anim(0,0,1400)
 panel('login')
}
async function register(){
 if(account)return err('This garage already has a pilot. Activate it or recover its code.')
 route(true);await anim(1.36,0,2450);panel('register','Register Frame')
 $('pin').value='';err('Choose a local code of at least 4 characters.')
}
$('alternate').onclick=()=>mode==='login'?register():login()
$('recover').onclick=()=>{if(!account)return err('No Frame registered in this browser.');panel('reset','Recover Frame Code');$('pin').value=''}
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
 panel('paint','Steel armour')
 paintEditor($('detail'),draft,render)
 const nav=info('','nav')
 button(nav,'Register',create,true)
 button(nav,'↑ Back',async()=>{await anim(1.36,0,950);panel('register','Register Frame')})
}
async function create(){
 if(busy||account)return
 $('panel').inert=true
 try{
  const key=words(9).toUpperCase(),salt=words(16)
  const record={id:$('pilot').value.trim(),salt,verify:await digest($('pin').value,salt),recover:await digest(key,salt+'R')}
  if(storage.getItem(slot))throw Error()
  const outfit=draft.slice()
  const prior=storage.getItem(saveKey)
  const edited=outfit.some((v,i)=>v!==original[i])
  if(edited||(!prior&&!storage.getItem('frame-overdrive.signature-preview.v1'))){
   if(prior)storage.setItem('frame.hq.previous-paint',prior)
   storage.setItem(saveKey,JSON.stringify({outfit,last:outfit}))
  }
  storage.setItem(slot,JSON.stringify(record));account=record;kit=outfit
  $('pin').value='';panel('key','Recovery key')
  info('Keep this key to reset your Frame Code in this browser. It appears only once.')
  info(key,'code');button(info('','nav'),'Enter HQ',activate,true)
 }catch{err('Could not register. Check browser storage or reload.')}
 finally{$('panel').inert=false}
}
async function activate(){
 $('pin').value='';route(false);kit=saved()
 if(view)await anim(0,0,1850)
 $('state').textContent='01   /   ACTIVATING'
 await anim(0,4,4250)
 panel('hq','Welcome, '+account.id)
 info('STEEL-02   /   Systems online')
 button(info('','nav'),'Open garage',()=>location.assign('garage.html'),true)
 button($('detail'),'Power down',login).className='link'
}
$('access').onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 const id=$('pilot').value.trim(),pin=$('pin').value
 if(!id)return err('Enter a Frame ID.')
 if(mode==='register'){await anim(2.2,0,1150);paintsPanel();return}
 if(!account)return err('No pilot on this device yet. Select Register.')
 $('panel').inert=true
 try{
  if(id!==account.id)return err('Check your Frame ID.')
  if(mode==='reset'){
   if(await digest($('key').value.trim().toUpperCase(),account.salt+'R')!==account.recover)return err('Check your recovery key.')
   account.verify=await digest(pin,account.salt);storage.setItem(slot,JSON.stringify(account));await login();err('Code reset. Activate with the new code.');return
  }
  if(await digest(pin,account.salt)!==account.verify)return err('Check your Frame Code.')
  await activate()
 }catch{err('Use a secure browser context with local storage enabled.')}
 finally{$('panel').inert=false}
}
resize()
$('pilot').value=account?.id||''
if(!account&&(location.hash==='#register'||(location.pathname.endsWith('registerframe.html')&&!location.hash)))await register()
else panel('login')
}
init().catch(e=>{
 console.error(e)
 $('error').textContent='Could not open HQ. Enable WebGL 2 and local storage, then reload. '
 const fallback=document.createElement('a')
 fallback.href='garage.html';fallback.textContent='Open the v0.6 game';fallback.style.color='inherit'
 $('error').append(fallback)
})
