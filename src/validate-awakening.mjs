import assert from 'node:assert/strict'
import {Matrix4,Vector3,Vector4} from 'three'
import skeleton from './skeleton.json' with {type:'json'}
import {rigMotion,platePhase,onlineAt} from './awakening.mjs'

const rest=Object.fromEntries(Object.entries(skeleton.p).map(([name,p])=>[name,new Vector3(...p)]))
const joint=Object.fromEntries(Object.keys(rest).map(name=>[name,new Matrix4()]))
const bones=Object.values(joint),eyes=new Vector4(),kit=Array(13).fill(1)
const pose=rigMotion(bones,eyes)
const at=name=>rest[name].clone().applyMatrix4(joint[name])
const direction=()=>new Vector3(0,0,1).transformDirection(joint.Head)
const feet=['Foot.L','Foot.R']
pose(2,kit)
const planted=feet.map(at)
for(let i=1;i<=13;i++){
 assert.equal(platePhase(i,0),0)
 assert.equal(platePhase(i,onlineAt),1)
}
let maxStretch=0,blinks=0,closed=false
for(let tick=0;tick<=60*50;tick++){
 const t=tick/60
 pose(t,kit)
 if(t>2)feet.forEach((foot,i)=>assert(at(foot).distanceTo(planted[i])<1e-6))
 for(const m of bones)assert(Math.abs(m.determinant()-1)<1e-6)
 for(const side of ['.L','.R']){
  for(const [a,b] of [['UpperArm','Forearm'],['Forearm','Hand'],['Thigh','Shin'],['Shin','Foot']]){
   const u=a+side,v=b+side
   maxStretch=Math.max(maxStretch,Math.abs(at(u).distanceTo(at(v))-rest[u].distanceTo(rest[v])))
  }
 }
 if(!closed&&eyes.w>.8&&t>7)blinks++
 closed=eyes.w>.8
}
console.log({maxStretch,blinks})
assert(maxStretch<.00001)
assert(blinks>=8)
pose(2.72,kit)
assert(direction().y<-.48)
for(const [t,hand] of [[4.1,'Hand.R'],[5.4,'Hand.L'],[19.88,'Hand.L'],[40.58,'Hand.R']]){
 pose(t,kit)
 const target=at(hand).sub(new Vector3(0,2.88,0).applyMatrix4(joint.Head)).normalize()
 const dot=direction().dot(target)
 console.log(t,hand,dot)
 assert(dot>.85)
 const current=bones.map(m=>m.clone())
 if(t>=onlineAt){
  pose(onlineAt,kit,t)
  bones.forEach((m,i)=>assert(m.equals(current[i])))
 }
}
pose(0,kit)
const seated=bones.map(m=>m.clone())
pose(0,kit,19.88)
bones.forEach((m,i)=>assert(m.equals(seated[i])))
console.log('Activation, idle and shutdown passed')
