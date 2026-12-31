// Original Grade 01 forearm equipment. Game prototype statistics, not physical specifications.
import * as T from 'three'
export const armGrade01={
 colossus01:{name:'Colossus',type:'Heavy Gatling',variant:'Two-handed heavy rotary',kind:'tracer',period:.108,charge:.65,sustain:true,barrels:6,range:35,damage:33,heat:5,cooling:13,kick:.28,speed:85,accent:0xffb44b,heavy:true},
 striker01:{name:'Striker',type:'Machine gun',variant:'Standard assault gun',kind:'tracer',period:.13,charge:.075,sustain:true,range:31,damage:13,heat:4.5,cooling:22,kick:.15,speed:78,accent:0xe9b44c},
 boulder01:{name:'Boulder Fist',type:'Reactive armour',variant:'Reinforced impact gauntlet',kind:'guard',period:1,charge:0,range:0,damage:0,heat:0,cooling:0,kick:0,accent:0xe4aa5c,capacity:300,absorb:.5},
 technician01:{name:'Mechanics Technician',type:'Repair support',variant:'Field service manipulator',kind:'repair',period:1,charge:0,range:4.5,damage:0,heat:0,cooling:0,kick:0,accent:0x59eab7,capacity:360,rate:30},
 nova01:{name:'Nova',type:'Plasma',variant:'Reactor cannon',kind:'orb',period:.6,charge:.25,range:31,damage:66,heat:22,cooling:22,kick:.4,speed:31,size:.26,accent:0xac82ff},
 prism01:{name:'Prism',type:'Laser',variant:'Precision beam emitter',kind:'beam',period:.27,charge:.14,range:47,damage:27,heat:11,cooling:24,kick:.09,accent:0x69f0ba}
}
export const isUtility=spec=>spec?.kind==='guard'||spec?.kind==='repair'
export const heavyGun='colossus01',heavySpeed=.58
export const heavyOffset=[0,.23,.70]
// The wrist anchors are expressed relative to the common weapon origin, +Z forward.
export const heavyWrists={L:[.40,-.04,.12],R:[-.35,-.13,-.36]}
export const armMuzzle=(id,i=0)=>{
 if(id===heavyGun){const a=i*Math.PI/3;return [.145*Math.cos(a),.145*Math.sin(a),1.23]}
 return {striker01:[0,0,.69],boulder01:[0,0,.39],technician01:[0,0,.46],nova01:[0,0,.59],prism01:[0,0,.76]}[id]
}
export function buildArmWeapon(id,{add,block,tube,rotate}){
 const a=armGrade01[id].accent,steel=0xb4c0cc,bright=0xe7edf2,grey=0x586675,graphite=0x303c49,dark=0x141d26,bronze=0xa48b56
 const ring=(c,x,y,z,r,t=.012)=>add(new T.TorusGeometry(r,t,8,24),c,x,y,z)
 const port=(x,y,z,r)=>{tube(dark,x,y,z,r,.02,16);ring(grey,x,y,z+.012,r*.86,.009)}
 const grip=(x,y,z)=>{block(graphite,x,y,z,.09,.095,.23,.025);for(let i=0;i<4;i++)block(dark,x,y+.045,z-.078+i*.052,.096,.013,.023,.004)}
 const saddle=()=>{block(graphite,-.16,0,-.07,.26,.19,.29,.031);block(steel,-.236,0,-.07,.105,.145,.23,.02);block(grey,-.135,0,.065,.21,.13,.09,.018)}
 const housing=(w,h,l,z=-.09)=>{
  block(graphite,0,0,z,w,h,l,.042)
  block(steel,.01,.052,z-.01,w*.96,h*.65,l*.8,.033)
  block(bright,.035,h*.51,z-.03,w*.54,.037,l*.61,.009)
  for(let i=0;i<4;i++)block(dark,w*.52,-.025,z-.14+i*.079,.017,.083,.029,.005)
  block(a,w*.53,.08,z-.06,.013,.031,l*.42,.006)
 }
 if(id===heavyGun){
  // Oversized six-way rotating cluster and separate support handle / rear grip.
  block(graphite,0,0,-.285,.64,.56,.62,.083)
  block(steel,0,.124,-.29,.62,.31,.56,.06)
  block(bright,0,.285,-.31,.39,.064,.41,.023)
  block(grey,0,-.23,-.29,.56,.18,.47,.05)
  for(const x of [-1,1]){
   block(grey,x*.325,.028,-.26,.09,.37,.48,.027)
   block(steel,x*.369,.075,-.26,.042,.237,.40,.016)
   for(let i=0;i<5;i++)block(dark,x*.394,-.025,-.44+i*.09,.018,.14,.047,.006)
   block(a,x*.398,.124,-.28,.017,.035,.21,.005)
  }
  tube(graphite,0,0,.105,.303,.20,12);tube(steel,0,0,.204,.29,.052,16);ring(bronze,0,0,.233,.268,.014)
  // Hand support rails are fixed to the rear housing, not to the rotor.
  block(grey,-.28,-.20,-.33,.32,.13,.25,.029);grip(-.35,-.13,-.19)
  // Rear mounting saddle: the gun stays mechanically seated on the dominant forearm.
  block(graphite,-.245,-.12,-.58,.19,.17,.35,.032)
  block(steel,-.342,-.135,-.60,.075,.19,.28,.026)
  block(grey,-.365,-.125,-.724,.10,.17,.09,.022)
  block(bronze,-.355,-.125,-.49,.028,.12,.045,.007)
  block(grey,.32,-.04,.18,.26,.12,.19,.024);block(steel,.43,-.04,.24,.13,.12,.25,.024);grip(.40,-.04,.29)
  block(graphite,0,-.34,-.34,.43,.12,.38,.04)
  for(let i=0;i<5;i++)block(dark,0,-.40,-.49+i*.066,.29,.025,.028,.005)
  rotate(1)
  tube(dark,0,0,.74,.068,.94,16)
  for(let i=0;i<6;i++){
   const t=i*Math.PI/3,x=.145*Math.cos(t),y=.145*Math.sin(t)
   tube(grey,x,y,.71,.059,.93,12);tube(steel,x,y,.78,.049,.77,12)
   tube(bright,x,y,1.17,.066,.093,12);port(x,y,1.222,.040)
  }
  for(const z of [.33,.67,1.05]){tube(graphite,0,0,z,.228,.071,12);ring(steel,0,0,z+.038,.215,.013)}
  tube(grey,0,0,1.099,.09,.12,12)
  rotate(0)
 }else if(id==='striker01'){
  saddle();housing(.29,.29,.51)
  block(grey,.01,-.15,-.12,.20,.14,.22,.027)
  tube(graphite,0,0,.228,.103,.23,12);tube(steel,0,0,.465,.060,.43,12)
  for(let z of [.31,.48,.61])tube(grey,0,0,z,.079,.054,12)
  tube(graphite,0,0,.659,.083,.044,8);port(0,0,.682,.046)
  block(grey,0,.159,.16,.124,.06,.21,.014);block(a,0,.195,.18,.063,.014,.083,.004)
 }else if(id==='boulder01'){
  // Solid impact-resistant gauntlet, not an energy shield.
  saddle();block(graphite,.02,0,-.07,.39,.36,.47,.07)
  block(grey,.08,0,.08,.43,.43,.51,.085)
  block(steel,.145,.022,.115,.34,.39,.43,.07)
  for(const [y,w] of [[-.142,.20],[0,.25],[.142,.20]]){
   block(graphite,.28,y,.16,.13,.13,.43,.03)
   block(bright,.34,y,.17,.10,.12,.36,.028)
  }
  block(grey,.02,0,.37,.40,.35,.18,.06)
  for(const y of [-.115,0,.115])block(steel,.12,y,.46,.32,.10,.11,.025)
  for(const y of [-.145,.145]){block(dark,.32,y,-.1,.06,.07,.15,.012);block(a,.36,y,-.10,.014,.035,.09,.006)}
  block(graphite,.1,-.19,-.14,.27,.11,.23,.02)
  block(bronze,.1,-.25,-.14,.18,.025,.14,.006)
 }else if(id==='technician01'){
  // Compact service housing with divided manipulator jaws and diagnostic lamps.
  saddle();housing(.315,.28,.47)
  block(bright,.025,.13,-.12,.24,.11,.29,.027)
  block(a,.045,.196,-.11,.075,.014,.14,.004)
  block(a,.045,.198,-.11,.17,.014,.052,.004)
  tube(graphite,0,0,.19,.135,.15,12);tube(grey,0,0,.27,.115,.09,12)
  tube(a,0,0,.322,.071,.035,12);ring(bright,0,0,.343,.085,.011)
  for(const x of [-1,1]){
   block(grey,x*.119,0,.275,.085,.15,.17,.025)
   block(steel,x*.16,0,.37,.066,.113,.17,.019,0,x*.25)
   block(bright,x*.127,0,.457,.07,.083,.09,.014,0,-x*.55)
   block(dark,x*.19,-.02,.38,.025,.07,.09,.008)
  }
  for(const y of [-.093,.093]){block(graphite,.172,y,-.14,.045,.06,.15,.012);block(a,.198,y,-.14,.012,.025,.092,.004)}
 }else if(id==='nova01'){
  saddle();housing(.37,.34,.49)
  tube(grey,0,0,.16,.149,.18,12);tube(a,0,0,.323,.11,.27,20)
  for(let z of [.205,.282,.359,.433]){tube(bronze,0,0,z,.146,.031,12);ring(grey,0,0,z+.019,.14,.008)}
  for(let x of [-.158,.158])block(steel,x,.015,.33,.073,.181,.36,.023)
  tube(graphite,0,0,.491,.18,.127,12,.163);tube(steel,0,0,.558,.182,.049,12)
  tube(dark,0,0,.583,.137,.021,16);ring(a,0,0,.596,.105,.019);tube(dark,0,0,.603,.07,.016,16)
 }else if(id==='prism01'){
  saddle();housing(.29,.27,.47)
  tube(graphite,0,0,.161,.105,.19,12);tube(a,0,0,.408,.068,.45,18)
  for(let z of [.22,.36,.5]){tube(grey,0,0,z,.112,.055,8);ring(steel,0,0,z+.028,.103,.01)}
  for(let x of [-.123,.123]){
   block(steel,x,.026,.41,.057,.103,.52,.013)
   block(graphite,x,-.050,.43,.047,.052,.49,.01)
  }
  block(grey,0,0,.631,.267,.22,.105,.021)
  tube(steel,0,0,.697,.12,.083,8);tube(dark,0,0,.748,.091,.021,12)
  ring(a,0,0,.759,.068,.013);add(new T.SphereGeometry(.049,20,12),a,0,0,.741)
 }
}
