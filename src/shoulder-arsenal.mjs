// Grade 01 shoulder rocket types, original game-only models.
import * as T from 'three'
export const shoulderGrade01={
 hail01:{name:'Hail',type:'Rocket pod',variant:'Four-cell volley pod',kind:'rocket',count:4,volley:true,period:1.42,charge:.22,range:35,speed:27,damage:25,heat:22,cooling:18,kick:.22,arc:1.12,accent:0xf3ad4a},
 vanguard01:{name:'Vanguard',type:'Heavy rocket launcher',variant:'Single heavy rocket tube',kind:'rocket',count:1,period:1.50,charge:.46,range:43,speed:24,damage:118,heat:29,cooling:17,kick:.62,arc:1.5,accent:0xff7649}
}
export const shoulderMuzzle=(id,i=0)=>id==='hail01'?[(i%2?.108:-.108),i%4<2?-.092:.092,.402]:[0,0,.60]
export function buildShoulderWeapon(id,{add,block,tube}){
 const a=shoulderGrade01[id].accent,steel=0xb5c3cf,bright=0xe8edf3,grey=0x586776,graphite=0x2e3947,dark=0x141c25,bronze=0xa78b55
 const ring=(c,x,y,z,r,t=.009)=>add(new T.TorusGeometry(r,t,6,24),c,x,y,z)
 // Contoured shoulder shoe and articulated socket.
 block(graphite,-.15,-.13,-.12,.36,.20,.40,.045)
 block(steel,-.26,-.135,-.12,.14,.16,.325,.024)
 block(grey,-.08,-.11,.025,.28,.14,.18,.026)
 if(id==='hail01'){
  block(graphite,0,0,-.065,.456,.408,.60,.046)
  block(steel,0,.082,-.10,.447,.24,.51,.035)
  block(bright,.035,.202,-.10,.28,.037,.35,.012)
  for(let x of [-1,1]){
   block(grey,x*.228,.0,-.08,.06,.24,.47,.018)
   for(let i=0;i<5;i++)block(dark,x*.26,-.014,-.25+i*.084,.017,.11,.039,.005)
   block(a,x*.263,.099,-.11,.014,.032,.26,.005)
  }
  block(grey,0,0,.263,.466,.41,.14,.027)
  block(dark,0,0,.342,.418,.355,.035,.018)
  for(let x of [-.108,.108])for(let y of [-.092,.092]){
   tube(steel,x,y,.355,.089,.064,12);tube(graphite,x,y,.39,.071,.025,14);ring(bronze,x,y,.405,.063,.009)
   tube(dark,x,y,.408,.053,.012,14)
   // Recessed glow, not a physical rocket sticking out of the pod.
   tube(a,x,y,.373,.036,.013,12)
  }
  block(steel,0,-.211,.04,.37,.032,.35,.012)
 }else{
  // Distinct single long armoured tube, with wider forward bell.
  tube(graphite,0,0,-.067,.166,.965,16)
  tube(steel,0,0,-.17,.202,.494,12)
  tube(grey,0,0,-.44,.211,.105,12,.175)
  for(let z of [-.345,-.14,.075,.30]){tube(grey,0,0,z,.208,.052,12);ring(bronze,0,0,z+.03,.185,.009)}
  for(let x of [-1,1]){
   block(bright,x*.187,.043,-.05,.055,.117,.48,.016)
   block(graphite,x*.211,-.04,-.07,.046,.091,.31,.014)
   block(a,x*.237,.04,-.11,.015,.035,.23,.005)
  }
  block(steel,0,.207,-.13,.20,.06,.35,.014)
  tube(graphite,0,0,.385,.205,.16,12,.235)
  tube(steel,0,0,.50,.237,.10,12,.216)
  tube(grey,0,0,.564,.218,.042,16)
  tube(dark,0,0,.59,.172,.03,16);ring(a,0,0,.60,.134,.012)
  tube(dark,0,0,.604,.115,.015,20)
 }
}
