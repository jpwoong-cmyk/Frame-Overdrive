// Frame Overdrive — original rigid equipment meshes. Local +Z points out of the emitter.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {headGrade01,crownPair,crownPlacement} from './head-arsenal.mjs'
import {sideGrade01,sidePair,legacySide,buildSideWeapon} from './side-arsenal.mjs'
import {armGrade01,heavyGun,heavyOffset,heavySpeed,buildArmWeapon,isUtility} from './arm-arsenal.mjs'
import {shoulderGrade01,buildShoulderWeapon} from './shoulder-arsenal.mjs'
const grade01={...headGrade01,...sideGrade01,...armGrade01,...shoulderGrade01}
export const catalogue=[
 ['cap','Head · Grade 01',['rattler01','Rattler'],['ironfang01','Ironfang'],['spark01','Spark'],['ember01','Ember'],['pulse01','Pulse']],
 ['temple','Side Head · Grade 01',...Object.entries(sideGrade01).map(([id,v])=>[id,v.name])],
 ['shoulder','Shoulders · Grade 01',...Object.entries(shoulderGrade01).map(([id,v])=>[id,v.name])],
 ['arm','Forearms · Grade 01',...Object.entries(armGrade01).map(([id,v])=>[id,v.name])],
 ['core','Chest',['reactor','Plasma'],['impact','Burst impact']],
 ['shin','Forelegs · Sets',['speed','Speed'],['damp','Recoil damper'],['jump','Jump']]
]
const steel=0xbcc9d7,white=0xeaf1f4,iron=0x59687b,carbon=0x263040,dark=0x101625
const red=0xff4424,cyan=0x21e8ff,gold=0xffae24,violet=0xb06aff,lime=0x50ffc3
export const colours={...Object.fromEntries(Object.entries({...sideGrade01,...armGrade01,...shoulderGrade01}).map(([id,v])=>[id,v.accent])),rattler01:0xe9aa44,ironfang01:0xff8e45,spark01:0x37d4fa,ember01:0xffa23e,pulse01:0xb58aff,rockets:red,rotary:gold,laser:cyan,scatter:red,ion:violet,auto:gold,salvo:red,tube:gold,rattle:gold,pulse:violet,twin:red,reactor:violet,impact:gold,speed:lime,damp:gold,jump:cyan}
const material=new T.ShaderMaterial({
 uniforms:{ghost:{value:0},pulse:{value:0},spin:{value:0},wear:{value:0}},
 vertexShader:`
 attribute vec3 paint;attribute float lightBand;attribute float rotor;uniform float spin;
 varying vec3 hue;varying vec3 n;varying float hot;
 void main(){float a=spin*rotor;mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 p=vec3(turn*position.xy,position.z);vec3 no=vec3(turn*normal.xy,normal.z);hue=paint;n=normalMatrix*no;hot=lightBand;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
 `,
 fragmentShader:`
 varying vec3 hue;varying vec3 n;varying float hot;uniform float ghost,pulse,wear;
 void main(){
 vec3 v=normalize(n);float lambert=dot(v,normalize(vec3(-.45,.76,.68)));
 float band=.58+.18*lambert+.18*smoothstep(-.12,-.09,lambert)+.08*smoothstep(.55,.58,lambert);
 vec3 r=reflect(vec3(0.,0.,-1.),v);
 float shine=pow(max(0.,dot(r,normalize(vec3(.65,.6,.1)))),16.)+.74*pow(max(0.,dot(r,normalize(vec3(-.5,.65,.48)))),12.);
 float rim=pow(1.-abs(v.z),3.);
 vec3 c=hue*band+(.13+.28*hue)*shine+.18*rim;
 if(hot>.5)c=hue*(1.+pulse*.38)+vec3(.035+.34*pulse);
 c=mix(c,c*vec3(.47,.43,.37),wear*.75);gl_FragColor=vec4(mix(c,vec3(.73,.77,.81),ghost),1.);
 }`
})
// Bake the metal, trims and luminous inserts into one draw call per mount.
function build(id){
 const parts=[],exportParts=[],e=colours[id];let rotating=0
 function add(g,c,x,y,z,rx=0,ry=0,rz=0){
  if(g.index)g=g.toNonIndexed()
  g.deleteAttribute('uv')
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
  const count=g.attributes.position.count,colors=new Float32Array(3*count)
  const rgb=new T.Color(c).convertLinearToSRGB()
  for(let i=0;i<count;i++)rgb.toArray(colors,3*i)
  g.setAttribute('paint',new T.BufferAttribute(colors,3))
  g.setAttribute('lightBand',new T.BufferAttribute(new Float32Array(count).fill(c===e?1:0),1))
  g.setAttribute('rotor',new T.BufferAttribute(new Float32Array(count).fill(rotating),1))
  if(typeof window==='undefined')exportParts.push({paint:c,rotor:rotating,vertices:Array.from(g.attributes.position.array),normals:Array.from(g.attributes.normal.array)})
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
 const baseBlock=block,baseTube=tube;
 if(shoulderGrade01[id]){buildShoulderWeapon(id,{add,block,tube})}else if(armGrade01[id]){buildArmWeapon(id,{add,block,tube,rotate:value=>rotating=value})}else if(sideGrade01[id]){buildSideWeapon(id,{add,block,tube})}else if(headGrade01[id]){
 const steel=0xb4c0cc,bright=0xe3eaf0,gun=0x4a5664,dark=0x242d36,black=0x10171e,brass=0x987a52;
 const block=(paint,x,y,z,w,h,d,bevel=.02,rx=0,ry=0,rz=0)=>baseBlock(paint,x,y,z,w,h,d,bevel,rx,ry,rz);
 const tube=(paint,x,y,z,rad,len,sides=16,other=rad)=>baseTube(paint,x,y,z,rad,len,sides,other);
 const bolt=(x,y,z,rad=.016)=>tube(black,x,y,z,rad,.016,6);
 const ring=(paint,x,y,z,rad,thick)=>add(new T.TorusGeometry(rad,thick,6,24),paint,x,y,z);
 const vent=(x,y,z,w,depth=.021)=>block(black,x,y,z,w,.012,depth,.004);
 const crownBase=(w=.20)=>{block(dark,0,-.127,-.10,w,.075,.28,.026);block(gun,0,-.086,-.10,w*.8,.085,.215,.021);block(steel,0,-.158,-.10,w*.88,.03,.246,.012);};
 const topBase=(w=.27)=>{block(gun,0,-.137,-.16,w,.078,.36,.022);block(dark,0,-.094,-.17,w*.8,.085,.26,.022);for(let x of [-1,1])block(steel,x*w*.43,-.13,-.16,.043,.075,.29,.012);};
 if(id==="rattler01"){
  topBase(.285);block(dark,0,0,-.125,.245,.232,.355,.045);block(steel,0,.018,-.127,.238,.185,.29,.038);
  block(gun,0,.123,-.175,.158,.047,.196,.012);block(bright,0,.149,-.175,.118,.013,.143,.005);
  for(let x of [-1,1]){block(gun,x*.123,-.013,-.132,.028,.112,.253,.01);for(let j=0;j<5;j++)vent(x*.140,.034-j*.022,-.132,.013,.17);block(e,x*.141,.062,-.202,.016,.026,.071,.005)}
  tube(gun,0,0,.055,.125,.075,16);tube(bright,0,0,.104,.115,.035,16);tube(black,0,0,.139,.097,.039,16);
  rotating=1;
  tube(dark,0,0,.30,.031,.35,12);
  for(let j=0;j<6;j++){let a=j*Math.PI/3,x=.069*Math.cos(a),y=.069*Math.sin(a);tube(gun,x,y,.302,.026,.36,12);tube(steel,x,y,.32,.021,.305,12);tube(bright,x,y,.478,.028,.043,12);tube(black,x,y,.503,.016,.009,14)}
  for(let z of [.172,.372]){tube(dark,0,0,z,.108,.038,16);ring(steel,0,0,z+.024,.095,.009);}
  tube(gun,0,0,.448,.030,.04,12);
  rotating=0;
 }else if(id==="ironfang01"){
  topBase(.345);block(dark,0,0,-.15,.318,.28,.40,.048);block(steel,0,.073,-.13,.31,.17,.32,.035);
  block(bright,0,.143,-.17,.217,.049,.26,.015);block(gun,0,-.105,-.08,.285,.075,.24,.018);
  for(let x of [-1,1]){block(gun,x*.15,.004,-.13,.073,.224,.32,.027);block(bright,x*.181,.047,-.12,.024,.11,.22,.01);for(let j=0;j<4;j++)block(black,x*.198,-.01,-.21+j*.05,.012,.077,.021,.005);block(e,x*.187,.094,-.18,.012,.028,.09,.005);}
  block(gun,0,0,.14,.295,.263,.14,.035);
  // open-sided shroud with four distinct angular armour rails
  for(let x of [-1,1]){block(steel,x*.143,0,.294,.071,.24,.289,.025);block(dark,x*.148,0,.422,.072,.196,.06,.014)}
  rotating=1;tube(black,0,0,.356,.041,.38,12);
  for(let j=0;j<4;j++){let a=j*Math.PI/2,x=.081*Math.cos(a),y=.081*Math.sin(a);tube(gun,x,y,.326,.038,.43,14);tube(steel,x,y,.402,.033,.30,14);tube(bright,x,y,.54,.044,.06,14);tube(black,x,y,.574,.024,.011,16)}
  for(let z of [.237,.462]){tube(dark,0,0,z,.135,.047,12);ring(brass,0,0,z+.028,.12,.008)}
  rotating=0;
 }else if(id==="spark01"){
  crownBase(.195);block(dark,0,0,-.145,.214,.205,.34,.039);block(steel,.012,.038,-.153,.188,.133,.29,.035);
  block(bright,.098,.035,-.14,.039,.104,.22,.014);
  tube(gun,0,0,.095,.093,.22);tube(e,0,0,.175,.071,.185);
  for(let z of [.10,.18,.259]){tube(dark,0,0,z,.099,.036,12);ring(steel,0,0,z+.02,.089,.008)}
  for(let x of [-1,1])block(bright,x*.101,0,.207,.035,.082,.258,.015);
  tube(steel,0,0,.348,.104,.102,12,.086);tube(dark,0,0,.397,.078,.014,14);ring(e,0,0,.404,.057,.009);tube(black,0,0,.407,.038,.008,16);
  for(let j=0;j<3;j++)block(black,.12,.045,-.24+j*.068,.014,.07,.029,.005);
 }else if(id==="ember01"){
  crownBase(.25);block(dark,.014,0,-.118,.275,.25,.36,.047);block(steel,.026,.061,-.135,.255,.15,.298,.038);
  block(bright,.109,.105,-.151,.13,.057,.23,.015);
  block(gun,.144,-.018,-.11,.055,.173,.285,.018);
  for(let j=0;j<5;j++)block(black,.177,-.01,-.235+j*.055,.012,.093,.026,.004);
  tube(gun,0,0,.102,.122,.185,12);tube(e,0,0,.205,.083,.20,16);
  for(let z of [.132,.187,.242,.296]){tube(brass,0,0,z,.109,.025,12);ring(gun,0,0,z+.01,.101,.008)}
  for(let x of [-1,1])block(steel,x*.115,.025,.205,.045,.134,.29,.022);
  tube(dark,0,0,.351,.132,.14,12,.113);tube(steel,0,0,.419,.135,.057,12);
  tube(black,0,0,.452,.102,.015,16);ring(e,0,0,.46,.084,.015);tube(black,0,0,.465,.055,.015,18);
 }else{
  crownBase(.19);block(dark,.012,0,-.148,.205,.205,.36,.027);block(steel,.012,.04,-.14,.195,.147,.31,.023);
  block(bright,.105,.056,-.143,.043,.126,.247,.01);
  for(let j=0;j<3;j++)block(black,.131,.02,-.22+j*.068,.012,.076,.03,.004);
  tube(dark,0,0,.117,.071,.26,12);tube(e,0,0,.224,.047,.30,16);
  for(let z of [.10,.216,.328]){tube(gun,0,0,z,.088,.037,12);ring(steel,0,0,z+.02,.076,.008)}
  for(let x of [-1,1]){block(steel,x*.081,.018,.279,.041,.071,.475,.009);block(dark,x*.089,-.023,.365,.035,.044,.306,.006);block(e,x*.104,.017,.263,.007,.026,.205,.004)}
  tube(gun,0,0,.508,.071,.131,12);tube(steel,0,0,.573,.078,.051,12);tube(black,0,0,.601,.057,.014,12);ring(e,0,0,.608,.043,.009);tube(black,0,0,.611,.025,.008,16);
 }
 }else if(id==='rockets'||id==='rotary'){
  // The central channel leaves room for raised crown crests.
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
 const g=mergeGeometries(parts);g.computeBoundingBox();if(typeof window==='undefined')g.userData.parts=exportParts
 for(const part of parts)part.dispose()
 return g
}
const meshes=new Map()
export function item(id){
 if(!meshes.has(id))meshes.set(id,build(id))
 const mesh=new T.Mesh(meshes.get(id),material.clone());return mesh
}

const gearKey='frame-overdrive.equipment.v1'
const paired=zone=>!['cap','core','temple','shin'].includes(zone)
const sides=zone=>paired(zone)?['L','R']:['']
const slots=catalogue.flatMap(([zone,label,...entries])=>sides(zone).map(side=>({zone,side,key:zone+side,entries})))
// Resolve the logical loadout into independently posed, independently firing meshes.
// capL and capR exist only while the single head-slot selection is a two-cannon set.
export function physicalMounts(load){
 const heavy=load.armL===heavyGun&&load.armR===heavyGun
 return slots.flatMap(({zone,side,key})=>{
  const id=load[key];if(!id)return [];if(zone==='arm'&&id===heavyGun)return heavy&&side==='R'?[{zone,side:'',key:'armHeavy',id}]:[]
  if(zone==='cap'&&crownPair(id))return ['L','R'].map(side=>({zone,side,key:'cap'+side,id}))
  if(zone==='shin')return ['L','R'].map(side=>({zone,side,key:'shin'+side,id}))
  if(zone==='temple'&&sidePair(id))return ['L','R'].map(side=>({zone,side,key:'temple'+side,id}))
  return [{zone,side,key,id}]
 })
}
const $=id=>document.getElementById(id)
// Garage and field use the same catalogue, migration and paired-slot rules.
export function readGear(){
 const saved=()=>{
  try{return JSON.parse(localStorage.getItem(gearKey))||{}}catch{return {}}
 }
 const savedLoad=saved()
 let load={}
 for(const {key,entries} of slots)if(entries.some(([id])=>id===savedLoad[key]))load[key]=savedLoad[key]
 // Recover earlier crown prototypes; convert an old temple selection into its matching named pair.
 if(!load.cap){const x=[savedLoad.templeL,savedLoad.templeR].find(crownPair);if(x)load.cap=x}
 if(!load.temple){const legacy=[savedLoad.templeL,savedLoad.templeR].find(x=>legacySide[x]);if(legacy)load.temple=legacySide[legacy]}
 for(const key of ['armL','armR'])if(!load[key]&&savedLoad[key]){const mapped={rattle:'striker01',pulse:'nova01',aegis01:'boulder01',sever01:'technician01'}[savedLoad[key]];if(mapped)load[key]=mapped}
 if(load.armL===heavyGun||load.armR===heavyGun){load.armL=load.armR=heavyGun}
 for(const key of ['shoulderL','shoulderR'])if(!load[key]){const mapped={salvo:'hail01',tube:'vanguard01'}[savedLoad[key]];if(mapped)load[key]=mapped}
 if(!load.shin){const mapped=[savedLoad.shinL,savedLoad.shinR].find(id=>['speed','damp','jump'].includes(id));if(mapped)load.shin=mapped}
 return load
}
export function rememberGear(load){
 try{localStorage.setItem(gearKey,JSON.stringify(load));return true}catch{return false}
}
export function storage({renderer,body,rest,draw,armour,trial}){
 const held={},controls=[],undo=[]
 let load=readGear()
 const count=id=>Object.values(load).filter(x=>x===id).length
 const summary={}
 let lastItem=''
 function commit(next){
  undo.push(load);if(undo.length>50)undo.shift()
  load=next;sync()
 }
 function sync(){
  const desired=Object.fromEntries(physicalMounts(load).map(({key,id})=>[key,id]))
  for(const key of Object.keys(held)){
   if(held[key].name===desired[key])continue
   body.remove(held[key]);held[key].traverse(o=>{if(o.material)o.material.dispose();if(o!==held[key]&&o.geometry)o.geometry.dispose()});delete held[key]
  }
  for(const [key,id] of Object.entries(desired)){
   if(held[key])continue
   const obj=item(id);obj.name=id;obj.visible=false;obj.matrixAutoUpdate=false
   held[key]=obj;body.add(obj)
  }
  for(const {btn,key,id,side,label} of controls){
   const on=side==='Both'?load.armL===id&&load.armR===id:load[key]===id
   btn.setAttribute('aria-pressed',on)
   btn.textContent=side==='Both'?(on?'Remove both':'Equip both'):side==='Pair'?(on?'Remove pair':'Equip pair'):side?(on?'✓ ':'')+side:on?'Remove':'Equip'
   btn.title=(on?'Remove ':'Equip ')+label
  }
  const used=Object.keys(load).length
  $('gearCount').textContent=used+' / 8 slots'
  $('stow').disabled=!used;$('undoGear').disabled=!undo.length
  for(const [zone,el] of Object.entries(summary))el.textContent=sides(zone).filter(s=>load[zone+s]).length+' / '+sides(zone).length
  rememberGear(load)
  draw()
 }
 // Use the same geometry and shader as the mounted item.
 function portrait(id){
  const tmp=new T.Scene(),obj=item(id),pivot=new T.Group()
  if(crownPair(id)){
   const right=item(id)
   for(const [node,side] of [[obj,'L'],[right,'R']]){const place=crownPlacement(side);node.position.set(place.x,place.y,0);node.rotation.z=place.roll;node.scale.x=place.sign}
   pivot.add(obj,right)
   const box=new T.Box3().setFromObject(pivot,true);const center=box.getCenter(new T.Vector3())
   obj.position.sub(center);right.position.sub(center)
  }else{obj.position.copy(obj.geometry.boundingBox.getCenter(new T.Vector3())).negate();pivot.add(obj)}
  tmp.add(pivot);pivot.rotation.set(.32,-.88,0)
  const size=new T.Box3().setFromObject(pivot,true).getSize(new T.Vector3())
  const r=Math.max(size.x/1.42,size.y)*.56
  const cam=new T.OrthographicCamera(-r*1.42,r*1.42,r,-r,.1,10);cam.position.z=3
  renderer.render(tmp,cam)
  const image=document.createElement('canvas');image.width=180;image.height=127
  image.getContext('2d').drawImage(renderer.domElement,0,0,180,127)
  pivot.traverse(o=>{if(o.material)o.material.dispose();if(o!==pivot&&o!==obj&&o.parent===obj&&o.geometry)o.geometry.dispose()})
  return image
 }
 renderer.setSize(180,127,false)
 const filter=$('zone')
 for(const [zone,title,...entries] of catalogue){
  filter.add(new Option(title,zone))
  const section=document.createElement('section'),h=document.createElement('h3')
  section.dataset.zone=zone;h.textContent=title
  summary[zone]=document.createElement('small');h.append(summary[zone]);section.append(h)
  let lastType=''
  for(const [id,name] of entries){
   if(sideGrade01[id]&&sideGrade01[id].type!==lastType){
    lastType=sideGrade01[id].type
    const sub=document.createElement('div');sub.className='weaponGroup';sub.textContent=lastType+' · 2 sets';section.append(sub)
   }
   const row=document.createElement('div')
   row.className='gear';row.dataset.item=id
   const info=document.createElement('div')
   const titleNode=document.createElement('strong')
   titleNode.textContent=name;info.append(titleNode)
   if(grade01[id]){
    const q=grade01[id],label=armGrade01[id]||shoulderGrade01[id]||sidePair(id)?q.variant:(crownPair(id)?'Crown pair':'Centre mount'),rate=(1/(q.period+(q.barrels||q.sustain?0:q.charge))).toFixed(1)
    const hit=q.kind==='spread'||q.volley?q.damage+'×'+q.count+' dmg':q.damage+' dmg'
    const lines=q.kind==='guard'?[label,'50% damage absorption at full durability','300 durability · automatic guard']:q.kind==='repair'?[label,'30 HP/s · 4.5u range','360 repair reserve · allies only']: [label+' · Range '+q.range+'u',hit+' · '+rate+'/s · '+Math.round(q.charge*1000)+'ms charge','Heat +'+q.heat+'% / shot'];if(q.heavy)lines.push('Right forearm · both slots reserved · −42% movement');
    for(const [j,x] of lines.entries()){
     const el=document.createElement('small');if(j)el.className='gradeStats';el.textContent=x;info.append(el)
    }
   }
   if(zone==='shin'){
    const extra=document.createElement('small')
    extra.textContent={speed:'+24% sprint speed / set',damp:'−50% recoil / set',jump:'+60% jump height / set'}[id]
    info.append(extra)
   }
   row.append(portrait(id),info)
   for(const side of id===heavyGun?['Both']:crownPair(id)||sidePair(id)||zone==='shin'?['Pair']:sides(zone)){
    const key=side==='Both'?'armHeavy':zone+(side==='Pair'?'':side),btn=document.createElement('button')
    const label=[title,name,side==='L'?'left':side==='R'?'right':side==='Pair'?'pair':side==='Both'?'both forearms':''].join(' ').trim()
    btn.dataset.slot=key;btn.setAttribute('aria-label',label)
    btn.onclick=()=>{
     const next={...load}
     if(id===heavyGun){if(next.armL===id&&next.armR===id){delete next.armL;delete next.armR}else next.armL=next.armR=id}
     else{if(zone==='arm'&&(next.armL===heavyGun||next.armR===heavyGun)){delete next.armL;delete next.armR}if(next[key]===id)delete next[key];else next[key]=id}
     lastItem=id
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
  $('rackFoot').firstElementChild.textContent=filter.value==='shin'?'Forelegs equip as a matched set.':filter.value==='arm'?'Colossus reserves both forearms.':filter.value==='shoulder'?'Equip each shoulder independently.':'Tap equipped gear again to remove.'
 }
 $('stow').onclick=()=>commit({})
 $('undoGear').onclick=()=>{if(undo.length){load=undo.pop();sync()}}
 $('gearTest').onclick=()=>{
  if(filter.value&&filter.value!=='shin')return trial('fire')
  const preview={jump:'jump',speed:'run',damp:'fire'}
  if(count(lastItem)&&(!filter.value||preview[lastItem]))return trial(preview[lastItem]||'fire')
  trial(count('jump')?'jump':count('speed')?'run':'fire')
 }
 filter.value='arm';filter.onchange()
 sync()
 const rack=fitted(held,()=>load,armour,rest)
 rack.inCombat=on=>{for(const m of Object.values(held))m.visible=on}
 return rack
}

// Both combatants use the same sockets, with separate meshes and independent poses.
export function fitOpponent(body,load,outfit,rest){
 const held={}
 for(const {key,id} of physicalMounts(load)){
  const node=item(id)
  node.matrixAutoUpdate=false;node.name=id
  held[key]=node
  body.add(node)
 }
 return fitted(held,()=>load,()=>outfit,rest)
}

function fitted(held,read,armour,rest){
 const count=id=>Object.values(read()).filter(x=>x===id).length+(read().shin===id?1:0)
 const axis=new T.Vector3(0,0,1)
 const attach=(node,bone,offset,rot,size,side,pose)=>{
  const p=offset.add(rest[bone])
  node.matrix.compose(p,rot,new T.Vector3(side*size,size,size)).premultiply(pose[bone])
  node.matrixWorldNeedsUpdate=true
 }
 const v=(...xyz)=>new T.Vector3(...xyz)
 return {
  mounts:()=>physicalMounts(read()).filter(s=>held[s.key]&&s.zone!=='shin').map(s=>({
   key:s.key,id:s.id,mesh:held[s.key],
   label:(s.zone==='cap'?(s.side?'Crown':'Top head'):s.zone==='temple'?'Side head':catalogue.find(row=>row[0]===s.zone)[1])+(s.side?' '+s.side:'')
  })),
  effects:()=>({speed:count('speed'),damp:count('damp'),jump:count('jump'),left:!!read().armL&&!isUtility(armGrade01[read().armL]),right:!!read().armR&&!isUtility(armGrade01[read().armR]),heavy:read().armL===heavyGun&&read().armR===heavyGun,boulderLeft:read().armL==='boulder01',boulderRight:read().armR==='boulder01',techLeft:read().armL==='technician01',techRight:read().armR==='technician01',mobility:read().armL===heavyGun?heavySpeed:1}),
  active:()=>Object.keys(read()).length>0,
  update(pose,ghost,recoil,air,running,flashes,utilities){
   const set=armour()
   for(const {zone,key,side} of physicalMounts(read())){
    const n=held[key];if(!n)continue
    const s=side==='R'?-1:1,b=side==='R'?1:0,q=new T.Quaternion()
    n.material.uniforms.ghost.value=ghost
    if(grade01[n.name]?.barrels)n.material.uniforms.spin.value+=(n.name===heavyGun&&flashes?(flashes[key]||0):(flashes?.[key]||recoil||0))*.48
    n.material.uniforms.pulse.value=zone==='shin'?(n.name==='jump'?air:n.name==='speed'?running:recoil):flashes?flashes[key]||0:Math.max(0,recoil)
    const u=utilities?.[key];n.material.uniforms.wear.value=n.name==='boulder01'&&u?1-u.remaining/u.spec.capacity:0
    if(u)n.material.uniforms.pulse.value=u.pose*(n.name==='boulder01'?u.remaining/u.spec.capacity:1)
    if(zone==='cap'){
     // Twin crown sockets straddle the crest; never use the temple/ear anchor.
     if(side){
      const place=crownPlacement(side)
      q.setFromAxisAngle(axis,place.roll)
      attach(n,'Head',v(place.x,(set[0]===2?1.04:set[0]>=3?1.055:set[0]?1.015:.955)+place.y,.05),q,1,place.sign,pose)
     }
     else attach(n,'Head',v(0,set[0]===2?1.135:set[0]>=3?1.13:set[0]?1.045:.956,.05),q,1,1,pose)
    }
    if(zone==='temple')attach(n,'Head',v(s*(set[1+b]?.822:.682),.462,.146),q,.88,s,pose)
    if(zone==='core')attach(n,'Spine',v(0,.628,set[4]?.496:.352),q,1,1,pose)
    if(zone==='shoulder')attach(n,'Guard.'+side,v(s*(set[5+b]?.457:.369),set[5+b]?.196:.099,-.063),q,.94,s,pose)
    if(key==='armHeavy'){if(pose.HeavyWeapon){n.matrix.copy(pose.HeavyWeapon);n.matrixWorldNeedsUpdate=true}else attach(n,'Spine',v(...heavyOffset),q,1,1,pose);continue}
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
