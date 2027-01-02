import {gameStorage} from './cloud.mjs'
import {saves} from './save-keys.mjs'
import {Group} from 'three'
import {fitOpponent,readGear,rememberGear,catalogue} from './equipment.mjs'
import {names,rest,braceHeavy} from './kinematics.mjs'
import {heavyGun} from './arm-arsenal.mjs'
export const sides=zone=>['arm','shoulder'].includes(zone)?['L','R']:['']
export function changeGear(load,zone,id,side=''){
 const next={...load},key=zone+side
 if(id===heavyGun){
  if(next.armL===id&&next.armR===id){delete next.armL;delete next.armR}
  else next.armL=next.armR=id
 }else{
  if(zone==='arm'&&(next.armL===heavyGun||next.armR===heavyGun)){delete next.armL;delete next.armR}
  if(next[key]===id)delete next[key];else next[key]=id
 }
 return next
}
export function loadout(pilot,id=null,storage=gameStorage()){
 const key=saves.fittings(pilot)+'.'+id
 let load={}
 if(id===null)load=readGear()
 else{
  const saved=JSON.parse(storage.getItem(key)||'{}')||{}
  for(const [zone,,...items] of catalogue)for(const s of sides(zone))
   if(items.some(([k])=>k===saved[zone+s]))load[zone+s]=saved[zone+s]
  if(load.armL===heavyGun||load.armR===heavyGun)load.armL=load.armR=heavyGun
 }
 return {get value(){return load},reload(){
  load=id===null?readGear():JSON.parse(storage.getItem(key)||'{}')
 },save(next){
  if(id===null){if(!rememberGear(next))throw Error('No storage')}
  else storage.setItem(key,JSON.stringify(next))
  load=next
 }}
}
// Reuse arena socket placement without changing the HQ armour mesh list.
export function sockets(parent,bones,kit){
 const group=new Group(),pose=Object.fromEntries(names.map((n,i)=>[n,bones[i]]))
 parent.add(group)
 const armour=kit.map(v=>v?1:0)
 let last,fit,visuals
 const clear=()=>{group.traverse(o=>o.material?.dispose());group.clear()}
 return {
  update(load,flash=0,dissolve=0,copies=null){
   for(let i=0;i<kit.length;i++)armour[i]=kit[i]?1:0
   if(last!==load||visuals!==copies){
    clear();fit=fitOpponent(group,load,armour,rest)
    if(copies)fit.illuminate(copies)
    last=load;visuals=copies
   }
   if(load.armR===heavyGun){
    // Park the heavy receiver along the right wrist, as in the arena.
    const armPose={...pose}
    braceHeavy(armPose,{},0)
    for(const k of ['UpperArm.R','Forearm.R','Hand.R','Guard.R'])pose[k].copy(armPose[k])
    pose.HeavyWeapon=armPose.HeavyWeapon
   }
   fit.update(pose,0,flash,0,0)
   for(const mesh of group.children)mesh.material.uniforms.dissolve.value=dissolve
  },
  muzzle(){return group.children[0]?.matrix},
  dispose(){clear();parent.remove(group)}
 }
}
