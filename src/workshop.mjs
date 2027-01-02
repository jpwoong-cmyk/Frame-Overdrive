import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {platform} from './layout.mjs'
const V=T.Vector3,{sin,cos,PI}=Math
export const bedPose=t=>({angle:-1.28*t,height:.04+1.19*t})
export function workshop({stage,root,fixed,mesh,box,cyl,ring,pool,text,lamp,art,lit,white,amber,mint,sky,iron,black,steel,light,orange,ink}){
 const nickel=0xaabac1, ceramic=0xd5dcd6, gasket=0x111a21,teal=0x267467
 const up=new V(0,1,0)
 const group=(x,y,z,p=root)=>{const a=new T.Group();a.position.set(x,y,z);p.add(a);return a}
 const bevel=(p,x,y,z,w,h,d,r,m)=>mesh(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z,p)
 const wheel=(p,x,y,z,r,h,m)=>mesh(new T.CylinderGeometry(r,r,h,24),m,x,y,z,p)
 function hose(points,r,m,p=fixed){
  const curve=new T.CatmullRomCurve3(points.map(v=>new V(...v)))
  return mesh(new T.TubeGeometry(curve,28,r,7,false),m,0,0,0,p)
 }
 function link(o,a,b){
  const d=b.clone().sub(a);o.scale.y=d.length();o.position.copy(a).lerp(b,.5)
  o.quaternion.setFromUnitVectors(up,d.normalize())
 }
 function joint(p,r,metal){
  const j=group(0,0,0,p)
  for(const [scale,len,m] of [[1,r*1.5,black],[.82,r*1.64,metal],[.52,r*1.68,steel],[.26,r*1.8,nickel]])
   wheel(j,0,0,0,r*scale,len,m).rotation.x=PI/2
  return j
 }
 function scope(x,y,z,w,h,title,tone,kind){
  const screen=art(x,y,z,w,h,(g,W,H)=>{
   g.fillStyle='#081519';g.fillRect(0,0,W,H)
   g.strokeStyle='#19313b';g.lineWidth=2
   for(let i=0;i<32;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,H);g.stroke();g.beginPath();g.moveTo(0,i*32);g.lineTo(W,i*32);g.stroke()}
   g.fillStyle=tone;g.font='bold 49px monospace';g.fillText(title,42,74)
   g.fillRect(40,101,940,5);g.lineWidth=6;g.strokeStyle=tone
   if(kind==='scan'){
    for(let i=0;i<3;i++){
     g.beginPath()
     for(let k=0;k<900;k++){const f=k%185;g.lineTo(50+k,H*(.34+i*.242)+sin(k*.06)*8-(f>74&&f<94?sin((f-74)*.31)*65:0))}
     g.stroke()
    }
   }else{
    g.fillStyle='#ecf4f4';g.font='bold 136px Arial';g.fillText('FIT OUT',50,H*.69)
    for(let k=0;k<32;k++){g.fillStyle=k===30?'#fff':tone;g.fillRect(51+29*k,H-73,k%3?20:9,31)}
   }
  })
  return screen
 }
 // Bay 01. Concentric spindle, machined clutch plates, retractable service posts.
 const x=platform.x,z=platform.z
 pool(x,z,7,6.8)
 mesh(new T.CylinderGeometry(2.14,2.62,.18,80),iron,x,.09,z)
 cyl(x,.172,z,2.11,.042,ink,80)
 for(const [r,w,m] of [[2.1,.037,amber],[1.86,.08,steel],[1.72,.018,nickel],[1.25,.022,steel],[.48,.11,black]])ring(x,z,.198,r,w,m)
 for(let i=0;i<32;i++){
  const a=i*PI/16
  ring(x,z,.201,1.99,.11,i%4?black:orange,.142,a)
  cyl(x+1.59*cos(a),.196,z+1.59*sin(a),.042,.017,nickel,6)
  if(i%4===0)ring(x,z,.202,1.49,.12,light,.118,a)
 }
 for(const s of [-1,1]){
  const u=x+s*2.35
  for(const [r,y,h,m] of [[.53,.14,.26,black],[.44,.48,.59,steel],[.36,.9,.28,iron],[.31,1.17,.2,orange],[.24,1.68,1.4,nickel],[.29,2.34,.4,ink],[.3,2.55,.055,amber]])
   cyl(u,y,z-1.17,r,h,m)
  hose([[u,1.8,z-1.1],[u+s*.41,1.55,z-.85],[u+s*.45,.33,z-.81],[u+s*.3,.11,z-1.18],[u,.08,z-2.9]],.069,black)
  hose([[u,2.2,z-1.2],[u-s*.33,2.4,z-1.39],[u-s*.6,2.61,z-1.41]],.123,steel)
  bevel(fixed,u-s*.68,2.61,z-1.41,.27,.36,.47,.08,black)
  box(u-s*.68,2.62,z-1.16,.17,.23,.02,amber)
 }
 const cx=-17.55,cz=4.11
 pool(cx,cz,3.4,2.65)
 for(const [r,y,h,m] of [[.82,.08,.16,black],[.58,.24,.18,steel],[.41,.73,1,iron],[.42,.98,.056,amber],[.32,1.43,.8,nickel]])cyl(cx,y,cz,r,h,m)
 bevel(fixed,cx,1.97,cz,2.09,1.31,.34,.13,iron).rotation.x=-.29
 scope(cx,2,cz+.192,1.88,1.06,'A01   /   ARMOURY','#ffad60','fit').rotation.x=-.29
 bevel(fixed,cx,1.3,cz+.36,1.91,.16,.64,.065,black).rotation.x=.15
 for(let i=0;i<11;i++)box(cx-.74+i*.14,1.39,cz+.38,.111,.05,.21,i===10?amber:steel).rotation.x=.15
 for(const s of [-1,1])hose([[cx+s*.95,1.72,cz],[cx+s*1.12,1.47,cz+.23],[cx+s*1.07,.38,cz+.06],[cx+s*.5,.1,cz]],.049,black)
 // Motorised spine table. The patient's boot plane and the bed share one hinge transform.
 const placeBed=stage()
 const rx=-17,rz=4.05
 pool(rx,2.15,7.6,6.81)
 bevel(fixed,rx,.19,2.04,3.01,.37,4.44,.18,gasket)
 bevel(fixed,rx,.43,1.82,2.45,.32,3.47,.15,steel)
 for(const s of [-1,1]){
  for(let j=0;j<2;j++){
   const strut=box(rx+s*.81,.765,2.1,.18,.16,2.76,j?light:iron)
   strut.rotation.x=(j?1:-1)*.179
  }
  bevel(fixed,rx+s*1.4,.42,2.1,.13,.16,3.67,.056,teal)
  box(rx+s*1.4,.517,2.1,.06,.016,3.51,mint)
 }
 const bed=group(rx,0,rz)
 bevel(bed,0,2.01,-.87,2.62,4.24,.37,.18,ceramic)
 bevel(bed,0,2.06,-.653,2.35,4.08,.14,.067,ink)
 for(const [y,h,w] of [[.62,1.08,2.04],[1.53,.62,2.2],[2.37,.91,2.29],[3.5,1.17,1.92]]){
  bevel(bed,0,y,-.48,w,h,.28,.124,y>3?teal:0x344951)
 }
 bevel(bed,0,-.024,-.075,2.49,.105,1.52,.05,iron)
 for(const s of [-1,1]){
  for(let i=0;i<3;i++)bevel(bed,s*1.235,.59+i*1.38,-.53,.18,1.02,.27,.085,light)
  for(let i=0;i<2;i++)box(s*1.232,1.26+i*1.38,-.53,.099,.24,.085,mint,bed)
  bevel(bed,s*.42,.04,.02,.66,.045,1,.019,gasket)
 }
 const scan=group(0,2,0,bed)
 const ray=new T.MeshBasicMaterial({color:0x64ffd2,opacity:.27,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 mesh(new T.PlaneGeometry(2.67,1.88),ray,0,0,.33,scan).rotation.x=-PI/2
 box(0,0,1.25,2.68,.02,.02,mint,scan)
 for(const side of [-1,1])box(side*1.33,0,.3,.052,.052,1.94,mint,scan)
 // Telescoping supports keep the lifting deck connected to its hinged base.
 const rams=[-1,1].map(s=>{
  const lower=wheel(root,0,0,0,.108,1,iron),upper=wheel(root,0,0,0,.073,1,nickel)
  const pivot=new V(rx+s*.94,.37,2.41)
  return ()=>{
   const hinge=new V(s*.94,1.98,-.89).applyQuaternion(bed.quaternion).add(bed.position)
   const mid=hinge.clone().lerp(pivot,.38)
   link(lower,pivot,mid);link(upper,mid,hinge)
  }
 })
 const arms=[]
 for(const s of [-1,1]){
  const base=group(rx+s*2.27,0,1.91)
  for(const [r,y,h,m] of [[.61,.125,.25,black],[.48,.5,.57,steel],[.43,.898,.32,ceramic],[.44,1.06,.06,mint],[.33,1.27,.39,ink]])wheel(base,0,y,0,r,h,m)
  const shoulder=joint(base,.36,ceramic),elbow=joint(base,.293,ceramic),wrist=joint(base,.193,teal)
  shoulder.position.y=1.45
  const upper=wheel(base,0,0,0,.198,1,ceramic),fore=wheel(base,0,0,0,.142,1,light)
  const actuator=wheel(base,0,0,0,.057,1,nickel),sleeve=wheel(base,0,0,0,.094,1,iron)
  const driver=wheel(base,0,0,0,.099,1,ink),tip=wheel(base,0,0,0,.057,.125,mint)
  arms.push((v,t)=>{
   const a=shoulder.position,b=elbow.position,c=wrist.position
   b.set(s*(.39-.64*v),2.88+.16*v,.18*s)
   c.set(-s*(.32+1.13*v),3.27-.48*v,s*(.28+.44*v)+.31*v*sin(t*2))
   link(upper,a,b);link(fore,b,c)
   const offset=new V(0,0,.215),mid=b.clone().lerp(c,.65).add(offset)
   link(sleeve,b.clone().add(offset),mid);link(actuator,mid,c.clone().add(offset))
   tip.position.copy(c).add(new V(-s*.19,-.56-.16*v*sin(t*4),0));link(driver,c,tip.position)
  })
  hose([[rx+s*2.29,.68,1.64],[rx+s*2.79,.34,1.12],[rx+s*2.41,.07,.48],[rx+s*1.19,.09,.17],[rx+s*.9,.37,.72]],.074,black)
 }
 const monitorX=rx-.25
 bevel(fixed,monitorX,2.31,-.06,3.26,1.83,.31,.14,black)
 scope(monitorX,2.31,.105,3.08,1.64,'M04   /   DIAGNOSTICS','#68f6c6','scan')
 for(const s of [-1,1]){
  cyl(rx+s*1.26,1,.01,.098,2.02,steel)
  hose([[rx+s*1.81,.19,.16],[rx+s*1.81,3.6,.16],[rx+s*1.43,4.21,.16],[rx+s*.86,4.29,.16]],.09,light)
 }
 bevel(fixed,rx,4.19,.19,3.26,.64,.42,.15,ink)
 text('REPAIRS',rx+.2,4.19,.41,2.42,.44,'#bdffec')
 for(const [w,h] of [[.36,.102],[.102,.36]])box(rx-1.23,4.19,.42,w,h,.06,mint)
 lamp(rx,4.25,3,0x9bffdf,37,7)
 placeBed(-.8,-2.8)
 // One optical firing lane. The projected reticle follows the trainee's muzzle.
 const placeLane=stage()
 const violet=lit(0xffd768),blue=lit(0xaadeff)
 pool(-3.49,9.77,8.82,5.84)
 bevel(fixed,-3.43,.021,9.82,7.51,.047,4.38,.022,ink)
 for(let i=0;i<15;i++)box(-6.94+.5*i,.051,9.82,.014,.008,4.21,steel)
 for(let i=0;i<9;i++)box(-3.43,.05,7.82+.5*i,7.32,.008,.014,steel)
 for(const s of [-1,1]){
  box(-3.46,.06,9.82+2.12*s,7.38,.02,.052,violet)
  for(let i=0;i<7;i++)box(-4.58+i*.47,.06,9.82+1.86*s,.2,.03,.086,light)
 }
 text('TRAINING',-3.67,.08,11.43,3.53,.42,'#ffda81',0,true)
 ring(-5.98,9.65,.066,1.11,.056,violet)
 const tx=-.83,tz=10.38
 for(const [radius,y,h,color] of [[.77,.115,.21,black],[.58,.24,.16,steel],[.45,.341,.06,violet],[.38,.41,.112,ink]])cyl(tx,y,tz,radius,h,color)
 const target=group(tx,2.15,tz),reticle=group(0,0,0,target)
 reticle.rotation.y=-1.1
 const holo=new T.MeshBasicMaterial({color:0x6c89ff,transparent:true,opacity:.21,side:T.DoubleSide,depthWrite:false})
 mesh(new T.CircleGeometry(.964,48),holo,0,0,0,reticle)
 for(let j=0;j<4;j++)mesh(new T.TorusGeometry(.17+j*.236,.018,6,52),j%2?violet:blue,0,0,0,reticle)
 for(let j=0;j<16;j++){
  const a=j*PI/8
  box(.974*cos(a),.974*sin(a),0,.144,j%4?.032:.082,.024,j%4?blue:violet,reticle).rotation.z=a
 }
 const projection=mesh(new T.CylinderGeometry(.73,.16,1.56,28,1,true),holo,tx,1.15,tz,root)
 const bolt=wheel(root,0,0,0,.024,1,sky)
 const pulse=mesh(new T.SphereGeometry(.13,10,8),white,0,0,0,root)
 lamp(-3.78,3.5,9.97,0x849cff,31,7)
 const offset=new V(-5.57,0,-16.07)
 placeLane(offset.x,offset.z)
 return (time,actors)=>{
  const patient=actors.find(a=>a.spot?.kind==='repair')
  const arriving=actors.find(a=>a.goal?.kind==='repair')
  const clearance=arriving?T.MathUtils.smoothstep(Math.hypot(arriving.position.x-(rx-.8),arriving.position.z-(rz-2.8)),.65,3.85):1
  const tilt=patient?T.MathUtils.smoothstep(patient.activity,0,1):clearance*actors.reduce((v,a)=>Math.min(v,T.MathUtils.smoothstep(Math.hypot(a.position.x-(rx-.8),a.position.z-(rz-2.8)),.65,2.81)),1)
  const b=bedPose(tilt);bed.position.y=b.height;bed.rotation.x=b.angle
  for(const ram of rams)ram()
  const work=patient?.service||0
  scan.visible=work>0;scan.position.y=2.06-1.9*cos(work*PI*4)
  for(const move of arms)move(T.MathUtils.smoothstep(work,0,.18)*(1-T.MathUtils.smoothstep(work,.84,1)),time)
  const trainee=actors.find(a=>a.drilling)
  const shot=trainee?.shot||0
  bolt.visible=pulse.visible=shot>0
  target.position.y=trainee?2.13+.24*sin(time*1.9):1.51
  target.position.z=tz+(trainee?.33*sin(time*1.22):0)
  target.scale.setScalar(trainee?1+.11*shot:.6)
  projection.scale.y=(target.position.y-.42)/1.56;projection.position.y=(target.position.y+.42)/2
  holo.opacity=trainee?.23+.27*shot:.09
  if(shot){
   const m=trainee.rack.muzzle()
   const src=new V(0,0,.52).applyMatrix4(m).applyQuaternion(trainee.unit.quaternion).add(trainee.unit.position).sub(offset)
   link(bolt,src,target.position);bolt.material=trainee.id%2?mint:amber
   pulse.position.copy(target.position);pulse.scale.setScalar(.6+1.62*shot)
  }
 }
}
