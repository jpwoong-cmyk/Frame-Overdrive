import {regionAt,districts} from './world.mjs'

// The atlas keeps its continental scale. Each crossing plays the last stretch
// of the original highway approaching the border, in either direction.
export function crossing(roads,from,to){
 const key=[from,to].sort().join('/')
 const road=roads.find(b=>b.site.key===key)?.site
 if(!road)return null
 const p=road.sample(road.border-10)
 const sign=regionAt(p.x,p.z)===from?1:-1
 const entry=road.border-sign*246,start=road.sample(entry)
 const gate=road.sample(road.border+sign*2)
 const yaw=Math.atan2(gate.x-start.x,start.z-gate.z)
 return {site:road,from,to,sign,entry,gate,...start,yaw,name:districts[to]}
}
export function limitStride(p,old,dt){
 const d=Math.hypot(p.x-old.x,p.z-old.z)
 if(d>dt*7.8){
  const fraction=dt*7.8/d
  p.x=old.x+(p.x-old.x)*fraction
  p.z=old.z+(p.z-old.z)*fraction
 }
}
export function interception(route,side,full){
 const site={...route.site,objective:true,name:'Intercept · '+route.name}
 const units=[0,1,2].map(i=>{
  const s=route.entry+route.sign*(130+i*9),lane=(i-1)*1.6
  return {id:1100+i,escort:true,side,hp:222,parts:full(),skin:i,s,lane,dir:-route.sign,
   speed:1.35,cool:1+i,...site.sample(s,lane)}
 })
 return {...route,site,units,remaining:150,visits:0,get left(){return units.filter(u=>u.hp).length}}
}
