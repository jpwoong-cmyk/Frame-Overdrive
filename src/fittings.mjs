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
export function loadout(pilot,id=null,storage=localStorage){
 const key='frame.hq.fittings.v1.'+encodeURIComponent(pilot)+'.'+id
 let load={}
 if(id===null)load=readGear()
 else{
  const saved=JSON.parse(storage.getItem(key)||'{}')||{}
  for(const [zone,,...items] of catalogue)for(const s of sides(zone))
   if(items.some(([k])=>k===saved[zone+s]))load[zone+s]=saved[zone+s]
  if(load.armL===heavyGun||load.armR===heavyGun)load.armL=load.armR=heavyGun
 }
 return {get value(){return load},save(next){
  if(id===null){if(!rememberGear(next))throw Error('No storage')}
  else storage.setItem(key,JSON.stringify(next))
  load=next
 }}
}
// Reuse arena socket placement without changing the HQ armour mesh list.
export function sockets(parent,bones,kit){
 const group=new Group(),pose=Object.fromEntries(names.map((n,i)=>[n,bones[i]]))
 parent.add(group)
 let last,fit
 const clear=()=>{for(const o of group.children)o.material.dispose();group.clear()}
 return {
  update(load,flash=0){
   if(last!==load){clear();fit=fitOpponent(group,load,kit,rest);last=load}
   if(load.armR===heavyGun){
    // Park the heavy receiver along the right wrist, as in the arena.
    const armPose={...pose}
    braceHeavy(armPose,{},0)
    for(const k of ['UpperArm.R','Forearm.R','Hand.R','Guard.R'])pose[k].copy(armPose[k])
    pose.HeavyWeapon=armPose.HeavyWeapon
   }
   fit.update(pose,0,flash,0,0)
  },
  muzzle(){return group.children[0]?.matrix},
  dispose(){clear();parent.remove(group)}
 }
}
