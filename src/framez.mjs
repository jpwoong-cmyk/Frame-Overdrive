// FrameZ armour grows from the existing plate pivots. No separate skeleton or hit zones.
import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const cache=new WeakMap()
export function bossPlate(source,slot){
 if(![1,2,3,5,6,7,8,9,10,11].includes(slot))return source
 if(cache.has(source))return cache.get(source)
 const points=[],finishes=[],indices=[]
 const V=(x,y,z)=>new Vector3(x,y,z)
 function tri(a,b,c,f){
  const i=points.length/3
  points.push(...a,...b,...c);finishes.push(f,f,f);indices.push(i,i+1,i+2)
 }
 // Creased, swept armour blades with a recessed root and a lit spine.
 function blade(sign,start,end,radius,lit=true){
  const a=V(...start),b=V(...end)
  a.x*=sign;b.x*=sign
  const axis=b.clone().sub(a).normalize()
  const right=V(0,0,1).cross(axis).normalize(),flat=axis.clone().cross(right)
  const ring=(t,r)=>{
   const center=a.clone().lerp(b,t)
   center.z+=radius*Math.sin(t*Math.PI)*.48
   return [[1,0],[.08,.62],[-.08,.62],[-1,0],[0,-.58]].map(([x,y])=>
    center.clone().addScaledVector(right,radius*r*x).addScaledVector(flat,radius*r*y))
  }
  let prev=ring(0,1)
  for(const [t,r] of [[.21,1.04],[.27,.87],[.63,.51],[1,0]]){
   const next=ring(t,r)
   for(let i=0;i<5;i++){
    const j=(i+1)%5
    const f=t===.27?19:t===.21?20:i===1&&lit?16:[17,18,20,19,20][i]
    tri(prev[i],prev[j],next[j],f)
    if(r)tri(prev[i],next[j],next[i],f)
   }
   prev=next
  }
 }
 for(const s of [-1,1]){
  if(slot===1){
   blade(s,[.36,3.37,-.12],[.89,4.03,-.69],.16)
   blade(s,[.18,3.49,-.29],[.38,3.92,-.94],.105,false)
  }
  if(slot===5){
   blade(s,[.28,2.15,-.25],[.76,2.97,-1.14],.19)
   blade(s,[.28,1.92,-.30],[.62,2.38,-1.18],.15)
  }
 }
 const s=slot%2?-1:1
 if(slot===2||slot===3)blade(s,[.57,2.94,-.24],[.91,3.33,-.92],.108,false)
 if(slot===6||slot===7){
  blade(s,[.88,2.33,-.14],[1.72,2.97,-.65],.205)
  blade(s,[.99,2.23,-.15],[1.72,2.48,-.83],.153)
  blade(s,[1.01,2.18,-.16],[1.52,2.14,-.86],.12,false)
 }
 if(slot===8||slot===9){
  blade(s,[1.23,1.59,-.08],[1.65,2.01,-.51],.116)
  blade(s,[1.26,1.42,-.03],[1.59,1.60,-.47],.094,false)
 }
 if(slot===10||slot===11)blade(s,[.626,.85,0],[.91,1.20,-.36],.108)
 const spikes=new BufferGeometry()
 spikes.setAttribute('position',new Float32BufferAttribute(points,3))
 spikes.setAttribute('finish',new Float32BufferAttribute(finishes,1))
 spikes.setAttribute('joint',new Float32BufferAttribute(finishes.map(()=>source.attributes.joint.getX(0)),1))
 spikes.setIndex(indices);spikes.computeVertexNormals()
 const result=mergeGeometries([source,spikes])
 result.computeBoundingBox();cache.set(source,result)
 return result
}
