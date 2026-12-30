import {solve,rest,modes,names} from './kinematics.mjs'
import {writeFileSync} from 'node:fs'
const actions={}
for(const [key,{frames}] of Object.entries(modes)){
 let max=0,maxT=0,minDist=9
 const samples=[]
 for(let f=0;f<=frames*10;f++){
  const t=f/frames/10
  const {matrices,p}=solve(key,t)
  for(let [a,b] of [['Thigh','Shin'],['Shin','Foot'],['UpperArm','Forearm'],['Forearm','Hand']]){
   for(let side of ['.L','.R']){
    const e=Math.abs(p[a+side].distanceTo(p[b+side])-rest[a+side].distanceTo(rest[b+side]))
    if(e>max){max=e;maxT=t}
   }
  }
  minDist=Math.min(minDist,p['Foot.L'].distanceTo(p['Foot.R']))
  if(f%10===0)samples.push(Object.fromEntries(names.map(n=>[n,matrices[n].elements])))
 }
 console.log(key,max,maxT,minDist)
 actions[key]=samples
}
writeFileSync('poses.json',JSON.stringify(actions))
