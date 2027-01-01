import {workshop} from './workshop.mjs'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {catalogue,item} from './equipment.mjs'
import {dock} from './path.mjs'
const {PI,sin,cos}=Math
const rnd=()=>{let n=52;return ()=>((n=n*16807%2147483647)/2147483647)}
export function buildHangar({scene,grain,tex,shadow}){
 const root=new T.Group(),fixed=new T.Group(),gate=new T.Group(),nearWall=new T.Group()
 root.position.x=dock.x;root.add(gate,nearWall);scene.add(root)
 const black=0x101920,ink=0x1b242d,iron=0x374654,steel=0x626f79,light=0x96a6ab,orange=0xe26832
 const c=new Map()
 function mat(value){
  if(value.isMaterial)return value
  if(!c.has(value))c.set(value,new T.MeshStandardMaterial({color:value,map:grain,roughness:.61,metalness:.085}))
  return c.get(value)
 }
 const lit=color=>new T.MeshBasicMaterial({color})
 const white=lit(0xeffbff),amber=lit(0xff9049),mint=lit(0x5ffcc2),sky=lit(0x56cfff),warm=lit(0xffda93)
 function mesh(geo,m,x,y,z,parent=fixed){
  const o=new T.Mesh(geo,mat(m));o.position.set(x,y,z);parent.add(o);return o
 }
 const box=(x,y,z,w,h,d,m,p)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p)
 const soft=(x,y,z,w,h,d,r,m)=>mesh(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
 const cyl=(x,y,z,r,h,m,n=24)=>mesh(new T.CylinderGeometry(r,r,h,n),m,x,y,z)
 function ring(x,z,y,r,w,m,arc=PI*2,start=0){
  const o=mesh(new T.RingGeometry(r-w,r,Math.max(6,Math.ceil(arc*18)),1,start,arc),m,x,y,z)
  o.rotation.x=-PI/2;return o
 }
 function art(x,y,z,w,h,paint,ry=0,flat=false){
  const map=tex(1024,Math.max(96,Math.round(h/w*1024)),(ctx,ww,hh)=>paint(ctx,ww,hh))
  const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z)
  o.rotation.order='YXZ';o.rotation.y=ry;if(flat)o.rotation.x=-PI/2
  return o
 }
 function text(str,x,y,z,w,h,color='#edf6f7',ry=0,flat=false){
  return art(x,y,z,w,h,(g,W,H)=>{g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font='900 '+(H*.89)+'px Arial';g.fillText(str,W/2,H*.55,W*.98)},ry,flat)
 }
 function pool(x,z,w,d,opacity=.89,y=.011){
  const o=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadow,transparent:true,opacity,depthWrite:false}),x,y,z);o.rotation.x=-PI/2
 }
 function lamp(x,y,z,col,power,dist=10){
  const l=new T.PointLight(col,power,dist,1.8);l.position.set(x,y,z);root.add(l)
 }
 const rng=rnd()
 // Painted concrete, recessed drains and expansion joints.
 const pavement=tex(2048,2048,(g,W,H)=>{
  g.fillStyle='#1c242a';g.fillRect(0,0,W,H)
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
   const x=i*128,y=j*128
   g.fillStyle='hsl(207 12% '+(26+rng()*2)+'%)';g.fillRect(x+1,y+1,126,126)
   g.fillStyle='#525b61';g.fillRect(x+2,y+1,124,.85)
   for(const dx of [6,121])for(const dy of [6,121]){g.fillStyle='#222b30';g.fillRect(x+dx,y+dy,2,2)}
  }
  for(let i=0;i<98000;i++){
   g.fillStyle=rng()<.5?'#1721242d':'#bac4bd19'
   g.fillRect(rng()*W,rng()*H,rng()*5,1+rng()*3)
  }
  // Ground-in wheel arcs, subtle oil stains and buff marks on the deck.
  for(let i=0;i<148;i++){
   const x=rng()*W,y=rng()*H,r=20+rng()*170
   const stain=g.createRadialGradient(x,y,1,x,y,r)
   stain.addColorStop(0,'#050b1119');stain.addColorStop(1,'#12151600')
   g.fillStyle=stain;g.fillRect(x-r,y-r,r*2,r*2)
   for(let j=0;j<5;j++){g.beginPath();g.arc(x,y,r+j*4,i,i+1.3);g.strokeStyle='#18191914';g.lineWidth=1+j*.5;g.stroke()}
  }
  for(const x of [168,916,1696]){
   g.fillStyle='#192126';g.fillRect(x,0,20,H);g.fillStyle='#43515a'
   for(let y=0;y<H;y+=7)g.fillRect(x+2,y,16,3)
  }
  for(const [x,y] of [[0,0],[W,0],[0,H],[W,H]]){
   const shade=g.createRadialGradient(x,y,24,x,y,938);shade.addColorStop(0,'#020912b0');shade.addColorStop(1,'#030c1400');g.fillStyle=shade;g.fillRect(0,0,W,H)
  }
 })
 const ground=mesh(new T.PlaneGeometry(29.25,31),new T.MeshStandardMaterial({map:pavement,roughness:.77}),-7.375,-.003,5.5)
 ground.rotation.x=-PI/2
 for(let i=0;i<20;i++){
  const x=-21.28+i*1.47
  soft(x,5,-10.16,1.46,10,.32,.065,i%3?steel:iron)
  box(x,1.05,-9.92,1.45,2.1,.18,iron)
  if(i%3===0){
   box(x,4.42,-9.68,.29,8.84,.42,black)
   box(x,4.52,-9.44,.17,8.77,.09,light)
   box(x,6.5,-9.19,.52,2.69,.43,black).rotation.x=-.65
  }
 }
 for(const y of [2.14,5.76,6.08,7.38]){
  box(-7.45,y,-9.4,29,.14,.19,y===5.76?orange:black)
 }
 for(let i=0;i<9;i++){
  box(-20+i*3.26,7.02,-9.64,2.94,.58,.2,black)
  box(-20+i*3.26,7.02,-9.49,2.73,.38,.16,white)
 }
 for(const [x,sign,segments] of [[-21.92,1,[[-10,20]]],[7.32,-1,[[-10,1.15],[5.9,20]]]]){
  for(const [a,b] of segments){
   const w=b-a,z=(a+b)/2,p=x>0&&a>5?nearWall:fixed
   box(x,4.9,z,.24,9.8,w,iron,p)
   for(let y of [1.38,4.15,4.41,5.09])box(x+sign*.26,y,z,.22,.16,w,y===4.15?orange:black,p)
   for(let t=a+.12;t<b;t+=2.8){
    box(x+sign*.26,3.6,t,.44,7.2,.24,steel,p)
    box(x+sign*.43,.87,t,.42,1.74,.34,black,p)
    box(x+sign*.34,4.83,t+.6,.19,.12,1.08,white,p)
   }
  }
 }
 const tealPaint=0x50988d
 // Painted lanes lead into the arena, racks and workshop.
 function lane(x,z,w,d,col){return box(x,.005,z,w,.009,d,col)}
 function arrows(x,z,count,angle,col){
  for(let j=0;j<count;j++)for(let s of [-1,1]){
   const v=new T.Vector3(s*.23,0,j*.43).applyAxisAngle(new T.Vector3(0,1,0),angle)
   lane(x+v.x,z+v.z,.54,.135,col).rotation.y=angle-s*.58
  }
 }
 for(let s of [-1,1]){
  lane(s*2.15,-3.7,.061,10.9,sky)
  lane(-13.7+6.21*s,-6.32,.052,5.71,orange)
  lane(-17+3.24*s,2.42,.046,5.75,tealPaint)
  lane(4.18,10.42+s*2.01,5.74,.069,orange)
 }
 for(let i=0;i<15;i++)lane(-18.7+i*.71,-1.36,.28,.34,orange).rotation.y=-.53
 arrows(.05,-2.7,3,0,sky);arrows(-10.3,2.4,3,PI/2,mint);arrows(2.69,10.42,3,-PI/2,amber)
 text('01     ARMOURY',-13.87,.014,-2.03,4.89,.62,'#fae3c5',0,true)
 text('02     WORLD',0,.014,-4.5,3.62,.86,'#b2e9ff',0,true)
 // Real Grade 01 fittings, sorted by socket, illuminated in individual recesses.
 pool(-13.73,-8.91,18.7,3.96)
 box(-13.7,2.88,-9.44,13.97,5.74,.77,black)
 box(-13.7,5.13,-8.97,13.87,.89,.31,ink)
 text('ARMOURY',-13.7,5.08,-8.783,6.76,.77)
 text('01',-19.61,5.08,-8.76,1.06,.69,'#ffa55d')
 text('GRADE   01',-8.4,5.11,-8.76,2.48,.33,'#ffa55d')
 const entries=catalogue.flatMap(([mount,title,...items])=>items)
 for(let j=0;j<3;j++){
  const y=3.93-j*1.39
  box(-13.7,y+.67,-8.91,13.8,.115,.92,steel)
  box(-13.7,y+.59,-8.58,13.62,.045,.14,warm)
  for(let i=0;i<9;i++){
   const x=-19.78+i*1.52
   box(x,y,-9.022,1.41,1.22,.1,iron)
   for(let k=-2;k<=2;k++)box(x,y+k*.173,-8.949,1.23,.034,.058,ink)
   box(x-.71,y,-8.83,.072,1.34,.38,steel)
   const spec=entries[j*9+i]
   if(!spec){text('26 / 26',x,y,-8.67,1.16,.26,'#ffaf72');continue}
   const [id,name]=spec,obj=item(id)
   obj.rotation.y=1.08;obj.rotation.z=.23
   const bounds=new T.Box3().setFromObject(obj),size=bounds.getSize(new T.Vector3())
   const scale=Math.min(1.16/size.x,.71/size.y,.88/size.z)
   obj.scale.setScalar(scale)
   obj.position.set(x,y+.058,-8.56).sub(bounds.getCenter(new T.Vector3()).multiplyScalar(scale))
   obj.name=id;root.add(obj)
   box(x,y-.49,-8.7,1.39,.23,.31,black)
   text(name.toUpperCase(),x,y-.485,-8.525,1.27,.16,'#cad8df')
  }
 }
 box(-13.71,.19,-8.82,13.93,.39,1.34,iron)
 box(-13.71,.35,-8.12,13.59,.057,.09,amber)
 lamp(-13.69,4.89,-6.21,0xffcf99,44,11)
 // Bent supply conduits and load-bearing brackets behind the service gantry.
 for(let j=0;j<3;j++){
  const path=new T.CatmullRomCurve3([[-21.3,6.61,-8.94],[-7.3,6.61,-8.94],[-5.67,6.27,-8.94],[-4.92,4.5,-8.94],[-4.92,0,-8.94]].map(([x,y,z])=>new T.Vector3(x+j*.27,y-j*.23,z)))
  mesh(new T.TubeGeometry(path,52,.088,10,false),j===1?orange:light,0,0,0)
 }
 for(const x of [-20.37,-18.66,-12.79,-8.7,-6.19]){
  soft(x,6.36,-8.94,.17,.94,.31,.06,black)
  for(const y of [6,6.71])cyl(x,y,-8.74,.054,.124,light,6).rotation.x=PI/2
 }
 // Exterior airlock, armoured sliding panels.
 const shutters=[]
 box(0,2.97,-9.24,8.03,5.94,1.3,black)
 box(0,2.37,-8.48,6.48,4.78,.15,lit(0x071623))
 for(const s of [-1,1]){
  const leaf=new T.Group();root.add(leaf);shutters.push(leaf)
  leaf.position.set(s*1.48,0,-8.22)
  box(0,2.28,0,2.92,4.58,.31,iron,leaf)
  for(let i=0;i<7;i++)box(0,.39+i*.6,.17,2.76,.56,.14,steel,leaf)
  box(0,1.73,.29,2.83,.25,.094,black,leaf)
  box(-1.26*s,2.22,.25,.058,4.32,.08,sky,leaf)
  for(let i=0;i<3;i++)box(-s*(.41+i*.45),1.78,.35,.4,.107,.04,sky,leaf).rotation.z=s*.68
  box(3.27*s,2.33,-8.1,.53,4.8,.97,iron)
  box(3.27*s,2.33,-7.56,.23,4.32,.12,black)
  box(3.27*s,2.33,-7.48,.08,4.18,.089,sky)
  box(3.73*s,2.38,-7.98,.25,4.93,.48,steel)
 }
 box(0,4.97,-7.94,7.73,.91,1.14,black)
 box(0,4.41,-7.77,6.49,.09,.73,sky)
 text('WORLD',0,5,-7.34,3.52,.76)
 text('KESTREL VALLEY',0,2.56,-8.33,4.52,.53,'#9ddbff')
 lamp(0,4.36,-5.4,0x6fcbff,38,10)
 const machines=workshop({root,fixed,mesh,box,cyl,ring,pool,text,lamp,art,lit,white,amber,mint,sky,iron,black,steel,light,orange,ink})
 // Crew terminal near the entrance. The display reports actual occupied slots.
 const tx=-5.91
 pool(tx,-.16,5,3.43)
 cyl(tx,.13,-.29,1.22,.26,ink);cyl(tx,.72,-.29,.67,1.23,steel);cyl(tx,.43,-.29,.74,.09,sky)
 soft(tx,.87,.15,2.29,.83,.24,.12,iron)
 for(let i=0;i<10;i++)box(tx-.92+i*.2,.881,.28,.092,.56,.04,black)
 box(tx,1.48,.13,3.02,.27,1.27,steel).rotation.x=.12
 for(let i=0;i<12;i++)box(tx-1.12+i*.2,1.66,.21,.142,.036,.39,i===9?sky:ink)
 soft(tx,2.49,-.32,3.48,1.96,.34,.11,black)
 const screen=tex(768,384,()=>{})
 mesh(new T.PlaneGeometry(3.23,1.72),new T.MeshBasicMaterial({map:screen}),tx,2.5,-.133)
 function crewCount(n){
  const g=screen.image.getContext('2d');g.fillStyle='#102b36';g.fillRect(0,0,768,384)
  g.fillStyle='#76dbed';g.fillRect(0,0,768,9)
  g.font='700 31px monospace';g.fillText('TEMPORARY   /   '+n+' OF 4',44,70)
  g.font='900 90px Arial';g.fillStyle='#edfdff';g.fillText('RECRUIT',40,181)
  for(let i=0;i<4;i++){
   g.fillStyle=i<n?'#51ddad':'#245466';g.fillRect(45+i*174,222,152,113)
   g.fillStyle='#d6f5ff';g.font='800 58px Arial';g.fillText(i<n?'✓':'+',103+i*174,301)
  }
  screen.needsUpdate=true
 }
 crewCount(0)
 for(const s of [-1,1])box(tx+s*1.64,2.52,-.11,.031,1.54,.05,sky)
 ring(tx,1.94,.018,1.17,.052,sky,PI,PI)
 lamp(tx,3.6,1.31,0x70dcff,14,6)
 // Common room. Upholstery, old manuals, reading lamps, a low tool table
 // and a drafting terminal are accessible from the same continuous floor.
 box(-14.46,.008,11.32,13.42,.016,8.08,0x34424a)
 for(const s of [-1,1])box(-14.46,.021,11.32+s*3.83,12.98,.009,.051,0xab8150)
 for(const x of [-18.11,-14.97]){
  pool(x,9.83,4.85,3.33,.93,.022)
  soft(x,.28,9.79,3.17,.55,1.51,.14,ink)
  soft(x,.54,9.93,3.11,.25,1.51,.108,0xa7532e)
  soft(x,1.24,9.31,3.11,1.65,.39,.155,0x9a4929).rotation.x=-.14
  box(x,1.77,9.45,2.98,.07,.05,0xc58151)
 }
 for(const x of [-19.67,-13.42])soft(x,.74,9.91,.3,1.05,1.62,.12,0x724030)
 for(const x of [-20.47,-12.51]){
  cyl(x,.19,9.18,.41,.34,black)
  cyl(x,1.5,9.18,.044,2.72,light)
  mesh(new T.CylinderGeometry(.28,.5,.56,18),warm,x,2.89,9.18)
 }
 box(-16.57,1.48,8.21,7.52,2.97,.44,iron)
 box(-16.57,2.36,8.51,7.36,.78,.21,ink)
 text('OFF   DUTY',-16.57,2.36,8.648,3.27,.56,'#ffdf9a')
 for(let i=0;i<6;i++)box(-19.69+i*.16,2.36,8.628,.066,.45,.072,warm).rotation.z=-.33
 soft(-15.87,.58,12.37,2.83,.18,1.27,.08,0xb18a60)
 for(const x of [-17,-14.74])box(x,.27,12.37,.12,.54,.93,black)
 for(let i=0;i<3;i++)box(-16.41,.73+.094*i,12.34,.69,.091,.48,[0x246161,0xf2dcab,orange][i]).rotation.y=i*.15
 cyl(-15.21,.856,12.36,.105,.37,iron);cyl(-15.21,1.04,12.36,.11,.025,warm)
 box(-9.06,1.33,8.41,2.98,2.66,.77,black)
 for(let j=0;j<3;j++){
  box(-9.07,.23+j*.81,8.62,2.91,.11,.81,steel)
  for(let i=0;i<13;i++){
   const h=.39+.29*rng(),x=-10.27+i*.199
   box(x,.28+j*.81+h/2,8.79,.164,h,.35,[0xcc7941,0x958462,0x326460,0xa7bcc8,0x9f4b3d][Math.floor(rng()*5)])
   box(x,.36+j*.81,8.97,.125,.03,.02,light)
  }
 }
 text('MANUALS',-9.05,2.97,8.54,2.61,.42,'#f6d49a')
 lamp(-15.2,4.4,10.92,0xffbd73,60,11)
 // Outer shutter, lit threshold and loading area.
 box(6.93,2.67,10.36,.35,5.32,5.24,black,nearWall)
 for(let i=0;i<12;i++)box(6.7,.22+i*.413,10.36,.22,.38,4.98,i===4?orange:iron,nearWall)
 for(const s of [-1,1]){
  box(6.38,2.5,10.36+s*2.51,.44,5,.3,black,nearWall)
  box(6.13,2.5,10.36+s*2.51,.09,4.6,.1,amber,nearWall)
 }
 box(6.15,5.17,10.37,1.26,.74,5.58,ink,nearWall)
 text('OPERATIONS',5.48,5.17,10.37,3.87,.57,'#ffcf96',-PI/2)
 const sign=new T.Group();sign.position.set(5.89,2.42,10.36);sign.rotation.y=-1.09;nearWall.add(sign)
 box(0,0,0,1.17,4.5,.21,black,sign)
 for(const side of [-1,1])box(.54*side,0,.117,.035,4.32,.02,amber,sign)
 for(const [i,ch] of [...'DEPLOY'].entries()){
  const letter=text(ch,0,1.71-i*.68,.13,.47,.56,'#ffdaaa')
  sign.add(letter)
 }
 text('DEPLOY',4.65,.01,10.35,3.32,.81,'#ffcf96',-PI/2,true)
 lamp(4.74,4.5,9.89,0xffb674,27,8)
 // Lift gate into HQ 03. Keep a clear sightline while the camera crosses.
 gate.position.set(7.21,0,3.52)
 for(let j=0;j<14;j++){
  box(0,.16+j*.326,0,.16,.309,4.72,j===3||j===4?orange:iron,gate)
  box(.09,.235+j*.326,0,.055,.049,4.71,steel,gate)
 }
 for(let s of [-1,1]){
  box(7.13,2.38,3.52+2.3*s,.49,4.76,.23,black,s>0?nearWall:fixed)
  box(7.118,2.4,3.52+s*2.157,.33,4.2,.061,amber,s>0?nearWall:fixed)
 }
 box(7.18,4.78,3.5,.56,.42,5.08,steel)
 box(7.17,4.55,3.5,.59,.06,4.28,white)
 lamp(-5.6,6.1,5.3,0xffdfbc,73,15)
 // Batch only static geometry and retain separate moving doors, tools and signs.
 fixed.updateMatrixWorld(true)
 const batches=new Map()
 fixed.traverse(o=>{
  if(!o.isMesh)return
  if(!batches.has(o.material))batches.set(o.material,[])
  const geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry
  batches.get(o.material).push(geom.applyMatrix4(o.matrixWorld))
 })
 for(const [material,geos] of batches){
  root.add(new T.Mesh(mergeGeometries(geos),material))
  for(const g of geos)g.dispose()
 }
 function update(time,actors,range){
  machines(time,actors.filter(a=>!a.post))
  shutters.forEach((o,i)=>o.position.x=(i?1:-1)*(1.48+1.27*range))
 }
 const controls=[
  ['equipment',-20.7,.2,-9.7,-6.75,5.7,-8.1],
  ['equipment',-10.59,.12,-5.1,-8.32,2.69,-4.04],
  ['deployment',5.44,0,7.96,7.03,5.31,12.69]
 ].map(([id,x,y,z,u,v,w])=>[id,new T.Box3(new T.Vector3(x+dock.x,y,z),new T.Vector3(u+dock.x,v,w))])
 function hitStation(ray){
  return controls.find(([,bounds])=>ray.intersectsBox(bounds))?.[0]
 }
 return {root,gate,nearWall,update,crewCount,hitStation}
}
