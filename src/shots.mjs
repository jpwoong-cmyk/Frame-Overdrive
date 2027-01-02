import * as T from 'three'
import {lights,goldLight,muzzleLight} from './weapon-fx.mjs'
import {colours} from './equipment.mjs'
import {stepShots} from './range.mjs'
const V=T.Vector3,Z=new V(0,0,1)
export function effects(scene,onHit){
 const group=new T.Group()
 scene.add(group)
 const geometry={
  ball:new T.SphereGeometry(1,12,8),
  bar:new T.CylinderGeometry(1,1,1,7).rotateX(Math.PI/2),
  ring:new T.TorusGeometry(1,.047,6,40),
  cone:new T.ConeGeometry(1,1,10).rotateX(Math.PI/2)
 }
 const shots=[],marks=[],pool={}
 const halo=new T.PlaneGeometry(2,2)
 function glow(at,c,r,life){
  const bin=pool.glow??=[]
  const m=bin.pop()||new T.Mesh(halo,new T.ShaderMaterial({
   uniforms:{hue:{value:new T.Color()},power:{value:1}},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 uv2d;void main(){uv2d=position.xy;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*p;}',
   fragmentShader:'varying vec2 uv2d;uniform vec3 hue;uniform float power;void main(){float a=max(0.,1.-length(uv2d));gl_FragColor=vec4(hue,power*a*a);}'
  }))
  m.name='glow';group.add(m)
  m.material.uniforms.hue.value.setHex(c);m.material.uniforms.power.value=1
  m.position.copy(at);m.scale.setScalar(r);m.material.opacity=1
  mark(m,life,1.24)
 }
 function take(type,c,opacity=1){
  const stash=pool[type]??=[]
  const m=stash.pop()||new T.Mesh(geometry[type],new T.MeshBasicMaterial({transparent:true,depthWrite:false}))
  m.material.color.setHex(c);m.material.opacity=opacity
  m.name=type;m.scale.setScalar(1);m.quaternion.identity()
  group.add(m);return m
 }
 function drop(m){group.remove(m);pool[m.name].push(m)}
 function mark(m,life,end=1,travel=new V()){
  marks.push({m,age:0,life,start:m.scale.clone(),alpha:m.material.opacity,end,travel})
 }
 function blob(at,r,c,a=1){
  const m=take('ball',c,a);m.scale.setScalar(r);m.position.copy(at);return m
 }
 function bar(m,from,to,r){
  const d=to.clone().sub(from)
  m.scale.set(r,r,d.length());m.position.lerpVectors(from,to,.5)
  if(d.lengthSq())m.quaternion.setFromUnitVectors(Z,d.normalize())
  return m
 }
 function spawn(s){
  const c=s.rank>=5&&lights[s.id]||colours[s.id],kind=s.spec.kind
  if(muzzleLight(s)){
   const ring=take('ring',goldLight,.93)
   ring.position.copy(s.from)
   ring.quaternion.setFromUnitVectors(Z,s.to.clone().sub(s.from).normalize())
   ring.scale.setScalar(.094+s.spec.kick*.22)
   mark(ring,.16,2.6)
   glow(s.from,goldLight,.52,.16)
  }
  s.colour=c;s.nodes=[];shots.push(s)
  if(kind!=='spread')glow(s.from,c,.76,.125)
  mark(blob(s.from,.11+s.spec.kick*.19,c),.105,.1)
  if(kind==='blade'){
   const slash=take('ring',c,.65);slash.position.copy(s.from);s.nodes.push(slash)
  }else if(kind==='beam'){
   for(const [w,col,opacity] of [[.17,c,.27],[.075,c,1],[.029,0xffffff,1]]){
    const laser=bar(take('bar',col,opacity),s.from,s.to,w)
    s.nodes.push(laser)
   }
  }else if(kind==='wave'){
   for(let i=0;i<3;i++)s.nodes.push(take('ring',i===1?0xfff6c2:c))
  }else if(kind==='orb'){
   const r=s.spec.size
   s.nodes.push(blob(s.from,r*1.4,c,.32),blob(s.from,r,c),blob(s.from,r*.59,0xfefaff),take('ring',0xc3a1ff))
  }else if(kind==='rocket'||kind==='shell'){
   s.nodes.push(take('bar',0x364552),take('cone',c),take('bar',0xffc456),take('bar',c,.54))
  }else s.nodes.push(take('bar',c),take('bar',0xfff0b3))
 }
 function update(s,p,t){
  const n=s.nodes,k=s.spec.kind,c=s.colour
  const dir=p.clone().sub(s.point).normalize()
  const at=d=>p.clone().addScaledVector(dir,d)
  if(k==='blade'){const m=n[0];m.position.lerpVectors(s.from,p,.5);m.scale.setScalar(Math.max(.15,s.from.distanceTo(p)*.48));m.quaternion.setFromUnitVectors(Z,s.to.clone().sub(s.from).normalize())}
  else if(k==='beam'){
   for(const m of n)bar(m,s.from,p,m.scale.x)
  }else if(k==='orb'){
   for(const m of n)m.position.copy(p)
   n[3].scale.setScalar(s.spec.size*1.64)
   n[3].quaternion.setFromUnitVectors(Z,dir);n[3].rotateX(s.elapsed*9)
   glow(p,c,s.spec.size*3,.08)
   mark(blob(p,s.spec.size*.9,c,.48),.19,.01)
  }else if(k==='wave'){
   n.forEach((m,i)=>{
    m.position.copy(at(-i*.36));m.quaternion.setFromUnitVectors(Z,dir)
    m.scale.setScalar(.35+1.45*Math.sqrt(t)+.13*i)
   })
  }else if(k==='rocket'||k==='shell'){
   const r=k==='rocket'?.114:.24
   bar(n[0],at(-3.6*r),p,r)
   n[1].position.copy(at(.7*r));n[1].quaternion.setFromUnitVectors(Z,dir)
   n[1].scale.set(r,r,1.5*r)
   bar(n[2],at(-3.6*r),at(-7*r),r*.78)
   bar(n[3],at(-4*r),at(-11*r),r*.5)
   mark(bar(take('bar',c,.65),s.point,p,r*.33),.24)
  }else{
   const r=k==='spread'?.032:.052
   const tail=at(-Math.min(p.distanceTo(s.from),k==='spread'?1.25:2.3))
   bar(n[0],tail,p,r*1.32);bar(n[1],tail,p,r*.52)
  }
 }
 function finish(s,target){
  s.ended=true
  const k=s.spec.kind
  for(const m of s.nodes){
   if(k==='beam'||k==='spread'||k==='tracer'||k==='blade')mark(m,k==='blade'?.19:k==='beam'?.145:.059,k==='blade'?1.15:1)
   else drop(m)
  }
  if(!target){
   mark(blob(s.point,.14+s.spec.kick*.43,s.colour,.82),.18,.14)
   return
  }
  onHit(target,s)
  const c=s.colour,r=k==='shell'?1.73:k==='rocket'?.86:k==='orb'?s.spec.size*3:k==='wave'?1.9:.27
  const pos=s.point
  glow(pos,c,1+r*1.95,.21)
  mark(blob(pos,r*.9,c,.75),.22,1.6)
  mark(blob(pos,r*.62,0xfffbee),.16,.05)
  if(r>.3){
   const halo=take('ring',c);halo.position.copy(pos)
   halo.quaternion.setFromUnitVectors(Z,s.from.clone().sub(pos).normalize())
   halo.scale.setScalar(r*.6);mark(halo,.33,3.2)
  }
  const sparks=k==='spread'?2:r>.3?8:4
  for(let i=0;i<sparks;i++){
   const a=i*2.4+s.elapsed*6,d=new V(Math.cos(a),Math.sin(a),Math.sin(a*2.78)).normalize()
   const length=.17+r*.25
   mark(bar(take('bar',i%2?c:0xffe29c),pos,pos.clone().addScaledVector(d,length),.035),.24,.08,d.multiplyScalar(length*4))
  }
 }
 return {spawn,clear(){
  for(const s of shots)for(const m of s.nodes)drop(m)
  for(const {m} of marks)drop(m)
  shots.length=marks.length=0
 },tick(dt,targets){
  for(let i=marks.length-1;i>=0;i--){
   const a=marks[i],f=(a.age+=dt)/a.life
   if(f>=1){drop(a.m);marks.splice(i,1);continue}
   a.m.position.addScaledVector(a.travel,dt/a.life)
   a.m.material.opacity=a.alpha*(1-f*f);if(a.m.name==='glow')a.m.material.uniforms.power.value=1-f;a.m.scale.copy(a.start).multiplyScalar(1+(a.end-1)*f)
  }
  stepShots(shots,dt,targets,update,finish)
 }}
}
