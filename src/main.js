import {waitForLandscape} from './orientation.mjs'
import {gameStorage,restore} from './cloud.mjs'
import {returnToHangar} from './pages.mjs'
import {readPlates,wear,plateIndex,applyFinish} from './plate-style.mjs'
import {mountKit,readPaint,factions,infantrySlots,infantryStart} from './roster.mjs'
import {createArena} from './arena.mjs'
import {fitOpponent,readGear} from './equipment.mjs'
import {startField} from './field.mjs'
import {lightRig} from './field-rig.mjs'
import {applyCopies} from './exchange.mjs'
import {activePilot,eraseOldPilots} from './save-keys.mjs'
import {hunting} from './hunt.mjs'
import {fieldLoad} from './field-loadout.mjs'
import {readPack} from './assets.mjs'
import * as T from 'three'
import setMeta from './set-meta.json'
import {names,rest,ranges,solve} from './kinematics.mjs'
const $=id=>document.getElementById(id),canvas=$('view')
let outfit
const transforms=names.map(()=>new T.Matrix4()),body=new T.Group(),pieces=[],library=[],shadows=[]
const params=new URLSearchParams(globalThis.FRAME_PLAYTEST?(location.hash==='#practice'?'test=1':'mode=valley'):location.search)
const practice=params.has('test')&&params.get('mode')!=='valley'
let renderer
const vertexShader=`
 attribute float joint;uniform mat4 bones[17];attribute float finish;
 uniform vec4 optics;
 varying vec3 normalV;
 varying vec3 pos;
 varying float surface;
 void main(){
 vec3 point=position;
 if(finish==7.||finish==8.){
  float side=sign(point.x);
  float aim=optics.z,blink=optics.w;
  float dx=abs(point.x)-.218;
  float center=2.896+dx*(.18+.20*aim);
  point.y=center+(point.y-center)*(1.-.46*aim)*(1.-.89*blink)+optics.y;
  point.x+=optics.x-side*.018*aim;
  float radius=finish==7.?.573:.570;
  point.z=radius*sqrt(max(.001,1.-pow(abs(point.x)/.546,2.)))-.012;
 }
 mat4 link=bones[int(joint)]; normalV=normalMatrix*mat3(link)*normal;pos=(modelViewMatrix*link*vec4(point,1.)).xyz;
 surface=finish;gl_Position=projectionMatrix*vec4(pos,1.);
 }`
const fragmentShader=`
 varying vec3 normalV;
 varying vec3 pos;
 varying float surface;
 uniform vec4 coat;uniform float accent;uniform float ghost;uniform vec4 optics;
 float softbox(vec3 r,vec3 d,float spread){
 return pow(max(0.,dot(normalize(d),r)),spread);
 }
 void main(){
 vec3 n=normalize(normalV);
 if(!gl_FrontFacing)n=-n;
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 float edge=pow(1.-max(0.,n.z),3.);
 float key=dot(n,normalize(vec3(-.55,.85,.62)));
 float shade=.53+.18*key+.08*n.y+.12*smoothstep(-.22,-.19,key)+.07*smoothstep(.63,.66,key);
 float steel=shade+.09*smoothstep(-.2,.28,r.y)-.102*smoothstep(.38,.48,r.y);
 float reflection=.54*softbox(r,vec3(-.75,1.,-.35),10.)+.42*softbox(r,vec3(.96,.44,.1),17.)
 +.49*softbox(r,vec3(-.46,.74,.54),38.)+.19*softbox(r,vec3(.22,-.9,.09),8.)
 +.39*softbox(r,vec3(.1,.2,-1.),8.);
 float s=floor(surface+.5);
 vec3 c=vec3(.95,.986,1.045)*(.90*steel+.69*reflection+.14*edge);
 if(s==2.)c=vec3(.97,1.,1.04)*(steel*1.04+.76*reflection+.13*edge);
 if(s==3.)c=vec3(.86,.95,1.06)*(steel*.67+reflection*.77+.25*edge);
 if(s==4.||s==10.)c=vec3(.83,.94,1.08)*(.36*steel+.64*reflection+.29*edge);
 if(s==5.||s==9.)c=vec3(.83,.92,1.04)*(.245*shade+.43*reflection+.17*edge);
 if(s==6.)c=vec3(.035,.064,.103)+vec3(.24,.27,.30)*reflection+.12*edge;
 if(s==7.)c=mix(vec3(.94,1.,1.),vec3(.08,.96,1.),optics.z);
 if(s==8.)c=mix(vec3(.57,.88,1.),vec3(.05,.51,1.),optics.z);
 if(s>=17.){
   vec3 matte=s==17.?vec3(.46,.48,.51):s==18.?vec3(.57,.59,.62):s==19.?vec3(.23,.25,.28):vec3(.37,.39,.42);
   c=matte*(.47+.61*shade)+.085*reflection+.035*edge;
 }
 if(s>=21.&&s<30.){
   vec3 paint=s==21.?vec3(.56,.105,.15):s==22.?vec3(.88,.18,.14):s==23.?vec3(.88,.65,.26):s==24.?vec3(.31,.055,.09):vec3(1.,.40,.085);
   c=paint*(.34+.98*steel)+vec3(.26,.22,.18)*reflection+.10*edge;
   if(s==23.)c=paint*(.62+.75*shade)+vec3(.33,.24,.10)*reflection+.11*edge;
   if(s==25.)c=paint*(.83+.22*shade)+.10*edge;
 }
 if(s>=40.){
   vec3 paint=vec3(.5);float gloss=.4;float part=mod(s-40.,5.);
   if(s<45.){paint=part<.5?vec3(0.6745,0.1490,0.2118):part<1.5?vec3(0.9020,0.2902,0.2039):part<2.5?vec3(0.7098,0.4745,0.2824):part<3.5?vec3(0.1608,0.1686,0.2000):vec3(1.0000,0.5882,0.2471);gloss=0.420;}
   else if(s<50.){paint=part<.5?vec3(0.3451,0.4157,0.2235):part<1.5?vec3(0.5255,0.5647,0.2980):part<2.5?vec3(0.6588,0.5412,0.3216):part<3.5?vec3(0.2039,0.2353,0.1765):vec3(0.8431,0.6431,0.3216);gloss=0.270;}
   else if(s<55.){paint=part<.5?vec3(0.8471,0.8392,0.7765):part<1.5?vec3(0.2353,0.2431,0.2745):part<2.5?vec3(0.8980,0.7961,0.2118):part<3.5?vec3(0.0902,0.1059,0.1333):vec3(1.0000,0.9294,0.3294);gloss=0.400;}
   else if(s<60.){paint=part<.5?vec3(0.8588,0.8941,0.9059):part<1.5?vec3(0.2157,0.3294,0.4353):part<2.5?vec3(0.7255,0.7961,0.8235):part<3.5?vec3(0.1216,0.2039,0.2863):vec3(0.3882,0.7725,0.8588);gloss=0.630;}
   else if(s<65.){paint=part<.5?vec3(0.7569,0.6980,0.5804):part<1.5?vec3(0.9333,0.9137,0.8471):part<2.5?vec3(0.4902,0.5843,0.4627):part<3.5?vec3(0.3216,0.3529,0.3137):vec3(0.7020,0.8157,0.6353);gloss=0.320;}
   else if(s<70.){paint=part<.5?vec3(0.8157,0.7373,0.6078):part<1.5?vec3(0.9412,0.8941,0.8392):part<2.5?vec3(0.7608,0.5529,0.5020):part<3.5?vec3(0.4000,0.3569,0.3686):vec3(0.9765,0.8353,0.7412);gloss=0.680;}
   else if(s<75.){paint=part<.5?vec3(0.1412,0.1294,0.1765):part<1.5?vec3(0.3922,0.1451,0.2431):part<2.5?vec3(0.5882,0.4000,0.7608):part<3.5?vec3(0.0745,0.0863,0.1137):vec3(0.7098,0.5255,0.9608);gloss=0.200;}
   else if(s<80.){paint=part<.5?vec3(0.1882,0.2471,0.5137):part<1.5?vec3(0.3255,0.3961,0.6588):part<2.5?vec3(0.8941,0.4902,0.1961):part<3.5?vec3(0.1020,0.1608,0.2941):vec3(1.0000,0.6314,0.2314);gloss=0.540;}
   else if(s<85.){paint=part<.5?vec3(0.2510,0.2902,0.2941):part<1.5?vec3(0.3922,0.4431,0.4196):part<2.5?vec3(0.6824,0.5373,0.3216):part<3.5?vec3(0.1490,0.1765,0.1804):vec3(0.4941,0.6980,0.4706);gloss=0.220;}
   else if(s<90.){paint=part<.5?vec3(0.1216,0.4353,0.6275):part<1.5?vec3(0.1529,0.7098,0.7333):part<2.5?vec3(0.7725,0.8314,0.8745):part<3.5?vec3(0.1059,0.2314,0.3529):vec3(0.4588,0.9529,0.9137);gloss=0.530;}
   else if(s<95.){paint=part<.5?vec3(0.5451,0.4745,0.7373):part<1.5?vec3(0.2902,0.6353,0.6275):part<2.5?vec3(0.8863,0.8745,0.9294):part<3.5?vec3(0.3137,0.3098,0.4510):vec3(0.7412,0.9137,0.8549);gloss=0.580;}
   c=paint*(.40+.83*shade)+vec3(.22)*reflection*gloss+.075*edge;
   if(part>1.5&&part<2.5)c=paint*(.54+.73*shade)+paint*.30*reflection+.075*edge;
   if(part>3.5)c=paint*(.82+.24*shade)+.045*edge;
 }
 // coat.w: factory finish, player paint, or muted infantry lacquer.
 // Repaint faction lacquer too. Preserve dark joints, trim and the matte Z surface.
 if(coat.w>.5 && coat.w<1.5 && s>=17.){
   float panel=s<21.?s-17.:s<40.?s-21.:mod(s-40.,5.);
   if(s<21. && panel!=2.){
     float value=panel==0.?1.:panel==1.?1.23:.78;
     c=coat.rgb*value*(.47+.61*shade)+.085*reflection+.035*edge;
   }else if(s>=21. && panel<=1.){
     vec3 base=panel==0.?coat.rgb:mix(coat.rgb,vec3(.94),.24);
     c=base*(.40+.83*shade)+.18*reflection+.075*edge;
   }
 }
 if(coat.w>.5 && s<=3.){
   vec3 base=coat.rgb;
   if(coat.w>1.5)base=mix(base,vec3(.38,.42,.47),.42);
   if(s==2.)base=mix(base,vec3(.85,.89,.94),.22);
   if(s==3.)base*=.68;
   c=base*(.31+.95*steel)+.32*reflection+.09*edge;
 }
 if(coat.w>1.5 && s>=21.)c=mix(c,vec3(.42,.46,.51)*(.39+.87*shade),.32);
 if(s<5.||s>=17.)c=min(c,vec3(.88))+.12*(1.-exp(-max(c-.88,vec3(0.))*6.));
 if(accent<0.)c=mix(c,vec3(.065,.078,.09)*(.5+shade)+vec3(.44,.11,.025)*edge,-accent);
 else c=mix(c,vec3(1.,.34,.13),accent*(.23+.44*edge));
 gl_FragColor=vec4(mix(c,vec3(.73,.77,.81),ghost),1.);
 }`
const modelLoads=new Map(),meshOffsets=[]
function geometryAt(i){
 if(library[i])return library[i]
 const {start,packedModels}=meshOffsets[i],reader=new DataView(packedModels,start),nv=reader.getUint32(0,true),ni=reader.getUint32(4,true)
 const packed=new Int16Array(packedModels,start+8,nv*7)
 const p=new Float32Array(nv*3),n=new Float32Array(nv*3),m=new Float32Array(nv)
 for(let v=0;v<nv;v++){
  for(let k=0;k<3;k++){p[v*3+k]=packed[v*7+k]/8000;n[v*3+k]=packed[v*7+k+3]/32760}
  m[v]=packed[v*7+6]
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('finish',new T.BufferAttribute(m,1))
 const indexStart=start+8+nv*14
 // Copy index bytes into an aligned array; packed block boundaries need not be 4-byte aligned.
 g.setIndex(new T.BufferAttribute(new Uint32Array(packedModels.slice(indexStart,indexStart+ni*4)),1))
 const joints=new Float32Array(nv)
 const bindings=i<infantryStart?ranges[i]:ranges[infantrySlots[(i-infantryStart)%3]]
 bindings.forEach(([name,start],k)=>joints.fill(names.indexOf(name),start,bindings[k+1]?.[1]??nv))
 g.setAttribute('joint',new T.BufferAttribute(joints,1));g.computeBoundingBox()
 library[i]=g;return g
}
// Steel includes the chassis. Each subsequent set contributes 13 armour slots.
async function loadSet(id){
 const infantry=id==='infantry'
 const file=infantry?'infantry.gz':setMeta[id].file
 const packedModels=await readPack('src/'+file,file)
 const first=infantry?infantryStart:id===1?0:1+13*(id-1)
 const end=infantry?first+infantrySlots.length*factions.X.troops.length-1:id*13
 let start=0
 for(let i=first;i<=end;i++){
  meshOffsets[i]={start,packedModels}
  const reader=new DataView(packedModels,start)
  start+=8+reader.getUint32(0,true)*14+reader.getUint32(4,true)*4
 }
 if(start!==packedModels.byteLength)throw new Error('Armour asset table mismatch for '+file)
}
function ensureSet(id){
 if(!id)return
 if(!modelLoads.has(id))modelLoads.set(id,loadSet(id).catch(err=>{modelLoads.delete(id);throw err}))
 return modelLoads.get(id)
}
function dress(part,kit,i){
 part.geometry=geometryAt(plateIndex(kit,i))
 part.visible=!Array.isArray(kit)||!i||!!kit[i-1]
 applyFinish(part,kit,i)
}
async function load(){
 await Promise.all([ensureSet(1),ensureSet(2),ensureSet('infantry')])
 for(let i=0;i<14;i++){
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{coat:{value:new T.Vector4(0,0,0,0)},optics:{value:new T.Vector4(0,0,0,0)},accent:{value:0},bones:{value:transforms},ghost:{value:0}}})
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
 if(kit.color)unit.changeTroop=next=>{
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
