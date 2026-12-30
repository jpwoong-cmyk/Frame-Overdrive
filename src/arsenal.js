import {Vector3} from 'three'

// Units are metres, seconds and damage per hit. A speed of Infinity is hitscan.
export const guns={
 shotgun:{name:'Shotgun',color:0xffbc57,delay:.78,speed:23,damage:8,kick:.29,count:9,spread:.18},
 plasma:{name:'Plasma gun',color:0x51dfff,delay:.59,speed:12,damage:44,kick:.15,radius:.14},
 mg:{name:'Machine gun',color:0xffdf89,delay:.094,speed:35,damage:7,kick:.038,spread:.045},
 laser:{name:'Laser',color:0xff3653,delay:.1,speed:Infinity,damage:6,kick:.008},
 rocket:{name:'Rocket',color:0xff752f,delay:1.25,speed:10,damage:85,kick:.2,radius:.095},
 rail:{name:'Railgun',color:0xb195ff,delay:1.45,speed:Infinity,damage:108,kick:.49},
 core:{name:'Plasma',color:0x27ffce,delay:1.35,speed:8,damage:105,kick:.36,radius:.28},
 burst:{name:'Burst impact',color:0xff903d,delay:1.8,speed:15,damage:125,kick:.44,range:4.4}
}
export const mods={speed:'Speed',stability:'Recoil reduction',jump:'Jump'}
const head=['shotgun','plasma','mg'],side=['laser',...head],heavy=['rocket','rail']
export const mounts=[
 ['Head',head,[0,3.55,.32],'plasma'],
 ['Side head L',side,[.77,2.99,.14],'laser'],
 ['Side head R',side,[-.77,2.99,.14],'laser'],
 ['Shoulder L',heavy,[1,2.55,0],'rocket'],
 ['Shoulder R',heavy,[-1,2.55,0],'rail'],
 ['Forearm L',side,[1.23,1.55,.43],'mg'],
 ['Forearm R',side,[-1.23,1.55,.43],'shotgun'],
 ['Chest',['core','burst'],[0,2.02,.43],'core'],
 ['Left',Object.keys(mods),[.66,.67,-.25],'speed'],
 ['Right',Object.keys(mods),[-.66,.67,-.25],'stability']
]
export const defaults=mounts.map(m=>m[3])
export function driveStats(loadout){
 const count=type=>loadout.slice(8).filter(x=>x===type).length
 return {speed:3.4*(1+.3*count('speed')),kick:1-.35*count('stability'),height:1.1*(1+.4*count('jump'))}
}

// Distance along a normalized ray to the first contact with a spherical hurtbox.
// Test the entire movement segment so high speed rounds can't tunnel through it.
export function contact(origin,direction,center,radius){
 const delta=center.clone().sub(origin),along=delta.dot(direction)
 const disc=radius*radius-delta.lengthSq()+along*along
 if(disc<0||along+Math.sqrt(disc)<0)return Infinity
 return Math.max(0,along-Math.sqrt(disc))
}
export function rounds(type,origin,aim,random=Math.random){
 const gun=guns[type],axis=aim.clone().sub(origin).normalize()
 const right=new Vector3(0,1,0).cross(axis).normalize(),up=axis.clone().cross(right)
 return Array.from({length:gun.count||1},(_,i)=>{
  const a=random()*Math.PI*2
  const spread=(gun.spread||0)*(gun.count?Math.sqrt(i/gun.count):Math.sqrt(random()))
  const dir=axis.clone().addScaledVector(right,Math.cos(a)*spread).addScaledVector(up,Math.sin(a)*spread).normalize()
  return {type,gun,pos:origin.clone(),dir,travel:0}
 })
}
