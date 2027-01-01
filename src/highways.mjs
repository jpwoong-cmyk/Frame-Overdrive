import {routes,regionAt,districts,shore,channel} from './world.mjs'

// Walk the original road polylines. Keep the patrol away from the built-up
// endpoints of each road, where local patrols take over.
function lane(points){
 const lengths=[0]
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i],a=points[i-1]
  lengths.push(lengths.at(-1)+Math.hypot(x-a[0],z-a[1]))
 }
 function sample(s,offset=0){
  let i=1
  while(i<lengths.length-1&&lengths[i]<s)i++
  const [x,z]=points[i-1],p=points[i],len=lengths[i]-lengths[i-1]
  const dx=(p[0]-x)/len,dz=(p[1]-z)/len
  return {x:x+dx*(s-lengths[i-1])-dz*offset,z:z+dz*(s-lengths[i-1])+dx*offset}
 }
 return {sample,lengths}
}
function corridors(){
 const choices=[]
 for(const path of routes){
  if(path.length<12)continue
  const {sample,lengths}=lane(path)
  for(let i=1;i<path.length;i++){
   const a=regionAt(...path[i-1]),b=regionAt(...path[i])
   if(a===b)continue
   let lo=lengths[i-1],hi=lengths[i]
   while(hi-lo>.1){
    const mid=(lo+hi)/2,p=sample(mid)
    if(regionAt(p.x,p.z)===a)lo=mid
    else hi=mid
   }
   function limit(sign){
    let s=hi
    while(true){
     const next=s+sign*25
     if(next<260||next>lengths.at(-1)-260)break
     const {x,z}=sample(next)
     if(shore(x,z)<45||Math.abs(z-channel(x))<60||regionAt(x,z)!==(sign<0?a:b))break
     s=next
    }
    return s
   }
   const min=limit(-1),max=limit(1)
   if(hi-min<350||max-hi<350)continue
   const key=[a,b].sort().join('/')
   choices.push({min,max,border:hi,sample,key,name:districts[a]+' – '+districts[b],road:true})
   break
  }
 }
 return choices
}
const choices=corridors()
export function highways(shuffle){
 const seen=new Set(),chosen=[],extras=[]
 for(const lane of shuffle(choices.slice())){
  if(seen.has(lane.key))extras.push(lane)
  else{chosen.push(lane);seen.add(lane.key)}
 }
 return chosen.concat(extras).slice(0,16)
}
export function walkRoad(u,site,dt){
 const {sample,min,max}=site
 const next=sample(u.s,u.lane)
 // A fighting unit can sidestep off the tarmac. Rejoin its route first.
 if(Math.hypot(u.x-next.x,u.z-next.z)>1.8)return next
 if(site.convoy)u.dir=1
 else if((u.dir>0&&u.s>=max)||(u.dir<0&&u.s<=min))u.dir*=-1
 u.s=Math.min(max,Math.max(min,u.s+u.dir*dt*u.speed))
 return sample(u.s,u.lane)
}
export function roadDrop(u,site,region){
 for(const sign of [-u.dir,u.dir]){
  const p=site.sample(u.s+sign*21)
  if(regionAt(p.x,p.z)===region)return {...p,yaw:Math.atan2(u.x-p.x,p.z-u.z)}
 }
 return {x:u.x,z:u.z,yaw:0}
}
