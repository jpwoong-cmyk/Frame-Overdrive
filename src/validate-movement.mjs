import {Group,Vector3,Vector4} from 'three'
import assert from 'node:assert/strict'
import {fighter,createRival,registerHit} from './combat.mjs'
import {solve,rest} from './kinematics.mjs'
import {fitOpponent} from './equipment.mjs'
import {animateEyes,previewEyes} from './optics.mjs'

function simulate(hz,moving){
 const model=new Group()
 const gear=fitOpponent(model,{armR:'rattle',shoulderL:'salvo'},Array(13).fill(2),rest)
 const rig={model,gear,pose(mode,t,effects,state){
  const result=solve(mode,t,effects,state)
  state.joints=result.p
  gear.update(result.matrices,0,result.recoil,result.air,false,state.flashes)
  return result.p.Hips.y
 }}
 const player=fighter(0,11),rival=createRival(rig)
 const path=[]
 let maxSpin=0,maxSpeed=0,maxSide=0,maxTurn=0,fast=0,focused=0,tracked=0
 for(let i=0;i<15*hz;i++){
  if(moving)player.position.set(10*Math.sin(1.1*i/hz),0,9*Math.cos(.73*i/hz)+4)
  player.boxes[1]={position:player.position.clone().add(new Vector3(0,2,0))}
  const yaw=model.rotation.y
  rival.step(player,1/hz,true,()=>{})
  const {velocity:v,eyes,look}=rival.bot
  if(i>0)maxSpin=Math.max(maxSpin,Math.abs(model.rotation.y-yaw)*hz)
  maxSpeed=Math.max(maxSpeed,v.length())
  if(v.length()>2.5){
   fast++
   const dir=new Vector3(Math.sin(model.rotation.y),0,Math.cos(model.rotation.y))
   maxSide=Math.max(maxSide,1-v.clone().normalize().dot(dir))
  }
  maxTurn=Math.max(maxTurn,Math.abs(look))
  if(eyes.z>.8)focused++
  if(Math.abs(eyes.x)>.015)tracked++
  assert(Math.abs(model.position.x)<=22&&Math.abs(model.position.z)<=22)
  if((i+1)%hz===0)path.push(model.position.clone())
 }
 console.log({hz,moving,maxSpin,maxSpeed,maxSide,maxTurn,fast,focused,tracked})
 assert(maxSpin<=4.701&&fast>hz&&tracked>hz&&focused>hz)
 if(!moving)assert(maxSide<.01)
 return path
}
const base=simulate(60,false)
for(const hz of [20,30,120]){
 const path=simulate(hz,false)
 const max=Math.max(...path.map((p,i)=>p.distanceTo(base[i])))
 console.log(hz,'Hz max positional difference',max)
 assert(max<.15)
}
simulate(60,true)
const a=fighter(1,3),b=fighter(0,0)
animateEyes(b,.1,true)
assert(b.eyes.z>.85)
registerHit(a,b,{id:'auto',key:'armR'})
animateEyes(b,.07,false)
assert(b.eyes.w>.98)
registerHit(a,b,{id:'auto',key:'armR'})
assert.equal(b.blinkAge,.07)
animateEyes(b,.5,false)
assert(b.eyes.w===0&&b.eyes.z<.03)
const eye=new Vector4()
assert(previewEyes(eye,'eyes',.675,0,0).w>.98)
assert(previewEyes(eye,'eyes',.33,0,0).z>.98)
console.log('Passed forward motion, turn rate, eye tracking, attack, hit and recovery.')
