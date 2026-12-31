// Original Grade 01 temple-mounted sets. Game-only balance values are per emitter.
import * as T from 'three'
export const sideGrade01={
 lumen01:{name:'Lumen',type:'Laser',variant:'Compact optic',kind:'beam',period:.105,charge:.055,range:28,damage:7,heat:3.5,cooling:22,kick:.05,accent:0x39ddfa},
 lance01:{name:'Lance',type:'Laser',variant:'Focused emitter',kind:'beam',period:.43,charge:.28,range:48,damage:31,heat:16,cooling:23,kick:.08,accent:0x65e5bf},
 breach01:{name:'Breach',type:'Shotgun',variant:'Twin bore',kind:'spread',period:.65,charge:.05,range:13,damage:9,heat:17,cooling:22,kick:.47,speed:57,count:6,spread:.13,accent:0xf0ae45},
 scatterjaw01:{name:'Scatterjaw',type:'Shotgun',variant:'Quad spread',kind:'spread',period:.99,charge:.10,range:17,damage:8,heat:22,cooling:20,kick:.66,speed:51,count:10,spread:.19,accent:0xff7648},
 arc01:{name:'Arc',type:'Plasma gun',variant:'Compact accelerator',kind:'orb',period:.30,charge:.12,range:26,damage:23,heat:10,cooling:24,kick:.17,speed:35,size:.13,accent:0x53bfff},
 furnace01:{name:'Furnace',type:'Plasma gun',variant:'Heavy fusion chamber',kind:'orb',period:.72,charge:.35,range:32,damage:48,heat:24,cooling:20,kick:.40,speed:29,size:.23,accent:0xc48aff},
 needle01:{name:'Needle',type:'Machine gun',variant:'Single precision barrel',kind:'tracer',period:.115,charge:.06,sustain:true,range:31,damage:8,heat:4,cooling:20,kick:.12,speed:82,accent:0xe9bf63},
 jackal01:{name:'Jackal',type:'Machine gun',variant:'Twin alternating barrels',kind:'tracer',period:.19,charge:.13,sustain:true,range:28,damage:16,heat:7,cooling:18,kick:.23,speed:73,accent:0xe88a49}
}
export const legacySide={laser:'lumen01',scatter:'breach01',ion:'arc01',auto:'needle01'}
export const sidePair=id=>Boolean(sideGrade01[id])
// Positions match the individual emitting apertures, local +Z forward.
export function sideMuzzle(id,i=0){
 switch(id){
  case 'lumen01':return [0,0,.376]
  case 'lance01':return [0,0,.567]
  case 'breach01':return [0,i%2?.067:-.067,.409]
  case 'scatterjaw01':return [(i%2?.062:-.062),i%4<2?-.064:.064,.396]
  case 'arc01':return [0,0,.407]
  case 'furnace01':return [0,0,.515]
  case 'needle01':return [0,0,.510]
  case 'jackal01':return [i%2?.055:-.055,0,.494]
 }
}
export function buildSideWeapon(id,{add,block,tube}){
 const a=sideGrade01[id].accent,alloy=0xb4c0cc,polished=0xe2e7ee,grey=0x596879,carbon=0x303946,black=0x141b24,brass=0x987c54
 const ring=(c,x,y,z,r,t=.009)=>add(new T.TorusGeometry(r,t,6,24),c,x,y,z)
 const diskX=(c,x,y,z,r,d,s=16)=>add(new T.CylinderGeometry(r,r,d,s),c,x,y,z,0,0,Math.PI/2)
 const port=(x,y,z,r)=>{tube(black,x,y,z,r,.017,12);ring(grey,x,y,z+.009,r*.9,.006)}
 const hex=(c,x,y,z,r,d)=>tube(c,x,y,z,r,d,6)
 // Mechanical keyed round ear adapter: all eight parts sit on the same socket.
 diskX(carbon,-.177,0,-.088,.113,.168,12)
 diskX(grey,-.217,0,-.088,.123,.053,16)
 diskX(alloy,-.239,0,-.088,.092,.028,12)
 block(carbon,-.10,0,-.088,.178,.15,.184,.024)
 function sidePlate(x,cy,cz,h,d){
  block(grey,x,cy,cz,.037,h,d,.014)
  block(alloy,x+.023,cy+.012,cz,.021,h*.68,d*.83,.007)
 }
 function slots(x,y,z,n=4,gap=.045,h=.07){
  for(let i=0;i<n;i++)block(black,x,y,z+(i-(n-1)/2)*gap,.012,h,.024,.003)
 }
 function strip(x,y,z,len=.17){block(a,x,y,z,.012,.022,len,.004)}
 function optical(z,r,outer=16){
  tube(grey,0,0,z-.027,r*1.12,.062,outer)
  tube(black,0,0,z+.009,r*.90,.025,outer)
  ring(a,0,0,z+.025,r*.7,.009)
  // Solid glass emitter rather than an open bore.
  add(new T.SphereGeometry(r*.45,16,8),a,0,0,z+.018)
 }
 if(id==='lumen01'){
  // Low, angular rectangular emitter with recessed round blue optic.
  block(carbon,.005,0,-.115,.206,.176,.31,.028)
  block(alloy,.014,.042,-.12,.19,.098,.266,.024)
  block(polished,.07,.085,-.11,.11,.026,.21,.008)
  sidePlate(.108,-.012,-.11,.111,.248);slots(.14,-.014,-.126,3,.053,.052)
  strip(.145,.052,-.13,.128)
  block(grey,0,0,.102,.186,.151,.221,.021)
  block(alloy,0,0,.238,.169,.147,.13,.014)
  tube(carbon,0,0,.299,.084,.067,8);optical(.328,.067,8)
 }else if(id==='lance01'){
  // Long optical bridge: open silver rails and mint focusing cell.
  block(carbon,.006,0,-.13,.193,.188,.30,.028)
  block(alloy,.012,.055,-.13,.195,.113,.23,.024)
  sidePlate(.104,0,-.13,.133,.246);slots(.137,-.027,-.15,3,.055,.054)
  strip(.139,.063,-.14,.13)
  tube(grey,0,0,.077,.07,.18,12)
  tube(a,0,0,.249,.046,.34,16)
  for(let z of [.135,.25,.365]){tube(carbon,0,0,z,.079,.036,8);ring(alloy,0,0,z+.016,.067,.007)}
  for(let x of [-.080,.080]){
   block(alloy,x,.032,.275,.039,.063,.438,.009)
   block(carbon,x,-.037,.29,.032,.048,.39,.007)
  }
  block(grey,0,0,.421,.186,.15,.082,.014)
  optical(.522,.060,12)
 }else if(id==='breach01'){
  // Compact over-under breacher with twin large dark shotgun apertures.
  block(carbon,.008,0,-.098,.225,.245,.298,.036)
  block(alloy,.025,.078,-.115,.202,.091,.238,.014)
  sidePlate(.117,-.004,-.09,.18,.237);slots(.153,-.023,-.10,4,.046,.085)
  strip(.15,.091,-.11,.132)
  for(let y of [-.067,.067]){
   tube(grey,0,y,.155,.067,.32,12);tube(alloy,0,y,.273,.073,.147,12)
   tube(grey,0,y,.35,.081,.075,12);port(0,y,.391,.056)
  }
  for(let x of [-.092,.092])block(carbon,x,0,.21,.030,.229,.168,.012)
  block(polished,0,.153,.045,.15,.027,.18,.009)
 }else if(id==='scatterjaw01'){
  // Squared heavy volley pod, four chambers in a visible checker.
  block(carbon,.008,0,-.093,.262,.263,.30,.026)
  block(alloy,.014,.091,-.096,.247,.092,.257,.022)
  sidePlate(.134,-.013,-.099,.17,.249);slots(.167,-.025,-.096,4,.049,.094)
  strip(.17,.089,-.11,.14)
  block(grey,0,0,.149,.263,.26,.218,.023)
  block(alloy,0,0,.265,.264,.265,.13,.023)
  block(carbon,0,0,.342,.233,.233,.045,.014)
  for(let x of [-.062,.062])for(let y of [-.064,.064]){
   hex(grey,x,y,.359,.056,.027);port(x,y,.376,.039)
  }
  for(let x of [-.135,.135])block(polished,x,.10,.236,.026,.046,.126,.006)
 }else if(id==='arc01'){
  // Rounded short blue accelerator chamber, visible between rings.
  block(carbon,.007,0,-.128,.211,.201,.328,.034)
  block(alloy,.011,.046,-.14,.204,.139,.265,.028)
  sidePlate(.110,-.009,-.125,.12,.23);slots(.143,-.026,-.13,3,.058,.062)
  strip(.14,.061,-.14,.15)
  tube(grey,0,0,.051,.079,.14,12);tube(a,0,0,.166,.060,.245,16)
  for(let z of [.087,.164,.245]){tube(carbon,0,0,z,.093,.033,12);ring(polished,0,0,z+.012,.085,.007)}
  for(let x of [-.083,.083])block(alloy,x,.025,.172,.037,.065,.24,.013)
  tube(grey,0,0,.326,.100,.112,8,.087);tube(black,0,0,.386,.076,.016,12)
  ring(a,0,0,.395,.058,.012);tube(black,0,0,.401,.034,.012,12)
 }else if(id==='furnace01'){
  // Heavy cylindrical reactor with a violet core and copper cooling rings.
  block(carbon,.016,0,-.121,.252,.243,.34,.042)
  block(alloy,.02,.071,-.129,.239,.145,.269,.031)
  sidePlate(.137,-.005,-.122,.173,.259);slots(.169,-.022,-.12,5,.046,.095)
  strip(.171,.083,-.12,.164)
  tube(grey,0,0,.075,.112,.16,12)
  tube(a,0,0,.213,.082,.256,16)
  for(let z of [.1,.168,.236,.304]){tube(brass,0,0,z,.113,.024,12);ring(grey,0,0,z+.014,.106,.008)}
  for(let x of [-.120,.120]){
   block(alloy,x,.020,.221,.049,.129,.29,.017)
   block(carbon,x,-.041,.222,.035,.04,.24,.007)
  }
  tube(grey,0,0,.388,.124,.134,12,.113)
  tube(polished,0,0,.463,.121,.054,12)
  tube(black,0,0,.493,.092,.015,16);ring(a,0,0,.501,.070,.012);tube(black,0,0,.505,.045,.01,16)
 }else if(id==='needle01'){
  // Narrow conventional precision gun, long exposed barrel and vented upper receiver.
  block(carbon,.008,0,-.117,.189,.158,.31,.025)
  block(alloy,.009,.042,-.135,.18,.089,.25,.021)
  block(grey,.026,.096,-.171,.151,.064,.134,.013)
  sidePlate(.098,-.01,-.11,.11,.221);slots(.13,-.017,-.12,3,.043,.056)
  strip(.133,.05,-.135,.13)
  tube(carbon,0,0,.103,.052,.227,12);tube(alloy,0,0,.292,.035,.36,12)
  for(let z of [.135,.301,.414])tube(grey,0,0,z,.05,.036,12)
  tube(carbon,0,0,.461,.048,.059,12);port(0,0,.493,.025)
  block(grey,0,-.086,.057,.097,.048,.16,.012)
 }else if(id==='jackal01'){
  // Parallel narrow barrels with separate recoil guides and split front housing.
  block(carbon,.01,0,-.098,.242,.20,.32,.028)
  block(alloy,.013,.057,-.111,.23,.115,.257,.024)
  block(polished,.045,.118,-.138,.132,.05,.188,.012)
  sidePlate(.129,-.009,-.105,.144,.245);slots(.161,-.018,-.115,4,.048,.08)
  strip(.162,.073,-.11,.153)
  block(grey,0,0,.073,.233,.145,.136,.018)
  for(let x of [-.055,.055]){
   tube(carbon,x,0,.147,.047,.19,12);tube(alloy,x,0,.309,.036,.305,12)
   tube(grey,x,0,.426,.048,.074,12);tube(polished,x,0,.461,.049,.033,12);port(x,0,.478,.026)
  }
  block(carbon,0,-.052,.29,.207,.047,.23,.012)
  block(grey,0,.057,.22,.203,.045,.177,.01)
  block(a,0,.084,.118,.075,.012,.078,.004)
 }
}
