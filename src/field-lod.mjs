import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const cache=new WeakMap()
// Collapse small details within a single material and bone. Keep all joints movable.
function reduce(g){
 if(cache.has(g))return cache.get(g)
 const {position:p,joint:j,finish:f,normal:n}=g.attributes
 const bins=new Map(),lookup=new Uint32Array(p.count),indices=[]
 const pos=[],norm=[],weight=[],joint=[],finish=[]
 const q=11.5
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const key=((((Math.round(x*q)+34)*80+Math.round(y*q))*80+Math.round(z*q)+34)*32+j.getX(i))*128+f.getX(i)
  let k=bins.get(key)
  if(k===undefined){
   k=weight.length;bins.set(key,k)
   weight.push(0);joint.push(j.getX(i));finish.push(f.getX(i))
   pos.push(0,0,0);norm.push(0,0,0)
  }
  weight[k]++;lookup[i]=k
  pos[3*k]+=x;pos[3*k+1]+=y;pos[3*k+2]+=z
  norm[3*k]+=n.getX(i);norm[3*k+1]+=n.getY(i);norm[3*k+2]+=n.getZ(i)
 }
 for(let k=0;k<weight.length;k++){
  const l=Math.hypot(...norm.slice(k*3,k*3+3))||1
  for(let i=0;i<3;i++){norm[k*3+i]/=l;pos[k*3+i]/=weight[k]}
 }
 const ids=g.index.array
 for(let i=0;i<ids.length;i+=3){
  const a=lookup[ids[i]],b=lookup[ids[i+1]],c=lookup[ids[i+2]]
  if(a!==b&&a!==c&&b!==c)indices.push(a,b,c)
 }
 const part=new T.BufferGeometry()
 for(const [id,vals,size] of [['position',pos,3],['normal',norm,3],['finish',finish,1],['joint',joint,1]])
  part.setAttribute(id,new T.Float32BufferAttribute(vals,size))
 part.setIndex(indices)
 cache.set(g,part);return part
}
const merged=new WeakMap()
export function addFieldLOD(rig){
 const parts=rig.model.children.filter(p=>p.geometry?.attributes.joint)
 if(!parts.length)return
 function detail(){
  const kit=parts[1].geometry
  if(!merged.has(kit))merged.set(kit,mergeGeometries(parts.map(p=>reduce(p.geometry))))
  return merged.get(kit)
 }
 const low=new T.Mesh(detail(),parts[0].material)
 rig.updateDetail=()=>{low.geometry=detail()}
 low.frustumCulled=false;rig.model.add(low)
 rig.distance=d=>{
  const useLow=d>14
  low.visible=useLow
  for(const part of parts)part.visible=!useLow
 }
}
