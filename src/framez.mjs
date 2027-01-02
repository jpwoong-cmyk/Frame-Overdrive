// FrameZ armour grows from the existing plate pivots. No separate skeleton or hit zones.
import {BufferGeometry,Float32BufferAttribute,Vector3,Mesh,PlaneGeometry,ShaderMaterial,DoubleSide,Matrix4} from 'three'
import {names} from './kinematics.mjs'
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

// Two wisps start at the edges of the visor. They use the head transform even during a dash.
export function eyeAura(part,on){
 if(!on){if(part.aura)part.aura.visible=false;return}
 if(part.aura){part.aura.visible=true;return}
 const joint=names.indexOf('Head')
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const material=new ShaderMaterial({
  uniforms:{head:{value:new Matrix4()},clock:{value:0}},
  transparent:true,depthWrite:false,side:DoubleSide,
  vertexShader:`
   uniform mat4 head;
   varying vec2 p;
   void main(){
    p=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*head*vec4(p.x,p.y+3.05,.585-.21*abs(p.x),1.);
   }`,
  fragmentShader:`
   uniform float clock;
   varying vec2 p;
   void main(){
    float x=abs(p.x)-.29;
    float f=smoothstep(0.,.12,x)*(1.-smoothstep(.24,.70,x));
    float y=p.y+.14-.52*x-.065*sin(x*10.+clock*2.)*x;
    float k=y-.105*sin(x*16.-clock*3.+p.x)*x;
    float w=.12-.11*x;
    float core=1.-smoothstep(.01,w,abs(k));
    float veil=1.-smoothstep(.0,w*.67,abs(y-.11*x-.07*sin(23.*x-clock*2.)));
    float edge=1.-smoothstep(.0,.018,abs(k+.024));
    gl_FragColor=vec4(vec3(.006,.001,.009)+vec3(.44,.0,.035)*edge*(1.-x*1.4),f*max(core,.73*veil));
   }`
 })
 const aura=part.aura=new Mesh(new PlaneGeometry(2.08,1),material)
 aura.frustumCulled=false
 aura.onBeforeRender=()=>{
  material.uniforms.head.value.copy(part.material.uniforms.bones.value[joint])
  material.uniforms.clock.value=still?0:performance.now()*.001
 }
 part.add(aura)
}
