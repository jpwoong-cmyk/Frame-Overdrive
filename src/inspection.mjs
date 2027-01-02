import * as T from 'three'
import {names,solve} from './kinematics.mjs'
import {ensureSet,release} from './model-library.mjs'
import {factions,zBoss,zTroops} from './roster.mjs'
import {vertexShader,fragmentShader,dress} from './frame-surface.mjs'
import {page} from './pages.mjs'

const $=id=>document.getElementById(id)
const group=$('group'),list=$('list'),stage=$('stage'),canvas=stage.querySelector('canvas')
function close(){
 if(parent===window)location.replace(page('login.html'))
 else parent.postMessage('frame-viewer-close',location.origin)
}
$('exit').onclick=close
window.addEventListener('keydown',e=>{
 if(['Escape','F8'].includes(e.key)){e.preventDefault();if(!e.repeat)close();return}
 if(e.target===group)return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();turn+=e.key==='ArrowRight'?.22:-.22;dirty=true
 }
})
const vendors=factions.X.story
const groups=[
 ['Bosses',[zBoss,...vendors]],['FrameZ troops',zTroops],['FrameX troops',factions.X.troops],
 ['FrameX vendors',vendors],['Starter',[{name:'Steel',set:1}]]
]
const label=k=>k===zBoss?'FrameZ':k.family||k.name
const two=n=>String(n).padStart(2,'0')
groups.forEach(([name],i)=>group.add(new Option(name,String(i))))
const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,80)
const model=new T.Group(),bones=names.map(()=>new T.Matrix4())
scene.add(model)
let renderer,current=null,pending=0,turn=0,pitch=0,zoom=1,drag=null,dirty=true
let height=4,radius=2,scale=1
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const parts=Array.from({length:14},()=>{
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{
  blueEyes:{value:false},zTrace:{value:0},coat:{value:new T.Vector4()},optics:{value:new T.Vector4(0,0,0,0)},accent:{value:0},bones:{value:bones},ghost:{value:0}
 }})
 const part=new T.Mesh(undefined,material)
 part.frustumCulled=false;model.add(part)
 return part
})
const pad=new T.Group()
scene.add(pad)
function deck(a,b,c,y){
 const mesh=new T.Mesh(new T.RingGeometry(a,b,96),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}))
 mesh.rotation.x=-Math.PI/2;mesh.position.y=y;pad.add(mesh)
}
deck(0,1,0x0c141c,-.025);deck(.963,1,0x466070,-.023);deck(.89,.9,0x74c5d3,-.021)
for(const x of [-.57,.57]){
 const shadow=new T.Mesh(new T.CircleGeometry(.47,32),new T.MeshBasicMaterial({color:0x04090d}))
 shadow.rotation.x=-Math.PI/2;shadow.position.set(x,-.012,.07);model.add(shadow)
}
function reset(){turn=-.26;pitch=.10;zoom=1;dirty=true}
function magnify(n){zoom=T.MathUtils.clamp(zoom*n,.72,2.45);dirty=true}
$('reset').onclick=reset
$('left').onclick=()=>{turn-=Math.PI/4;dirty=true}
$('right').onclick=()=>{turn+=Math.PI/4;dirty=true}
$('in').onclick=()=>magnify(1.18)
$('out').onclick=()=>magnify(1/1.18)
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.001))}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.pointerId,e.clientX,e.clientY,turn,pitch]}
canvas.onpointermove=e=>{
 if(drag?.[0]!==e.pointerId)return
 turn=drag[3]+(e.clientX-drag[1])*.012
 pitch=T.MathUtils.clamp(drag[4]+(e.clientY-drag[2])*.007,-.22,.88)
 dirty=true
}
canvas.onlostpointercapture=()=>{drag=null}
let requestedPack
function discard(id){if(id>=3&&id!==current?.set&&id!==requestedPack)release(id)}
async function choose(kit,btn){
 const token=++pending
 for(const item of list.children)item.setAttribute('aria-pressed',String(item===btn))
 const boss=group.value==='0'
 $('name').textContent=label(kit)
 $('type').textContent=boss?(kit===zBoss?'FrameZ  /  Boss':'FrameX  /  Boss'):groups[+group.value][0]
 $('scale').textContent=boss?'1.55×  /  WORLD':'1.00×  /  STANDARD'
 $('status').textContent='Loading armour…'
 canvas.hidden=true
 const pack=kit.set||'infantry'
 requestedPack=pack
 try{
  await Promise.all([ensureSet(1),ensureSet(pack)])
  if(token!==pending)return
  const bounds=new T.Box3()
  parts.forEach((p,i)=>{dress(p,kit,i);bounds.union(p.geometry.boundingBox)})
  const old=current
  current=kit;discard(old?.set)
  scale=boss?1.55:1
  model.scale.setScalar(scale);pad.scale.setScalar(1.66*scale)
  height=scale*bounds.max.y
  radius=scale*Math.max(1.68,Math.abs(bounds.min.x),bounds.max.x)
  reset()
  $('status').textContent=''
  canvas.hidden=false
 }catch(e){
  if(token===pending)$('status').textContent='Could not load this suit. Select it again to retry.'
  console.warn(e)
 }finally{if(token===pending)requestedPack=null;discard(pack)}
}
function show(){
 list.replaceChildren()
 groups[+group.value][1].forEach((kit,i)=>{
  const btn=document.createElement('button'),number=document.createElement('span')
  number.className='number';number.textContent=two(i+1)
  btn.append(number,label(kit));btn.onclick=()=>choose(kit,btn)
  list.append(btn)
 })
 list.scrollTop=list.scrollLeft=0;list.firstChild.click()
}
let last=0
function draw(now){
 requestAnimationFrame(draw)
 if(!current||canvas.hidden||(!dirty&&(reduced.matches||now-last<33)))return
 last=now;dirty=false
 const w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h)return
 const mid=height*.49+(zoom-1)*.19*height
 const half=Math.max(height*.566,radius*1.15*h/w)/zoom
 Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half})
 camera.position.set(0,mid+12*Math.sin(pitch),12*Math.cos(pitch));camera.lookAt(0,mid,0);camera.updateProjectionMatrix()
 const {matrices}=solve('idle',reduced.matches?0:now/3200)
 names.forEach((name,i)=>bones[i].copy(matrices[name]))
 model.rotation.y=turn
 renderer.render(scene,camera)
}
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio))
 new ResizeObserver(()=>{renderer.setSize(stage.clientWidth,stage.clientHeight,false);dirty=true}).observe(stage)
 group.onchange=show;show();requestAnimationFrame(draw)
}catch(e){$('status').textContent='The 3D viewer requires WebGL 2.';console.warn(e)}
