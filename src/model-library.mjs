import * as T from 'three'
import {bodyPlate} from './infantry.mjs'
import {readPack} from './assets.mjs'
import setMeta from './set-meta.json' with {type:'json'}
import {names,ranges} from './kinematics.mjs'
import {factions,packedSlots,partsPerSuit,infantryStart} from './roster.mjs'

const library=[]
const modelLoads=new Map(),meshOffsets=[]
export function geometryAt(i){
 if(library[i])return library[i]
 const slot=i<infantryStart?i:(i-infantryStart)%partsPerSuit+1
 if(i>=infantryStart&&!packedSlots.includes(slot)){
  const family=Math.floor((i-infantryStart)/partsPerSuit)
  return library[i]=bodyPlate(geometryAt(slot),family,slot)
 }
 const {start,packedModels}=meshOffsets[i],reader=new DataView(packedModels,start),nv=reader.getUint32(0,true),ni=reader.getUint32(4,true)
 const packed=new Int16Array(packedModels,start+8,nv*7)
 const p=new Float32Array(nv*3),n=new Float32Array(nv*3),m=new Float32Array(nv)
 for(let v=0;v<nv;v++){
  for(let k=0;k<3;k++){p[v*3+k]=packed[v*7+k]/8000;n[v*3+k]=packed[v*7+k+3]/32760}
  m[v]=packed[v*7+6]
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('finish',new T.BufferAttribute(m,1))
 const indexStart=start+8+nv*14
 // Copy index bytes into an aligned array; packed block boundaries need not be 4-byte aligned.
 g.setIndex(new T.BufferAttribute(new Uint32Array(packedModels.slice(indexStart,indexStart+ni*4)),1))
 const joints=new Float32Array(nv)
 const bindings=ranges[slot]
 bindings.forEach(([name,start],k)=>joints.fill(names.indexOf(name),start,bindings[k+1]?.[1]??nv))
 g.setAttribute('joint',new T.BufferAttribute(joints,1));g.computeBoundingBox()
 library[i]=i<infantryStart?g:bodyPlate(g,Math.floor((i-infantryStart)/partsPerSuit),slot)
 return library[i]
}
// Steel includes the chassis. Each subsequent set contributes 13 armour slots.
async function loadSet(id){
 const infantry=id==='infantry'
 const file=infantry?'infantry.gz':setMeta[id].file
 const packedModels=await readPack('src/'+file,file)
 const first=infantry?infantryStart:id===1?0:1+13*(id-1)
 const end=infantry?first+partsPerSuit*factions.X.troops.length-1:id*13
 let start=0
 for(let i=first;i<=end;i++){
  if(infantry&&!packedSlots.includes((i-first)%partsPerSuit+1))continue
  meshOffsets[i]={start,packedModels}
  const reader=new DataView(packedModels,start)
  start+=8+reader.getUint32(0,true)*14+reader.getUint32(4,true)*4
 }
 if(start!==packedModels.byteLength)throw new Error('Armour asset table mismatch for '+file)
}
export function ensureSet(id){
 if(!id)return
 if(!modelLoads.has(id))modelLoads.set(id,loadSet(id).catch(err=>{modelLoads.delete(id);throw err}))
 return modelLoads.get(id)
}

// Vendor calls can free their own set. The chassis and infantry are shared.
export function release(id){
 if(!Number.isInteger(id)||id<3||id>=setMeta.length)return
 for(let i=1+(id-1)*partsPerSuit;i<=id*partsPerSuit;i++){
  library[i]?.dispose();library[i]=null;meshOffsets[i]=null
 }
 modelLoads.delete(id)
}
