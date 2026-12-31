import {Vector3} from 'three'
import assert from 'node:assert/strict'
import {catalogue} from './equipment.mjs'
import {profiles,muzzle,magazines,trigger,firstHit,pathPoint} from './range.mjs'
// Legacy instant-fire fixtures remain for backwards compatibility; Grade 01 has separate charge/heat tests.
const equipped=catalogue.filter(([zone])=>zone!=='shin').flatMap(([,title,...items])=>items.map(([id])=>id))
assert(equipped.every(id=>profiles[id]))
const weapons=Object.keys(profiles).filter(id=>!profiles[id].heat&&!['guard','repair'].includes(profiles[id].kind))
for(const id of weapons){
 const spec=profiles[id]
 for(let i=0;i<12;i++)assert(muzzle(id,i).every(Number.isFinite))
 const arms=magazines([{key:'a',id},{key:'b',id},{key:'c',id:'speed'}])
 assert.equal(arms.length,2)
 const events=[]
 const emit=(m,n)=>events.push([m.key,n])
 trigger(arms,0,true,'a',emit)
 trigger(arms,.01,true,'a',emit)
 assert.deepEqual(events,[['a',0]])
 for(let i=1;i<=6;i++)trigger(arms,i*.1,false,'a',emit)
 assert.equal(events.length,id==='salvo'?6:1)
 trigger(arms,spec.period+1,true,'',emit)
 assert.deepEqual(events.slice(-2).map(e=>e[0]),['a','b'])
}
const v=z=>new Vector3(0,0,z)
const targets=[10,5,-3].map(z=>({position:v(z),radius:1}))
assert.equal(firstHit(v(0),v(20),targets).distance,4)
assert.equal(firstHit(v(0),v(3),targets),null)
assert.equal(firstHit(v(0),v(3),targets,1).distance,3)
const route={from:v(0),to:v(10),arc:2,side:new Vector3(1,0,0),curve:1}
assert.deepEqual(pathPoint(route,.5).toArray(),[1,2,5])
assert.deepEqual(pathPoint(route,1),route.to)
console.log('Passed 13 weapon profiles, independent triggers, salvo timing, paths and collisions.')
const {drive}=await import('./range.mjs')
function simulate(sprint,speed,rate=60){
 const state={velocity:v(0),position:v(0),gait:0,jump:null,time:0}
 for(let i=0;i<rate;i++){
  state.time=i/rate
  const pose=drive(state,1/rate,v(1),sprint,false,speed,30)
  if(i===rate-1)assert.equal(pose.mode,sprint?'run':'walk')
 }
 return state.position.z
}
assert(simulate(true,0)>simulate(false,0))
assert(Math.abs(simulate(true,2)/simulate(true,0)-1.24)<.001)
assert(Math.abs(simulate(true,0,30)-simulate(true,0,120))<.1)
const state={velocity:v(0),position:v(0),gait:0,jump:null,time:0}
for(let i=0;i<70;i++){
 const pose=drive(state,1/60,v(1),true,i===0||i===20,1,2)
 if(i===30)assert.equal(pose.mode,'jump')
}
assert.equal(state.jump,null)
assert.equal(state.position.z,2)
console.log('Passed movement, frame rate, upgrades, jump lock and boundary checks.')
const {launch}=await import('./range.mjs')
const {Matrix4}=await import('three')
for(const id of weapons){
 const mount={id,mesh:{matrixWorld:new Matrix4().makeTranslation(0,2,0)},spec:profiles[id]}
 const fired=[]
 launch(mount,0,new Vector3(0,2,20),s=>fired.push(s))
 assert.equal(fired.length,id==='salvo'?1:mount.spec.count||1)
 for(const shot of fired){
  assert(shot.from.y>1.8&&shot.from.y<2.2)
  assert(shot.duration>=0&&shot.duration<2)
  assert(pathPoint(shot,1).distanceTo(shot.to)<.001)
 }
}
console.log('All live shots originate at transformed muzzle locations.')
const {solve,rest}=await import('./kinematics.mjs')
for(const clip of ['walk','run','idle','jump']){
 for(let i=0;i<=90;i++){
  const t=i/90
  const live={recoil:.85*Math.max(0,Math.sin(i*.7)),brace:Math.min(1,t*4)}
  const {matrices,p}=solve(clip,t,{jump:2,left:true,right:true},live)
  for(const m of Object.values(matrices))assert(Math.abs(m.determinant()-1)<1e-6)
  for(const side of ['.L','.R']){
   for(const [part,child] of [['UpperArm','Forearm'],['Forearm','Hand'],['Thigh','Shin'],['Shin','Foot']]){
    const joint=rest[child+side].clone().applyMatrix4(matrices[part+side])
    assert(joint.distanceTo(p[child+side])<.001,clip+' '+part+' '+t)
   }
  }
 }
}
console.log('Checked recoil and joint alignment through live walking, running and boosted jumps.')

// Exercise the real shot meshes and hit callbacks in a Three.js scene without a GPU.
const {Scene}=await import('three')
const {effects}=await import('./shots.mjs')
const scene=new Scene()
let hits=0
const fx=effects(scene,()=>hits++)
const discs=[{position:new Vector3(0,2,20),radius:1.32}]
for(const id of weapons){
 for(const miss of [false,true]){
  const m=magazines([{id,key:'mounted',mesh:{matrixWorld:new Matrix4().makeTranslation(0,2,0)}}])
  hits=0
  const aim=new Vector3(miss?14:0,2,20)
  for(let tick=0;tick<185;tick++){
   trigger(m,tick/60,tick<30,'mounted',(mount,seq)=>launch(mount,seq,aim,fx.spawn))
   fx.tick(1/60,discs)
  }
  if(miss)assert.equal(hits,0,id+' off target')
  else{
   assert(hits>0,id+' on target')
   if(id==='salvo')assert.equal(hits,6)
   console.log(id,'hits',hits)
  }
  assert.equal(scene.children[0].children.length,0,id+' expired shot graphics')
 }
}
fx.clear()
