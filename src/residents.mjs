import * as T from 'three'
import {profiles} from './crew.mjs'
import {crewGeometry,animateCrew} from './crew-rig.mjs'
import {sockets} from './fittings.mjs'
import {liftAt} from './layout.mjs'
import {bedPose} from './workshop.mjs'
const blank={},practice={armR:'striker01'},beam={armR:'prism01'}
const v=T.Vector3
export function residents(root,body,shadow){
 const parts=body.children.filter(o=>o.isMesh)
 let shared
 function add(a){
  if(!shared)shared=parts.map(o=>crewGeometry(o.geometry))
  const profile=profiles[a.id]
  const unit=new T.Group(),hold=new T.Group(),book=new T.Group(),pad=new T.Group()
  const bones=Array.from({length:17},()=>new T.Matrix4()),eyes=new T.Vector4()
  parts.forEach((o,i)=>{
   const m=o.material.clone(),u=m.uniforms
   u.bones.value=bones;u.optics.value=eyes;u.ghost.value=0;u.power.value=1;u.visibility.value=1;u.accent.value=0
   const color=new T.Color([2,3,4,8,9,12,13].includes(i)?profile.trim:profile.color).convertLinearToSRGB()
   u.coat.value.set(color.r,color.g,color.b,i?1:0)
   m.transparent=false;m.depthWrite=true
   const part=new T.Mesh(shared[i],m);part.frustumCulled=false;unit.add(part)
  })
  unit.add(hold);hold.add(book,pad);root.add(unit)
  function box(parent,color,x,y,z,w,h,d){
   const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}))
   o.position.set(x,y,z);parent.add(o);return o
  }
  for(const s of [-1,1]){
   const leaf=new T.Group();leaf.rotation.y=s*.34;book.add(leaf)
   box(leaf,0x82391d,.287*s,0,0,.576,.84,.092)
   box(leaf,0xe9cda4,.285*s,0,.014,.535,.783,.095)
   box(leaf,s>0?0x95412a:0x602619,.287*s,0,.074,.578,.838,.032)
   for(const y of [-.304,.304])box(leaf,0xe9b35f,.286*s,y,.097,.484,.018,.012)
   if(s>0)for(let j=0;j<4;j++)box(leaf,0xffe5b4,.283,.115-j*.071,.097,j===0?.364:.237,.028,.013)
  }
  box(book,0xbd7630,0,0,.071,.1,.85,.138)
  box(pad,0x112738,0,0,0,1.02,.774,.123)
  box(pad,0x237483,0,0,.067,.932,.675,.018)
  box(pad,0x6aeeff,0,.27,.091,.85,.024,.01)
  for(let j=0;j<6;j++)box(pad,0x9cf6ff,-.23,.166-j*.074,.094,j%2?.312:.225,.02,.011)
  const chart=box(pad,0x6bedff,.203,-.015,.097,.255,.255,.01)
  box(pad,0x164254,.203,-.015,.108,.159,.159,.01)
  const ground=new T.Mesh(new T.PlaneGeometry(3.6,2.48),new T.MeshBasicMaterial({map:shadow,transparent:true,opacity:.98,depthWrite:false}))
  ground.rotation.x=-Math.PI/2;unit.add(ground)
  const rack=sockets(unit,bones,Array(13).fill(1))
  Object.assign(a,{rack,unit,hold,book,pad,bones,eyes,ground,chart})
 }
 function update(actors,reduced){
  for(const a of actors){
   if(a.post){if(a.unit)a.unit.visible=false;continue}
   if(!a.unit)add(a)
   a.unit.visible=true
   const t=reduced?1.4:a.phase
   const {unit,ground,book,pad,chart}=a
   unit.position.copy(a.position)
   unit.position.y=.028+liftAt(a.position)
   const tilt=a.kind==='repair'?T.MathUtils.smoothstep(a.activity,0,1):0
   unit.rotation.set(0,a.yaw,0)
   if(tilt){const b=bedPose(tilt);unit.position.y=b.height;unit.rotation.x=b.angle}
   // Keep the crew's feet clear of the practice deck.
   const lane=T.MathUtils.smoothstep(a.position.x,-7.5,-6.8)*(1-T.MathUtils.smoothstep(a.position.x,-.3,.36))*T.MathUtils.smoothstep(a.position.z,7.45,7.88)*(1-T.MathUtils.smoothstep(a.position.z,11.74,12.2))
   if(!tilt)unit.position.y+=.046*lane
   ground.visible=tilt<.02
   ground.position.y=.015;book.visible=a.kind==='read';pad.visible=a.kind==='study'
   chart.rotation.z=t
   animateCrew(a,t)
   a.drilling=a.kind==='train'&&a.activity>.94&&!a.goal
   a.shot=a.drilling&&!reduced&&t%2.6<1.28?Math.max(0,1-(t%.32)/.156):0
   a.rack.update(a.drilling?(a.id%2?beam:practice):blank,a.shot)
  }
 }
 return update
}
