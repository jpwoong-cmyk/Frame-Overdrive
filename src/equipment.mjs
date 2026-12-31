// Frame Overdrive — original rigid equipment meshes. Local +Z points out of the emitter.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const catalogue=[
 ['cap','Head',['rockets','Mini rocket'],['rotary','Mini guns']],
 ['temple','Side head',['laser','Laser'],['scatter','Shotgun'],['ion','Plasma gun'],['auto','Machine gun']],
 ['shoulder','Shoulders',['salvo','Rocket launcher'],['tube','Bazooka']],
 ['arm','Forearms',['rattle','Machine gun'],['pulse','Plasma'],['twin','Shotgun']],
 ['core','Chest',['reactor','Plasma'],['impact','Burst impact']],
 ['shin','Forelegs',['speed','Speed'],['damp','Recoil damper'],['jump','Jump']]
]
const steel=0xbcc9d7,white=0xeaf1f4,iron=0x59687b,carbon=0x263040,dark=0x101625
const red=0xff4424,cyan=0x21e8ff,gold=0xffae24,violet=0xb06aff,lime=0x50ffc3
export const colours={rockets:red,rotary:gold,laser:cyan,scatter:red,ion:violet,auto:gold,salvo:red,tube:gold,rattle:gold,pulse:violet,twin:red,reactor:violet,impact:gold,speed:lime,damp:gold,jump:cyan}
const material=new T.ShaderMaterial({
 uniforms:{ghost:{value:0},pulse:{value:0}},
 vertexShader:`
 attribute vec3 paint;attribute float lightBand;
 varying vec3 hue;varying vec3 n;varying float hot;
 void main(){hue=paint;n=normalMatrix*normal;hot=lightBand;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,
 fragmentShader:`
 varying vec3 hue;varying vec3 n;varying float hot;uniform float ghost,pulse;
 void main(){
 vec3 v=normalize(n);float lambert=dot(v,normalize(vec3(-.45,.76,.68)));
 float band=.58+.18*lambert+.18*smoothstep(-.12,-.09,lambert)+.08*smoothstep(.55,.58,lambert);
 vec3 r=reflect(vec3(0.,0.,-1.),v);
 float shine=pow(max(0.,dot(r,normalize(vec3(.65,.6,.1)))),16.)+.74*pow(max(0.,dot(r,normalize(vec3(-.5,.65,.48)))),12.);
 float rim=pow(1.-abs(v.z),3.);
 vec3 c=hue*band+(.13+.28*hue)*shine+.18*rim;
 if(hot>.5)c=hue*(1.+pulse*.38)+vec3(.035+.34*pulse);
 gl_FragColor=vec4(mix(c,vec3(.73,.77,.81),ghost),1.);
 }`
})
// Bake the metal, trims and luminous inserts into one draw call per mount.
function build(id){
 const parts=[],e=colours[id]
 function add(g,c,x,y,z,rx=0,ry=0,rz=0){
  if(g.index)g=g.toNonIndexed()
  g.deleteAttribute('uv')
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
  const count=g.attributes.position.count,colors=new Float32Array(3*count)
  const rgb=new T.Color(c).convertLinearToSRGB()
  for(let i=0;i<count;i++)rgb.toArray(colors,3*i)
  g.setAttribute('paint',new T.BufferAttribute(colors,3))
  g.setAttribute('lightBand',new T.BufferAttribute(new Float32Array(count).fill(c===e?1:0),1))
  parts.push(g)
 }
 const block=(c,x,y,z,w,h,l,r=.012,rx=0,ry=0,rz=0)=>add(new RoundedBoxGeometry(w,h,l,1,r),c,x,y,z,rx,ry,rz)
 const tube=(c,x,y,z,r,l,k=16,end=r)=>add(new T.CylinderGeometry(end,r,l,k),c,x,y,z,Math.PI/2)
 function ring(x,y,z,r,c=e){
  tube(carbon,x,y,z,r,.035)
  tube(c,x,y,z+.018,r*.84,.014)
  tube(dark,x,y,z+.027,r*.63,.012)
 }
 function rails(x,y,z,w,h,l){
  block(carbon,x,y,z,w,h,l,.04)
  block(steel,x,y+.017,z-.022,w*1.04,h*.82,l*.83,.035)
  for(const s of [-1,1]){
   block(iron,x+s*w*.513,y,z-.014,.017,h*.43,l*.64,.007)
   block(e,x+s*w*.538,y+.012,z+.022,.012,h*.135,l*.34,.005)
  }
  block(white,x,y+h*.51,z-.042,w*.48,.023,l*.48)
 }
 function gatling(x,y,z,k){
  tube(iron,x,y,z,.114*k,.14*k,12)
  for(let i=0;i<5;i++){
   const a=i*Math.PI*.4,dx=x+k*.059*Math.cos(a),dy=y+k*.059*Math.sin(a)
   tube(steel,dx,dy,z+.164*k,.028*k,.348*k,10)
   tube(dark,dx,dy,z+.338*k,.021*k,.013*k,10)
  }
  for(const dz of [.057,.26])tube(carbon,x,y,z+dz*k,.105*k,.042*k,12)
  tube(e,x,y,z+.287*k,.098*k,.014*k,12)
  tube(iron,x,y,z+.304*k,.101*k,.022*k,12)
 }
 if(id==='rockets'||id==='rotary'){
  // The central channel leaves room for the Racing crest.
  block(iron,0,-.104,-.17,.74,.062,.116,.018)
  for(const s of [-1,1]){
   const x=.366*s
   block(carbon,x,-.107,.018,.16,.26,.232,.032)
   rails(x,0,-.034,.235,.206,.45)
   if(id==='rockets'){
    tube(iron,x,0,.197,.122,.153,12)
    ring(x,0,.264,.117)
    tube(e,x,0,.315,.074,.112,16,.018)
    for(let i=0;i<3;i++)block(carbon,x,.121,-.17+i*.059,.128,.028,.024)
   }else gatling(x,0,.163,.95)
  }
 }else if(['scatter','laser','ion','auto','rattle','pulse','twin'].includes(id)){
  const arm=['rattle','pulse','twin'].includes(id)
  const y=arm?.018:0
  block(iron,-.127,0,-.077,.236,.112,.181,.018)
  rails(0,y,-.084,.2,.21,.402)
  if(id==='scatter'||id==='twin'){
   for(const s of [-1,1]){
    tube(iron,0,y+s*.064,.171,.072,.29,12)
    tube(steel,0,y+s*.064,.239,.078,.134,12)
    ring(0,y+s*.064,.317,.071)
   }
   block(steel,0,y,.114,.201,.294,.088,.023)
   block(carbon,0,y,.112,.21,.037,.075)
  }else if(id==='ion'||id==='pulse'){
   tube(e,0,y,.178,.095,.25)
   for(let i=0;i<4;i++)tube(i===3?steel:iron,0,y,.082+i*.062,.12,.028)
   for(const s of [-1,1])block(white,s*.105,y,.22,.056,.085,.35,.024,-.09)
   tube(carbon,0,y,.303,.095,.059)
   tube(e,0,y,.34,.074,.038)
   tube(white,0,y,.359,.034,.006)
  }else if(id==='laser'){
   tube(iron,0,y,.138,.074,.223,12)
   tube(e,0,y,.213,.055,.19)
   for(const s of [-1,1])block(steel,0,y+s*.07,.237,.107,.055,.32,.017)
   tube(carbon,0,y,.355,.068,.063)
   tube(e,0,y,.393,.043,.021)
  }else if(id==='rattle'){
   gatling(0,y,.127,1.08)
   block(iron,0,-.124,-.05,.14,.105,.168,.012,-.23)
  }else{
   tube(carbon,0,y,.183,.069,.284)
   for(let i=0;i<4;i++)tube(steel,0,y,.129+i*.04,.082,.021)
   ring(0,y,.337,.08)
   block(carbon,0,.122,.012,.093,.059,.167)
   block(e,0,.124,.096,.055,.018,.012)
  }
 }else if(id==='salvo'||id==='tube'){
  block(iron,-.084,-.155,-.11,.314,.18,.31,.038)
  if(id==='salvo'){
   rails(0,0,-.014,.416,.31,.623)
   block(iron,0,0,.27,.427,.314,.101,.032)
   block(dark,0,0,.324,.387,.256,.02,.012)
   for(let x of [-.123,0,.123])for(let y of [-.06,.06]){
    tube(steel,x,y,.344,.056,.05,12)
    tube(carbon,x,y,.373,.047,.023)
    tube(e,x,y,.398,.036,.063,12,.01)
   }
   for(let i=0;i<4;i++)block(iron,0,.167,-.165+i*.055,.222,.023,.028)
  }else{
   tube(carbon,0,0,.023,.16,.913,16)
   tube(steel,0,0,-.107,.186,.476,12)
   for(let z of [-.346,-.17,.081,.269])tube(iron,0,0,z,.191,.046,12)
   tube(e,0,0,.207,.169,.041)
   tube(steel,0,0,.41,.19,.173,12,.213)
   ring(0,0,.5,.203)
   tube(iron,0,0,-.43,.203,.093,12,.165)
   block(iron,0,.196,.031,.091,.067,.222)
  }
 }else if(id==='reactor'||id==='impact'){
  tube(iron,0,0,-.044,.203,.206,8)
  tube(steel,0,0,.036,.219,.082,id==='reactor'?12:6)
  tube(carbon,0,0,.09,.17,.052)
  if(id==='reactor'){
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    block(white,-.146*Math.sin(a),.146*Math.cos(a),.129,.064,.053,.096,.011,0,0,a)
   }
   tube(e,0,0,.121,.118,.037,24)
   tube(iron,0,0,.145,.088,.023)
   add(new T.SphereGeometry(.069,20,10),e,0,0,.156)
  }else{
   tube(e,0,0,.123,.146,.036,6)
   tube(iron,0,0,.157,.113,.089,6)
   tube(steel,0,0,.204,.094,.03,6)
   tube(e,0,0,.226,.046,.013,6)
   for(const s of [-1,1])block(steel,.192*s,0,.074,.087,.177,.157,.022)
  }
 }else{
  block(iron,-.075,0,0,.255,.18,.149,.029)
  block(carbon,0,0,0,.169,.366,.181,.03)
  if(id==='speed'){
   for(let i of [-1,1]){
    const y=.073*i
    block(steel,0,y,-.082,.185,.123,.385,.039,.16)
    tube(iron,0,y-.019,-.287,.075,.094,12,.065)
    tube(e,0,y-.019,-.34,.054,.02)
    block(e,.096,y,-.072,.012,.033,.212,.004,.16)
   }
  }else if(id==='jump'){
   for(const z of [-.082,.082]){
    block(white,0,.018,z,.161,.302,.143,.027)
    block(iron,0,-.13,z,.149,.075,.137)
    add(new T.CylinderGeometry(.053,.079,.105,12),carbon,0,-.207,z)
    add(new T.CylinderGeometry(.066,.066,.018,12),e,0,-.26,z)
    block(e,.081,.028,z,.013,.17,.03)
   }
  }else{
   for(const y of [-.165,.165])block(white,.041,y,0,.204,.088,.224,.023)
   add(new T.CylinderGeometry(.052,.052,.28,16),steel,.094,0,0)
   for(let i=-2;i<=2;i++)add(new T.CylinderGeometry(.079,.079,.026,16),i%2?iron:e,.094,i*.048,0)
  }
 }
 const g=mergeGeometries(parts);g.computeBoundingBox()
 for(const part of parts)part.dispose()
 return g
}
const meshes=new Map()
export function item(id){
 if(!meshes.has(id))meshes.set(id,build(id))
 return new T.Mesh(meshes.get(id),material.clone())
}

const gearKey='frame-overdrive.equipment.v1'
const paired=zone=>!['cap','core'].includes(zone)
const sides=zone=>paired(zone)?['L','R']:['']
const slots=catalogue.flatMap(([zone,label,...entries])=>sides(zone).map(side=>({zone,side,key:zone+side,entries})))
const $=id=>document.getElementById(id)
export function storage({renderer,body,rest,draw,armour,trial}){
 const held={},controls=[],undo=[]
 const saved=()=>{
  try{return JSON.parse(localStorage.getItem(gearKey))||{}}catch{return {}}
 }
 const savedLoad=saved()
 let load={}
 for(const {key,entries} of slots)if(entries.some(([id])=>id===savedLoad[key]))load[key]=savedLoad[key]
 const count=id=>Object.values(load).filter(x=>x===id).length
 const summary={}
 let lastItem=''
 function commit(next){
  undo.push(load);if(undo.length>50)undo.shift()
  load=next;sync()
 }
 function sync(){
  for(const {key} of slots){
   if(held[key]?.name===load[key])continue
   if(held[key]){
    body.remove(held[key]);held[key].material.dispose();delete held[key]
   }
   if(load[key]){
    const obj=item(load[key]);obj.name=load[key];obj.matrixAutoUpdate=false
    held[key]=obj;body.add(obj)
   }
  }
  for(const {btn,key,id,side,label} of controls){
   const on=load[key]===id
   btn.setAttribute('aria-pressed',on)
   btn.textContent=side?(on?'✓ ':'')+side:on?'Remove':'Equip'
   btn.title=(on?'Remove ':'Equip ')+label
  }
  const used=Object.keys(load).length
  $('gearCount').textContent=used+' / 10'
  $('stow').disabled=!used;$('undoGear').disabled=!undo.length
  for(const [zone,el] of Object.entries(summary))el.textContent=sides(zone).filter(s=>load[zone+s]).length+' / '+sides(zone).length
  try{localStorage.setItem(gearKey,JSON.stringify(load))}catch{}
  draw()
 }
 // Use the same geometry and shader as the mounted item.
 function portrait(id){
  const tmp=new T.Scene(),obj=item(id),pivot=new T.Group()
  obj.position.copy(obj.geometry.boundingBox.getCenter(new T.Vector3())).negate()
  pivot.add(obj);tmp.add(pivot);pivot.rotation.set(.32,-.88,0)
  const size=new T.Box3().setFromObject(pivot,true).getSize(new T.Vector3())
  const r=Math.max(size.x/1.42,size.y)*.56
  const cam=new T.OrthographicCamera(-r*1.42,r*1.42,r,-r,.1,10);cam.position.z=3
  renderer.render(tmp,cam)
  const image=document.createElement('canvas');image.width=180;image.height=127
  image.getContext('2d').drawImage(renderer.domElement,0,0,180,127)
  obj.material.dispose()
  return image
 }
 renderer.setSize(180,127,false)
 const filter=$('zone')
 for(const [zone,title,...entries] of catalogue){
  filter.add(new Option(title,zone))
  const section=document.createElement('section'),h=document.createElement('h3')
  section.dataset.zone=zone;h.textContent=title
  summary[zone]=document.createElement('small');h.append(summary[zone]);section.append(h)
  for(const [id,name] of entries){
   const row=document.createElement('div')
   row.className='gear';row.dataset.item=id
   const info=document.createElement('div')
   const titleNode=document.createElement('strong')
   titleNode.textContent=name;info.append(titleNode)
   if(zone==='shin'){
    const extra=document.createElement('small')
    extra.textContent={speed:'+12% sprint speed',damp:'−25% recoil',jump:'+30% jump height'}[id]
    info.append(extra)
   }
   row.append(portrait(id),info)
   for(const side of sides(zone)){
    const key=zone+side,btn=document.createElement('button')
    const label=[title,name,side==='L'?'left':side==='R'?'right':''].join(' ').trim()
    btn.dataset.slot=key;btn.setAttribute('aria-label',label)
    btn.onclick=()=>{
     const next={...load}
     if(next[key]===id)delete next[key];else next[key]=id
     lastItem=next[key]||''
     commit(next)
    }
    controls.push({btn,key,id,side,label});row.append(btn)
   }
   section.append(row)
  }
  $('stock').append(section)
 }
 filter.onchange=()=>{
  for(const part of $('stock').children)part.hidden=!!filter.value&&part.dataset.zone!==filter.value
  $('stock').scrollTop=0
 }
 $('stow').onclick=()=>commit({})
 $('undoGear').onclick=()=>{if(undo.length){load=undo.pop();sync()}}
 $('gearTest').onclick=()=>{
  if(filter.value&&filter.value!=='shin')return trial('fire')
  const preview={jump:'jump',speed:'run',damp:'fire'}
  if(count(lastItem)&&(!filter.value||preview[lastItem]))return trial(preview[lastItem]||'fire')
  trial(count('jump')?'jump':count('speed')?'run':'fire')
 }
 sync()
 return fitted(held,()=>load,armour,rest)
}

// Both combatants use the same sockets, with separate meshes and independent poses.
export function fitOpponent(body,load,outfit,rest){
 const held={}
 for(const [key,id] of Object.entries(load)){
  const node=item(id)
  node.matrixAutoUpdate=false
  held[key]=node
  body.add(node)
 }
 return fitted(held,()=>load,()=>outfit,rest)
}

function fitted(held,read,armour,rest){
 const count=id=>Object.values(read()).filter(x=>x===id).length
 const axis=new T.Vector3(0,0,1)
 const attach=(node,bone,offset,rot,size,side,pose)=>{
  const p=offset.add(rest[bone])
  node.matrix.compose(p,rot,new T.Vector3(side*size,size,size)).premultiply(pose[bone])
  node.matrixWorldNeedsUpdate=true
 }
 const v=(...xyz)=>new T.Vector3(...xyz)
 return {
  mounts:()=>slots.filter(s=>held[s.key]&&s.zone!=='shin').map(s=>({
   key:s.key,id:read()[s.key],mesh:held[s.key],
   label:catalogue.find(row=>row[0]===s.zone)[1]+(s.side?' '+s.side:'')
  })),
  effects:()=>({speed:count('speed'),damp:count('damp'),jump:count('jump'),left:!!read().armL,right:!!read().armR}),
  active:()=>Object.keys(read()).length>0,
  update(pose,ghost,recoil,air,running,flashes){
   const set=armour()
   for(const {zone,key,side} of slots){
    const n=held[key];if(!n)continue
    const s=side==='R'?-1:1,b=side==='R'?1:0,q=new T.Quaternion()
    n.material.uniforms.ghost.value=ghost
    n.material.uniforms.pulse.value=zone==='shin'?(n.name==='jump'?air:n.name==='speed'?running:recoil):flashes?flashes[key]||0:Math.max(0,recoil)
    if(zone==='cap')attach(n,'Head',v(0,set[0]===2?1.135:set[0]?1.045:.956,.05),q,1,1,pose)
    if(zone==='temple')attach(n,'Head',v(s*(set[1+b]?.822:.682),.462,.146),q,.88,s,pose)
    if(zone==='core')attach(n,'Spine',v(0,.628,set[4]?.496:.352),q,1,1,pose)
    if(zone==='shoulder')attach(n,'Guard.'+side,v(s*(set[5+b]?.457:.369),set[5+b]?.196:.099,-.063),q,.94,s,pose)
    if(zone==='arm'||zone==='shin'){
     const arm=zone==='arm',bone=(arm?'Forearm.':'Shin.')+side,end=(arm?'Hand.':'Foot.')+side
     const down=rest[end].clone().sub(rest[bone]).normalize()
     if(arm)q.setFromUnitVectors(axis,down)
     else q.setFromUnitVectors(v(0,-1,0),down)
     const offset=down.multiplyScalar(arm?.27:.235)
     const extent=arm?(set[7+b]?.347:.248):(set[9+b]?.355:.252)
     offset.add(v(extent*s,0,0).applyQuaternion(q))
     attach(n,bone,offset,q,arm?1.08:1,s,pose)
    }
   }
  }
 }
}
