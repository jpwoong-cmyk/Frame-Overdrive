// Visibility graph around floor obstacles. Bounds already include clearance
// for the chassis. The pilot, crew and automatic repair trips share one map.
import {Vector3 as V, MathUtils} from 'three'
const {clamp}=MathUtils
export const spot=(x,z)=>new V(x,0,z)
export function navigation([left,right,back,front],blocks){
 const onFloor=p=>p.x>=left&&p.x<=right&&p.z>=back&&p.z<=front
 function clear(a,b){
  for(const [l,r,t,u] of blocks){
   let lo=0,hi=1
   for(const [from,delta,min,max] of [[a.x,b.x-a.x,l,r],[a.z,b.z-a.z,t,u]]){
    if(Math.abs(delta)<1e-7){if(from<=min||from>=max){hi=-1;break}continue}
    const s=(min-from)/delta,e=(max-from)/delta
    lo=Math.max(lo,Math.min(s,e));hi=Math.min(hi,Math.max(s,e))
   }
   if(lo<hi)return false
  }
  return true
 }
 const legal=p=>onFloor(p)&&clear(p,p)
 const corners=[]
 for(const [l,r,t,b] of blocks)for(const x of [l-.045,r+.045])for(const z of [t-.045,b+.045]){
  const p=spot(x,z);if(legal(p))corners.push(p)
 }
 function snap(p){
  const goal=spot(clamp(p.x,left,right),clamp(p.z,back,front))
  if(legal(goal))return goal
  const near=[...corners]
  for(const [l,r,t,b] of blocks)near.push(spot(l-.04,goal.z),spot(r+.04,goal.z),spot(goal.x,t-.04),spot(goal.x,b+.04))
  return near.filter(legal).sort((a,b)=>a.distanceToSquared(goal)-b.distanceToSquared(goal))[0]?.clone()
 }
 function path(start,destination){
  const goal=snap(destination)
  if(!goal)return []
  if(clear(start,goal))return [goal]
  const nodes=[start,goal,...corners],dist=nodes.map(()=>Infinity),prev=[],visited=new Set()
  dist[0]=0
  for(;;){
   let k=-1
   for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&dist[i]<(k===-1?Infinity:dist[k]))k=i
   if(k===-1)return []
   if(k===1)break
   visited.add(k)
   for(let i=1;i<nodes.length;i++){
    if(visited.has(i))continue
    const cost=dist[k]+nodes[k].distanceTo(nodes[i])
    if(cost<dist[i]&&clear(nodes[k],nodes[i])){prev[i]=k;dist[i]=cost}
   }
  }
  const route=[]
  for(let k=1;k!==0;k=prev[k])route.unshift(nodes[k].clone())
  return route
 }
 function slide(p,dx,dz){
  const a=spot(clamp(p.x+dx,left,right),p.z)
  if(clear(p,a))p.x=a.x
  a.x=p.x;a.z=clamp(p.z+dz,back,front)
  if(clear(p,a))p.z=a.z
 }
 return {legal,clear,snap,path,slide}
}
