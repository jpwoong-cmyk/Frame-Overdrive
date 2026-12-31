import {paints,colour,isHex,finishName,mountKit,saveKey,readPaint,factions,infantrySlots,infantryStart,modelIndex} from './roster.mjs'
import {previewEyes} from './optics.mjs'
import {createArena} from './arena.mjs'
import {storage,fitOpponent,readGear} from './equipment.mjs'
import {startField} from './field.mjs'
import {lightRig} from './field-rig.mjs'
import {fieldLoad} from './field-loadout.mjs'
import {readPack} from './assets.mjs'
const inValley=new URLSearchParams(location.search).get('mode')==='valley'
let shelf,arena
import * as T from 'three'
const $=id=>document.getElementById(id), canvas=$('view')
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const paths={home:'M4 10a8 8 0 1 1 2 8M4 4v6h6',left:'M10 6 4 12l6 6M5 12h15',right:'m14 6 6 6-6 6M4 12h15',minus:'M5 12h14',plus:'M5 12h14M12 5v14',expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5'}
for(const [id,d] of Object.entries(paths)) $(id).innerHTML=icon(d)
const clamp=T.MathUtils.clamp,rad=T.MathUtils.degToRad
const groups=[['Head',['Helmet cap','Temples','Jaw']],['Upper body',['Torso','Shoulders','Forearms']],['Lower body',['Knees','Feet']]]
const paired=[2,6,8,10,12],checks=[],bars=[],counts=[],pieces=[],library=[]
const buttons=[...document.querySelectorAll('[data-a]')]
let zoom=1,yaw=53,pitch=7,panX=0,panY=0,focus=null,frame=0,ready=false
let width,height,span,offset
const scene=new T.Scene(),rig=new T.Group(),body=new T.Group(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,100)
camera.position.z=15
scene.add(rig);rig.add(body);body.position.y=-1.74
let renderer
function draw(){
 if(!ready||frame)return
 frame=requestAnimationFrame(now=>{
  if(arena?.active()){
   frame=0
   arena.render(now,width,height);if(!$('results').open)draw()
   return
  }
  moveRobot(now)
  frame=0
  const jumpView=clip==='jump'&&!statue
  const fit=jumpView?1.26:shelf?.effects().heavy?1.22:shelf?.active()?1.09:1
  const h=span/zoom*fit,w=h*width/height
  Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
  camera.updateProjectionMatrix()
  rig.rotation.set(rad(pitch),rad(yaw),0,'XYZ')
  rig.position.set(panX,panY+offset*fit/zoom-(jumpView?.39:shelf?.active()?.085:0),0)
  if(focus){
   const v=focus.clone().applyEuler(rig.rotation)
   rig.position.x-=v.x;rig.position.y-=v.y
  }
  renderer.render(scene,camera);if(playing&&!statue)draw()
  $('scale').value=Math.round(zoom*100)+'%'
  $('minus').disabled=zoom<=.55;$('plus').disabled=zoom>=4
  for(const el of buttons)el.setAttribute('aria-pressed',Math.abs(Math.sin(rad(yaw-Number(el.dataset.a))/2))<.002)
 })
}
function size(){
 width=canvas.clientWidth;height=canvas.clientHeight
 if(!width||!height)return
 renderer.setSize(width,height,false)
 const top=width<590?Math.min(59,height*.125):Math.min(68,height*.08)
 const bottom=height-document.querySelector('footer').getBoundingClientRect().top+10
 span=Math.max(4.04*height/(height-top-bottom),3.62*height/width)
 offset=(bottom-top)*span/(2*height)
 draw()
}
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
 if(coat.w>.5 && s<=3.){
   vec3 base=coat.rgb;
   if(coat.w>1.5)base=mix(base,vec3(.38,.42,.47),.42);
   if(s==2.)base=mix(base,vec3(.85,.89,.94),.22);
   if(s==3.)base*=.68;
   c=base*(.31+.95*steel)+.32*reflection+.09*edge;
 }
 if(coat.w>1.5 && s>=21.)c=mix(c,vec3(.42,.46,.51)*(.39+.87*shade),.32);
 if(s<5.||s>=17.)c=min(c,vec3(.88))+.12*(1.-exp(-max(c-.88,vec3(0.))*6.));
 c=mix(c,vec3(1.,.34,.13),accent*(.23+.44*edge));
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
function paint(material,v,troop=false){
 const u=material.uniforms.coat.value
 if(!troop&&(!v||v===1)){u.set(0,0,0,0);return}
 const n=parseInt((troop?v:colour(v)).slice(1),16)
 u.set((n>>16)/255,((n>>8)&255)/255,(n&255)/255,troop?2:1)
}
function dress(part,kit,i){
 part.geometry=geometryAt(modelIndex(kit,i))
 const player=Array.isArray(kit)
 part.visible=!player||!i||!!kit[i-1]
 paint(part.material,player?kit[i-1]:kit.color,!!kit.color)
}
async function load(){
 $('status').textContent='Loading armour…'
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
function thumbnail(target,id,v){
 const obj=pieces[id].clone();obj.geometry=geometryAt(id);obj.visible=true;obj.material=obj.material.clone();obj.material.uniforms.bones.value=names.map(()=>new T.Matrix4());const box=obj.geometry.boundingBox
 paint(obj.material,v)
 const tmp=new T.Scene(),pivot=new T.Group()
 obj.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-1)
 tmp.add(pivot);pivot.add(obj)
 pivot.rotation.set(.21,-.62,0)
 const extent=new T.Box3().setFromObject(pivot,true).getSize(new T.Vector3())
 const r=Math.max(extent.x,extent.y)*.59
 const cam=new T.OrthographicCamera(-r,r,r,-r,.01,8);cam.position.z=4
 renderer.render(tmp,cam)
 target.width=target.height=112
 target.getContext('2d').drawImage(canvas,0,0,112,112);obj.material.dispose()
}
function setZoom(next,x=0,y=0){
 const old=zoom
 zoom=clamp(next,.55,4)
 panX+=x*span/height*(1/zoom-1/old)
 panY+=y*span/height*(1/zoom-1/old)
 constrain()
}
function constrain(){
 const k=1.75+span/zoom*.22
 panX=clamp(panX,-k,k);panY=clamp(panY,-k,k);draw()
}
function reset(angle=53){
 focus=null;yaw=angle;pitch=6;zoom=1;panX=panY=0;draw()
}
function inspect(ids){
 statue=true;updateTransport()
 reset(0)
 const box=pieces[ids[0]].geometry.boundingBox.clone()
 for(const id of ids)box.union(pieces[id].geometry.boundingBox)
 focus=box.getCenter(new T.Vector3()).add(body.position)
 const ext=box.getSize(new T.Vector3())
 zoom=clamp(Math.min(2.8,3.15/ext.y,span*width/height*.75/ext.x),1,3)
 if(ids[0]===2)yaw=-46
 if(ids[0]===12)pitch=18
 draw()
}
import setMeta from './set-meta.json'
const thumbs=new Map(),rows=[],history=[]
let {outfit,last}=readPaint(window)
function apply(next){
 if(next.every((v,i)=>v===outfit[i]))return
 history.push([outfit,last.slice()])
 if(history.length>50)history.shift()
 outfit=next
 outfit.forEach((v,i)=>{if(v)last[i]=v})
 refresh()
}
function refresh(){
 const full=outfit.every(v=>v===outfit[0])?outfit[0]:-1
 $('factionName').textContent=full===0?'BARE FRAME':'STEEL-02'
 updateStatus()
 for(const id of ['fullSet','motionSet'])$(id).value=isHex(full)?'custom':String(full)
 if(full>1||isHex(full))$('paintAll').value=colour(full)

 let total=0
 for(let i=1;i<=13;i++){
  const v=outfit[i-1],select=checks[i]
  dress(pieces[i],outfit,i)
  select.value=isHex(v)?'custom':String(v)
  select.previousElementSibling.value=colour(v)
  bars[i].style.background=colour(v)
  if(v)total++
 }
 for(const {label,ids} of counts)label.textContent=ids.filter(x=>pieces[x].visible).length+' / '+ids.length
 const previousSize=renderer.getSize(new T.Vector2());let thumbnailSized=false
 for(const {ids,thumb} of rows){
  const ctx=thumb.getContext('2d')
  ctx.clearRect(0,0,112,112)
  const unique=[...new Set(ids.map(id=>outfit[id-1]))]
  unique.forEach((v,k)=>{
   ctx.globalAlpha=v?1:.28
   const w=unique.length===1?112:73
   const idx=ids[0]+'/'+(v||1)
   if(!thumbs.has(idx)){
    if(!thumbnailSized){renderer.setSize(112,112,false);thumbnailSized=true}
    const tmp=document.createElement('canvas');thumbnail(tmp,ids[0],v);thumbs.set(idx,tmp)
    if(thumbs.size>120)thumbs.delete(thumbs.keys().next().value)
   }
   ctx.drawImage(thumbs.get(idx),k*39,k*16+(112-w)*.25,w,w)
  })
 }
 if(thumbnailSized)renderer.setSize(previousSize.x,previousSize.y,false)
 $('count').innerHTML='<strong>'+total+'</strong> / 13'
 $('equip').disabled=total===13;$('clear').disabled=total===0
 $('undo').disabled=!history.length
 try{localStorage.setItem(saveKey,JSON.stringify({outfit,last}))}catch{}
 if(ready)size()
 else draw()
}
function addPaintOptions(el){
 for(let i=1;i<paints.length;i++)el.add(new Option(paints[i],i))
 el.add(new Option('Custom','custom'))
 el.add(new Option('Bare',0))
}
function bindPicker(input,slot){
 // Preview as the native picker moves, commit a single undo step when it closes.
 const desired=()=>outfit.map((v,i)=>!slot||i+1===slot?input.value:v)
 input.oninput=()=>{
  const next=desired()
  for(let i=1;i<=13;i++)dress(pieces[i],next,i)
  draw()
 }
 input.onchange=()=>apply(desired())
}
function panel(){
 let index=1
 for(const [title,names] of groups){
  const h=document.createElement('h3'),all=[]
  h.textContent=title;const label=document.createElement('small');h.append(label)
  $('list').append(h);counts.push({label,ids:all})
  for(const name of names){
   const ids=paired.includes(index)?[index,index+1]:[index],row=document.createElement('div')
   all.push(...ids);index+=ids.length
   row.className='row'
   const inspectBtn=document.createElement('button'),thumb=document.createElement('canvas')
   inspectBtn.className='inspect';inspectBtn.title='Inspect '+name.toLowerCase()
   inspectBtn.setAttribute('aria-label',inspectBtn.title)
   inspectBtn.append(thumb,name);thumb.width=thumb.height=112
   rows.push({thumb,ids})
   inspectBtn.onclick=()=>inspect(ids)
   inspectBtn.onpointerenter=e=>{if(e.pointerType==='mouse'){ids.forEach(i=>pieces[i].material.uniforms.accent.value=.6);draw()}}
   inspectBtn.onpointerleave=()=>{ids.forEach(i=>pieces[i].material.uniforms.accent.value=0);draw()}
   row.append(inspectBtn)
   for(const id of ids){
    const el=document.createElement('select'),side=ids.length===1?'':(ids[0]===id?'L':'R')
    const box=document.createElement('div')
    box.className='choice'+(!side?' single':'')
    const label=(side==='L'?'Left ':side==='R'?'Right ':'')+name.toLowerCase()
    el.setAttribute('aria-label',label)
    if(side)box.innerHTML='<b>'+side+'</b>'
    const picker=document.createElement('input')
    picker.type='color';picker.className='swatch';picker.title='Custom paint for '+label
    picker.setAttribute('aria-label',picker.title)
    bindPicker(picker,id);addPaintOptions(el)
    el.onchange=()=>{
     if(el.value==='custom'){el.value=isHex(outfit[id-1])?'custom':String(outfit[id-1]);picker.click();return}
     apply(outfit.map((v,i)=>i===id-1?Number(el.value):v))
    }
    checks[id]=el;box.append(picker,el);row.append(box)
    bars[id]=document.createElement('div');$('meter').append(bars[id])
   }
   $('list').append(row)
  }
 }
 bindPicker($('paintAll'))
 for(const id of ['fullSet','motionSet']){
  const el=$(id)
  el.add(new Option('Mixed paint',-1,true,false));el.options[0].disabled=true
  addPaintOptions(el)
  el.onchange=()=>{
   if(el.value==='custom'){
    if(id==='motionSet')$('showArmour').click()
    refresh();$('paintAll').click();return
   }
   if(+el.value>=0)apply(Array(13).fill(+el.value))
  }
 }
 $('clear').onclick=()=>apply(Array(13).fill(0))
 $('equip').onclick=()=>apply(last.slice())
 $('undo').onclick=()=>{if(history.length){[outfit,last]=history.pop();refresh()}}
 refresh()
}
function controls(){
 const pointers=new Map()
 const point=e=>[e.clientX,e.clientY]
 function measure(){
  const [a,b]=pointers.values()
  return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:[...a,0]
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{if(arena?.active())return;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,point(e))}
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
 canvas.onpointermove=e=>{
  if(arena?.active()||!pointers.has(e.pointerId))return
  const [x,y,d]=measure();pointers.set(e.pointerId,point(e))
  const [u,v,f]=measure()
  if(pointers.size>1||e.shiftKey||e.buttons===2){
   if(d>0&&f>0)setZoom(zoom*f/d,width/2-x,y-height/2+offset*height/span)
   panX+=(u-x)*span/height/zoom;panY-=(v-y)*span/height/zoom;constrain()
  }else{
   yaw+=(u-x)*.48;pitch=clamp(pitch+(v-y)*.36,-73,78);draw()
  }
 }
 canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  if(arena?.active())return
  setZoom(zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-200,200)*.0018),width/2-e.clientX,e.clientY-height/2+offset*height/span)
 },{passive:false})
 canvas.ondblclick=()=>{if(!arena?.active())reset()}
 $('left').onclick=()=>{yaw-=30;draw()};$('right').onclick=()=>{yaw+=30;draw()}
 $('plus').onclick=()=>setZoom(zoom*1.2);$('minus').onclick=()=>setZoom(zoom/1.2)
 $('home').onclick=()=>reset()
 buttons.forEach(el=>el.onclick=()=>reset(Number(el.dataset.a)))
 $('expand').onclick=()=>{
  const open=!document.querySelector('main').classList.toggle('wide')
  $('expand').setAttribute('aria-expanded',open)
  $('expand').title=(open?'Hide':'Show')+' controls'
  $('expand').setAttribute('aria-label',$('expand').title)
  $('expand').innerHTML=icon(open?paths.expand:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5')
 }
 window.addEventListener('keydown',e=>{
  if(arena?.active())return
  if(["INPUT","SELECT"].includes(e.target.tagName)||e.ctrlKey||e.altKey||e.metaKey)return
  switch(e.key){
   case 'ArrowRight':yaw+=10;break
   case 'ArrowLeft':yaw-=10;break
   case 'ArrowDown':pitch=clamp(pitch+8,-73,78);break
   case 'ArrowUp':pitch=clamp(pitch-8,-73,78);break
   case '=':case '+':setZoom(zoom*1.2);break
   case '-':setZoom(zoom/1.2);break
   case 'Home':case '0':reset();break
   case 'Escape':if(document.querySelector('main').classList.contains('wide'))$('expand').click();else reset();break
   default:return
  }
  e.preventDefault();draw()
 })
}
import {names,rest,ranges,solve,modes,clipPace,braceHeavy} from './kinematics.mjs'
const transforms=names.map(()=>new T.Matrix4())
let clip='walk',phase=0,lastTick=0,rate=1,overlay=false,statue=false
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
const joints=new T.Group(),shadows=[]
const qUp=new T.Vector3(0,1,0)
const boneLinks=[['Hips','Spine'],['Spine','Head'],['Head','Crown']]
for(const side of ['.L','.R']){
 for(const [from,to] of [['Spine','UpperArm'],['UpperArm','Forearm'],['Forearm','Hand'],['Hand','Grip'],['Hips','Thigh'],['Thigh','Shin'],['Shin','Foot'],['Foot','Toe'],['UpperArm','Pad']]){
  boneLinks.push([from==='Spine'||from==='Hips'?from:from+side,to+side])
 }
}
const markers={},sticks=[]
const center=new T.Vector3()
function displayMesh(geo,color,layer){
 const node=new T.Mesh(geo,new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true}))
 node.renderOrder=layer;joints.add(node);return node
}
function guide(){
 body.add(joints)
 const sphere=new T.SphereGeometry(1,12,8),line=new T.CylinderGeometry(1,1,1,8)
 for(const k of new Set(boneLinks.flat())){
  const a=displayMesh(sphere,0x702310,5),b=displayMesh(sphere,0xffebcf,6)
  a.scale.setScalar(.047);b.scale.setScalar(.029);markers[k]=[a,b]
 }
 for(const [a,b] of boneLinks){
  for(const [size,col,order] of [[.024,0x842f17,3],[.014,0xff6934,4]]){
   const m=displayMesh(line,col,order);m.scale.set(size,1,size);sticks.push({a,b,m})
  }
 }
 const grid=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{slide:{value:0}},
 vertexShader:'varying vec2 coord;void main(){coord=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 coord;uniform float slide;
 void main(){
  vec2 p=coord+vec2(0.,-slide);
  vec2 f=abs(fract(p-.5)-.5)/max(vec2(.0001),fwidth(p));
  float v=1.-smoothstep(.1,.96,min(f.x,f.y));
  float a=(1.-smoothstep(1.,6.,length(coord*vec2(1.,.7))))*.22;
  gl_FragColor=vec4(.27,.36,.44,v*a);
 }`})
 const floor=new T.Mesh(new T.PlaneGeometry(15,19),grid)
 floor.rotation.x=-Math.PI/2;floor.position.y=-.01;floor.renderOrder=-1
 body.add(floor)
 return floor
}
let floor
function moveRobot(now){
 const effects=shelf.effects()
 const sprint=clip==='run'||clip==='runFire'
 const pace=clipPace(clip,effects)
 if(playing&&lastTick&&!statue){
  phase+=Math.min(.09,(now-lastTick)/1000)*rate*pace*60/modes[clip].frames
  if(phase>=1){floorOffset=(floorOffset+modes[clip].stride)%1;phase%=1}
 }
 lastTick=now
 const {matrices,p,recoil,air,brace}=solve(clip,phase,effects)
 const eyes=pieces[0].material.uniforms.optics.value
 if(statue)eyes.setScalar(0)
 else previewEyes(eyes,clip,phase,brace,recoil)
 if(statue){for(const k of names){matrices[k]=new T.Matrix4();p[k]=rest[k].clone()}if(effects.heavy)braceHeavy(matrices,p);}
 names.forEach((k,i)=>transforms[i].copy(matrices[k]))
 const pose=(name,x,y,z)=>new T.Vector3(x,y,z).add(rest[name]).applyMatrix4(transforms[names.indexOf(name)])
 p.Crown=pose('Head',0,.55,0)
 for(const side of ['.L','.R']){
  const sign=side==='.L'?1:-1
  p['Grip'+side]=pose('Hand'+side,.085*sign,-.232,.095)
  p['Toe'+side]=pose('Foot'+side,.045*sign,-.18,.36)
  p['Pad'+side]=pose('Guard'+side,.25*sign,.07,0)
  const a=p['Foot'+side],s=shadows[sign===1?2:1]
  s.position.x=a.x;s.position.z=a.z+.055
  s.material.uniforms.a.value=.78*Math.exp(-5*Math.max(0,a.y-.307))
 }
 floor.material.uniforms.slide.value=(statue?0:modes[clip].stride*phase+floorOffset)
 floor.visible=pitch>0&&!statue
 joints.visible=overlay&&!statue
 if(joints.visible){
  for(const [k,pair] of Object.entries(markers))pair.forEach(node=>node.position.copy(p[k]))
  for(const {a,b,m} of sticks){
   m.position.lerpVectors(p[a],p[b],.5)
   m.scale.y=p[a].distanceTo(p[b])
   m.quaternion.setFromUnitVectors(qUp,center.subVectors(p[b],p[a]).normalize())
  }
 }
 for(const obj of pieces)obj.material.uniforms.ghost.value=joints.visible?.56:0
 shelf.update(matrices,joints.visible?.56:0,statue?0:recoil,statue?0:air,sprint&&!statue?.7:0)
 syncScrubber()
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
 const unit={model,gear,pose:combatPose(bones,parts,pads,gear)}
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
  for(const part of parts){
   part.material.uniforms.ghost.value=0
   part.material.uniforms.accent.value=live.flash||0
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
function syncScrubber(){
 const f=Math.floor(.00001+phase*modes[clip].frames)
 $('timecode').textContent=String(f).padStart(3,'0')+' / '+String(modes[clip].frames).padStart(3,'0')
 $('timeline').value=Math.round(phase*modes[clip].frames*10)
}
let floorOffset=0
function updateStatus(){
 const v=outfit.every(id=>id===outfit[0])?outfit[0]:-1
 const finish=v===-1?'Mixed':finishName(v)
 const motion=statue?'Garage':modes[clip].label+(playing?'':' · Paused')
 $('status').textContent=(v===1||v===0?'':finish+' · ')+motion
}
function updateTransport(){
 $('play').innerHTML=playing?icon('M8 5v14M16 5v14')+'Pause':icon('M6 4l13 8-13 8Z')+'Play'
 $('play').setAttribute('aria-label',playing?'Pause':'Play')
 $('timeline').max=modes[clip].frames*10;syncScrubber()
 $('bones').setAttribute('aria-pressed',overlay)
 $('bones').textContent=overlay?'Skeleton on':'Skeleton off'
 for(const n of document.querySelectorAll('[data-clip]'))n.setAttribute('aria-pressed',n.dataset.clip===clip)
 $('readout').textContent=modes[clip].label+'  /  '+(modes[clip].frames/60/clipPace(clip,shelf.effects())).toFixed(2)+' s'
 updateStatus()
 lastTick=0;draw()
}
function changeClip(key){
 clip=key;phase=0;floorOffset=0;playing=true;statue=false
 if(key==='eyes'){
  reset(0);pitch=0
  focus=new T.Vector3(0,2.92,.19).add(body.position)
  zoom=Math.min(3.6,span*width/height/1.92)
 }else if(focus)reset(50)
 updateTransport()
}
function setTab(motion){
 $('storage').hidden=true;$('showStorage').setAttribute('aria-pressed',false)
 $('motion').hidden=!motion;$('armour').hidden=motion
 $('showMotion').setAttribute('aria-pressed',motion)
 $('showArmour').setAttribute('aria-pressed',!motion)
 if(motion&&statue){statue=false;reset(50)}
 updateTransport()
}
function motionControls(){
 floor=guide()
 $('prev').innerHTML=icon('M6 5v14M18 5 9 12l9 7Z')
 $('next').innerHTML=icon('M18 5v14M6 5l9 7-9 7Z')
 $('showArmour').onclick=()=>setTab(false)
 $('showMotion').onclick=()=>setTab(true)
 $('showStorage').onclick=()=>{
  $('armour').hidden=$('motion').hidden=true
  $('storage').hidden=false
  $('showStorage').setAttribute('aria-pressed',true)
  for(const id of ['showMotion','showArmour'])$(id).setAttribute('aria-pressed',false)
  statue=true;$('headZoom').setAttribute('aria-pressed',false);reset(24);updateTransport()
 }
 $('headZoom').onclick=()=>{const btn=$('headZoom'),on=btn.getAttribute('aria-pressed')!=='true';btn.setAttribute('aria-pressed',on);reset(24);if(on){statue=true;const loc=$('zone').value,detail={arm:[1.95,.45,1.72,3.4],shoulder:[2.35,.12,2.0,3.35],shin:[.62,.07,2.15,2.9],core:[1.95,.15,2.4,2.8]}[loc]||[3.17,.13,2.9,2.08];focus=new T.Vector3(0,detail[0],detail[1]).add(body.position);zoom=Math.min(detail[2],span*width/height/detail[3]);draw()}}
 for(const [key,mode] of Object.entries(modes)){
  const btn=document.createElement('button')
  btn.dataset.clip=key;btn.textContent=mode.label;btn.onclick=()=>changeClip(key)
  $('clips').append(btn)
 }
 $('play').onclick=()=>{playing=!playing;updateTransport()}
 $('bones').onclick=()=>{overlay=!overlay;updateTransport()}
 $('speed').onchange=e=>{rate=Number(e.target.value)}
 $('timeline').oninput=e=>{phase=Number(e.target.value)/(modes[clip].frames*10);playing=false;updateTransport()}
 for(const id of ['prev','next'])$(id).onclick=()=>{
  const total=modes[clip].frames
  const step=Math.round(phase*total)+(id==='prev'?-1:1)
  if(step<0)floorOffset=(floorOffset-modes[clip].stride)%1
  if(step>=total)floorOffset=(floorOffset+modes[clip].stride)%1
  phase=((step+total)%total)/total
  playing=false;updateTransport()
 }
 window.addEventListener('keydown',e=>{
  if(arena?.active())return
  if(e.altKey||e.ctrlKey||e.metaKey||['INPUT','SELECT'].includes(e.target.tagName))return
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();$('play').click()}
  if(e.key.toLowerCase()==='b')$('bones').click()
  if(/^[1-8]$/.test(e.key)){setTab(true);changeClip(Object.keys(modes)[+e.key-1])}
 })
 updateTransport()
}

// A new document gives the two modes their own renderer, animation loop and input handlers.
function navigate(field){
 const url=new URL(location.href)
 if(field)url.searchParams.set('mode','valley')
 else url.searchParams.delete('mode')
 url.hash=''
 location.assign(url)
}
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
async function deploy(){
 $('loading').hidden=false
 const opts={alpha:false,antialias:true,powerPreference:'high-performance'}
 const gl=canvas.getContext('webgl2',opts)
 if(gl){
  renderer=new T.WebGLRenderer({canvas,context:gl,...opts})
  await load()
  shadow(0,0,6.6,5,.34)
  for(const s of [-1,1])shadow(s*.56,.06,1.78,2.35,.79)
 }
 const full=outfit.every(id=>id===outfit[0])?outfit[0]:-1
 const name=full===0?'Bare frame':'STEEL-02'
 const loadout=fieldLoad(readGear())
 return startField({canvas,renderer,name,load:loadout,garage:()=>navigate(false),
   rig:(kit,gear)=>gl?buildOpponent(kit??outfit,gear):lightRig(gear)})
}
async function boot(){
 if(inValley)return deploy()
 $('launchField').onclick=()=>navigate(true)
 if(!canvas.getContext('webgl2',{alpha:true,antialias:true})){
  $('launchField').disabled=false
  $('error').hidden=false
  $('error').textContent='The garage needs WebGL 2. Deploy to valley to play in overhead mode.'
  $('enter').disabled=true
  return
 }
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setSize(112,112,false)
 await load()
 shadow(0,0,6.6,5,.34)
 for(const s of [-1,1])shadow(s*.56,.06,1.78,2.35,.79)
 panel()
 shelf=storage({renderer,body,rest,draw,armour:()=>mountKit(outfit),trial:key=>{setTab(true);changeClip(key)}})
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
 ready=true;size();controls();motionControls()
 const posePlayer=combatPose(transforms,pieces,shadows,shelf)
 arena=createArena({body,rig,renderer,shelf,posePlayer,buildOpponent,draw,size,
  prepare:()=>{joints.visible=false;floor.visible=false},
  resume:()=>{lastTick=0;for(const part of pieces)part.material.uniforms.accent.value=0}
 })
 new ResizeObserver(size).observe(canvas)
 canvas.addEventListener('webglcontextrestored',draw)
 $('showArmour').click()
 $('launchField').disabled=false
}
boot().catch(e=>{
 console.error(e)
 $('loading').hidden=true
 if(inValley){
  $('error').hidden=false
  $('error').textContent='Valley unavailable. Check the scenery files and reload. '
  const back=document.createElement('button')
  back.textContent='Return to garage';back.onclick=()=>navigate(false);$('error').append(back)
  return
 }
 $('status').textContent='Garage unavailable'
 $('error').hidden=false
 $('error').textContent=location.protocol==='file:'&&!window.FRAME_ASSETS
  ?'Use the hosted garage or the offline build. This page needs a web server to read the armour files.'
  :'Unable to start the garage. Check the armour files, reload, and make sure WebGL 2 is available.'
})
