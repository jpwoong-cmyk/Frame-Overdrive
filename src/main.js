import {waitForLandscape} from './orientation.mjs'
import {gameStorage,restore} from './cloud.mjs'
import {returnToHangar} from './pages.mjs'
import {geometryAt,ensureSet} from './model-library.mjs'
import {vertexShader,fragmentShader,dress} from './frame-surface.mjs'
import {readPlates,wear} from './plate-style.mjs'
import {mountKit,readPaint} from './roster.mjs'
import {createArena} from './arena.mjs'
import {fitOpponent,readGear} from './equipment.mjs'
import {startField} from './field.mjs'
import {lightRig} from './field-rig.mjs'
import {applyCopies} from './exchange.mjs'
import {activePilot,eraseOldPilots} from './save-keys.mjs'
import {hunting} from './hunt.mjs'
import {fieldLoad} from './field-loadout.mjs'
import * as T from 'three'
import {names,rest,solve} from './kinematics.mjs'
const $=id=>document.getElementById(id),canvas=$('view')
let outfit
const transforms=names.map(()=>new T.Matrix4()),body=new T.Group(),pieces=[],shadows=[]
const params=new URLSearchParams(globalThis.FRAME_PLAYTEST?(location.hash==='#practice'?'test=1':'mode=valley'):location.search)
const practice=params.has('test')&&params.get('mode')!=='valley'
let renderer
async function load(){
 await Promise.all([ensureSet(1),ensureSet(2),ensureSet('infantry')])
 for(let i=0;i<14;i++){
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{blueEyes:{value:false},zTrace:{value:0},coat:{value:new T.Vector4(0,0,0,0)},optics:{value:new T.Vector4(0,0,0,0)},accent:{value:0},bones:{value:transforms},ghost:{value:0}}})
  const obj=new T.Mesh(geometryAt(i),mat);obj.frustumCulled=false;pieces.push(obj);body.add(obj)
 }
}
function shadow(x,z,w,d,opacity){
 const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.ShaderMaterial({
  vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform float a;void main(){gl_FragColor=vec4(.08,.115,.16,a*pow(max(0.,1.-length((v-.5)*2.)),2.));}',
  transparent:true,depthWrite:false,uniforms:{a:{value:opacity}}
 }))
 mesh.rotation.x=-Math.PI/2;mesh.position.set(x,-.003,z);body.add(mesh);shadows.push(mesh)
}
function buildOpponent(kit,load){
 const model=new T.Group(),bones=names.map(()=>new T.Matrix4())
 const mounts=Array.isArray(kit)?mountKit(kit):Array(13).fill(kit.set||1)
 const parts=[]
 for(let i=0;i<=13;i++){
  const part=pieces[i].clone()
  part.material=pieces[i].material.clone()
  dress(part,kit,i)
  part.material.uniforms.bones.value=bones
  part.frustumCulled=false
  model.add(part);parts.push(part)
 }
 const pads=shadows.map(s=>{
  const node=s.clone()
  node.material=s.material.clone();model.add(node)
  return node
 })
 const gear=fitOpponent(model,load,mounts,rest)
 const unit={model,gear,plates:parts,pose:combatPose(bones,parts,pads,gear)}
 if(kit.role==='infantry')unit.changeTroop=next=>{
  parts.forEach((p,i)=>dress(p,next,i))
  unit.updateDetail?.()
 }
 return unit
}
function combatPose(bones,parts,pads,equipment){
 return (mode,t,effects,live)=>{
  const {matrices,p,recoil,air}=solve(mode,t,effects,live)
  parts[0].material.uniforms.optics.value.copy(live.eyes)
  names.forEach((name,i)=>bones[i].copy(matrices[name]))
  for(let i=0;i<parts.length;i++){
   const part=parts[i]
   part.material.uniforms.ghost.value=0
   part.material.uniforms.accent.value=live.flash>.08?live.flash:((live.parts?.[i-1]??100)-100)*.0095
  }
  for(const [index,key] of ['Foot.R','Foot.L'].entries()){
   const foot=p[key],pad=pads[1+index]
   pad.position.x=foot.x;pad.position.z=foot.z+.055
   pad.material.uniforms.a.value=.78*Math.exp(-5*Math.max(0,foot.y-.307))
  }
  equipment.update(matrices,0,recoil,air,mode==='run'?.7:0,live.flashes,live.utilities)
  live.joints=p
  return p.Hips.y
 }
}
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
async function boot(){
 if(!window.FRAME_ASSETS||globalThis.FRAME_PLAYTEST)eraseOldPilots()
 await restore()
 outfit=readPaint({localStorage:gameStorage()}).outfit
 const pilot=activePilot(gameStorage())
 wear(outfit,readPlates(pilot))
 // Old World and practice bookmarks must pass through the new HQ login.
 if(!pilot&&(!window.FRAME_ASSETS||globalThis.FRAME_PLAYTEST))return returnToHangar()
 if(!practice&&params.get('mode')!=='valley'&&!window.FRAME_ASSETS)return returnToHangar()
 await waitForLandscape()
 if(practice)$('loading').querySelector('p').textContent='Preparing practice…'
 $('loading').hidden=false
 const opts={alpha:false,antialias:true,powerPreference:'high-performance'}
 const gl=canvas.getContext('webgl2',opts)
 if(gl){
  renderer=new T.WebGLRenderer({canvas,context:gl,...opts})
  await load()
  shadow(0,0,6.6,5,.34)
  for(const s of [-1,1])shadow(s*.56,.06,1.78,2.35,.79)
 }
 if(practice){
  if(!gl)throw Error('Practice requires WebGL 2')
  return startPractice()
 }
 const name='FRAME'
 const loadout=hunting(pilot)?readGear():fieldLoad(readGear())
 return startField({canvas,renderer,name,load:loadout,
   rig:(kit,gear)=>gl?buildOpponent(kit??outfit,gear):lightRig(gear)})
}

function startPractice(){
 const player=buildOpponent(outfit,readGear())
 applyCopies(player.gear,activePilot(gameStorage()))
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
 let width,height,pending=false
 function draw(){
  if(pending||!arena.active())return
  pending=true
  requestAnimationFrame(now=>{
   pending=false
   if(!arena.active())return
   arena.render(now,width,height)
   if(!$('results').open)draw()
  })
 }
 function size(){
  width=canvas.clientWidth;height=canvas.clientHeight
  if(!width||!height)return
  renderer.setSize(width,height,false)
  draw()
 }
 const arena=createArena({body:player.model,renderer,shelf:player.gear,posePlayer:player.pose,buildOpponent,draw,size})
 arena.enter()
 $('loading').hidden=true
 new ResizeObserver(size).observe(canvas)
 canvas.addEventListener('webglcontextrestored',draw)
}
boot().catch(e=>{
 console.error(e)
 $('loading').hidden=true
 $('error').hidden=false
 $('error').textContent=practice?'Practice unavailable. Check WebGL 2 and reload. ':'World unavailable. Check the scenery files and reload. '
 const back=document.createElement('button')
 back.textContent='Return to HQ';back.onclick=()=>returnToHangar();$('error').append(back)
})
