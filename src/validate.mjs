import {solve,rest,modes,names,ranges} from './kinematics.mjs'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
const pack=Buffer.concat(['steel.gz','extra.gz'].map(f=>gunzipSync(readFileSync(f))))
let ptr=0
const probes=[]
assert.equal(ranges.length,40)
for(let g=0;g<40;g++){
 const n=pack.readUInt32LE(ptr),count=pack.readUInt32LE(ptr+4)
 ptr+=8
 assert.equal(ranges[g][0][1],0)
 for(const [joint,index] of ranges[g]){
  assert(names.includes(joint)&&index<n)
 }
 const f=g===0?ranges[g].filter(([j])=>j.startsWith('Foot')):ranges[g].filter(([j])=>j.startsWith('Foot'))
 for(const [k,start] of f){
  const until=ranges[g].find(([,i])=>i>start)?.[1]??n
  let points=[]
  for(let i=start;i<until;i++){
   const pt=new Vector3(...[0,2,4].map(x=>pack.readInt16LE(ptr+i*14+x)/8000))
   if(pt.y<=.065)points.push(pt)
  }
  probes.push([k,points])
 }
 ptr+=14*n+4*count
}
assert.equal(ptr,pack.length)
for(const [mode,{frames}] of Object.entries(modes)){
 const start=solve(mode,0),end=solve(mode,1)
 for(const k of names)assert(start.matrices[k].elements.every((el,i)=>Math.abs(el-end.matrices[k].elements[i])<1e-6),'seam '+mode+' '+k)
 let err=0,min=Infinity,maxContact=0
 for(let f=0;f<=frames*4;f++){
  const {matrices,p}=solve(mode,f/frames/4)
  for(const m of Object.values(matrices))assert(Math.abs(1-m.determinant())<1e-6)
  for(const [a,b] of [['Thigh','Shin'],['Shin','Foot'],['UpperArm','Forearm'],['Forearm','Hand']]){
   for(const s of ['.L','.R']){
    const difference=p[b+s].distanceTo(rest[b+s].clone().applyMatrix4(matrices[a+s]))
    err=Math.max(err,difference)
   }
  }
  if(f%4===0){
   let base=Infinity
   for(const [k,points] of probes){
    const m=matrices[k].elements
    for(const v of points)base=Math.min(base,v.x*m[1]+v.y*m[5]+v.z*m[9]+m[13])
   }
   min=Math.min(min,base);maxContact=Math.max(base,maxContact)
  }
 }
 console.log(mode,'joint error',err.toExponential(1),'lowest sole',min.toFixed(4),'max airborne gap',maxContact.toFixed(4))
 assert(err<1e-6&&min>=-.004)
}
