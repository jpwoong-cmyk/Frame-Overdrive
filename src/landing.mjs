import {ground,bank,biome,solids,TILE} from './region.mjs'
import {shore} from './world.mjs'

// Use the same obstacle radii as the movement solver. Reject steep or submerged landings.
export function landing(x,z){
 if(shore(x,z)<0)return null
 const cache=new Map()
 function nearby(a,b){
  const i=Math.floor(a/TILE),j=Math.floor(b/TILE),k=i+j*2048
  if(!cache.has(k))cache.set(k,biome(i,j))
  return cache.get(k)
 }
 function clear(a,b){
  if(bank(a,b)<23||shore(a,b)<22)return false
  const h=ground(a,b)
  if([[2,0],[-2,0],[0,2],[0,-2]].some(([u,v])=>Math.abs(ground(a+u,b+v)-h)>1.45))return false
  if(solids.some(o=>Math.abs(a-o.x)<o.w+1.7&&Math.abs(b-o.z)<o.d+1.7))return false
  for(const dx of [-11,11])for(const dz of [-11,11])
   if(nearby(a+dx,b+dz).some(o=>Math.max(Math.abs(a-o.x),Math.abs(b-o.z))<(o.rock?.76:.19)*o.scale+1.6))return false
  return true
 }
 for(let i=0;i<370;i++){
  const d=3.5*Math.sqrt(i),a=Math.round(x+d*Math.cos(i*2.4)),b=Math.round(z+d*Math.sin(i*2.4))
  if(clear(a,b))return {x:a,z:b}
 }
 return null
}
