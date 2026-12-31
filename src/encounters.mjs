import {routes,shore,channel} from './world.mjs'
// Fixed geography, different patrol deployment every time a pilot leaves the garage.
export function patrolRoute(seed){
 let state=seed>>>0
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const index=new Map(),key=(x,z)=>Math.floor(x/500)+256*Math.floor(z/500)
 for(const road of routes){
  let gap=450+random()*650
  for(let i=1;i<road.length-1;i++){
   const [x,z]=road[i],prev=road[i-1]
   gap-=Math.hypot(x-prev[0],z-prev[1])
   if(gap>0||Math.hypot(x,z)<1250||Math.abs(z-channel(x))<100||shore(x,z)<140)continue
   gap=420+random()*1250
   if(random()<.21)continue
   const id=key(x,z)
   if(!index.has(id))index.set(id,[])
   const length=Math.hypot(x-prev[0],z-prev[1])
   index.get(id).push({name:'Road patrol',x,z,road:true,dx:(x-prev[0])/length,dz:(z-prev[1])/length})
  }
 }
 return (x,z)=>{
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const set=index.get(key(x,z)+i+j*256)
   if(set)for(const a of set)if((a.x-x)**2+(a.z-z)**2<119**2)return a
  }
 }
}
export function squad(random,limit=3){
 const n=1+Math.floor(random()*limit),m=1+Math.floor(random()*limit)
 return [n,m]
}
