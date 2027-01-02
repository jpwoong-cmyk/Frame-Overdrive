import * as T from 'three'
import {level} from './upgrades.mjs'

export const goldLight=0xffce43
const palette={
 orange:[0xff6218,'rattler01','ironfang01','colossus01'],
 amber:[0xffac23,'needle01','jackal01','striker01'],
 copper:[0xff763e,'breach01','scatterjaw01','impact'],
 violet:[0xb366ff,'spark01','ember01','pulse01','arc01','furnace01','nova01','reactor'],
 cyan:[0x1bedff,'lumen01','lance01','prism01'],
 crimson:[0xff2248,'hail01','vanguard01'],
 emerald:[0x15ff9b,'technician01'],
 gold:[goldLight,'boulder01'],
 blue:[0x298aff,'speed','damp','jump']
}
export const lights=Object.fromEntries(Object.values(palette).flatMap(([hex,...ids])=>ids.map(id=>[id,hex])))
export const socketKey=k=>k==='armHeavy'?'armR':k.replace(/^(cap|temple|shin)[LR]$/,'$1')
const prefers=q=>globalThis.matchMedia?.(q)?.matches===true
const mobile=()=>prefers('(pointer: coarse)')||prefers('(max-width: 760px)')
const reduced=()=>prefers('(prefers-reduced-motion: reduce)')

// Local coordinates stay attached to the metal even on mirrored and spinning parts.
export const circuitShader=`
 varying vec3 rail;
 uniform vec3 energy;
 uniform float rank,clockFX;
 float stripe(float d,float width){
  float aa=max(.003,fwidth(d)*.6);
  return 1.-smoothstep(width-aa,width+aa,abs(d));
 }
 vec3 energise(vec3 base,float insert,float rimLight,float fire){
  float z=rail.z;
  float stepOut=clamp((z-.32)*5.,0.,1.)-clamp((z-.68)*6.,0.,1.);
  float along=abs(rail.x)*.62+abs(rail.y)*.38;
  float path=along-.24-.13*stepOut;
  float gate=smoothstep(.04,.14,z)*(1.-smoothstep(.83,.95,z));
  float seam=stripe(path,.023)*gate;
  float collar=stripe(z-.74,.009)+stripe(z-.19,.006);
  float line=max(seam,.8*collar);
  float wave=rank>=6.?(.5+.5*sin(clockFX*2.4)):0.;
  float flow=rank>=7.?pow(.5+.5*cos(6.283*(z-clockFX*.68)),6.):0.;
  float drive=.58+.055*(rank-5.)+.23*wave+.56*flow+fire*.84;
  vec3 light=energy+vec3(.08+.22*flow+.30*fire);
  vec3 c=mix(base,light*drive,max(line*.94,insert));
  c+=energy*(.19*exp(-25.*abs(path))*gate+rimLight*.09)*(drive+.3);
  if(rank>=9.)c+=energy*rimLight*(.25+.38*flow+.25*fire);
  if(rank>=10.){
   float second=stripe(path+.073,.014)*gate+stripe(z-.79,.012);
   float runner=pow(.5+.5*cos(6.283*(z+clockFX*.87)),4.);
   vec3 gold=vec3(1.,.69,.075);
   c=mix(c,(gold+.26*runner)*(1.+.52*runner+fire),min(1.,second));
   c+=gold*runner*(rimLight*.46+.2*insert);
  }
  return c;
 }`

// All sparks, arc ribbons and soft glows for a mount share one draw.
// position stores ribbon progress, transverse coordinate and strand number.
const batches=new Map()
function ribbons(rank,lite){
 const key=rank+'-'+lite
 if(batches.has(key))return batches.get(key)
 const vertices=[],indices=[]
 function strip(strand,n){
  const start=vertices.length/3
  for(let i=0;i<=n;i++){
   vertices.push(i/n,-1,strand,i/n,1,strand)
   if(i===0)continue
   const a=start+2*i
   indices.push(a-2,a-1,a,a,a-1,a+1)
  }
 }
 for(let i=1;i<=(lite?3:7);i++)strip(i,1)
 if(rank>=9){
  strip(0,1)
  strip(-1,lite?9:16)
  if(!lite||rank===10)strip(-2,lite?9:16)
  if(!lite&&rank===10)strip(-3,16)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setIndex(indices)
 batches.set(key,g)
 return g
}
const vertex=`
 uniform float clockFX,pulse,rank,phase;
 uniform vec3 energy,pivot,span;
 varying vec2 offsetFX;
 varying vec3 lightFX;
 varying float alphaFX;
 float hash(float k){return fract(sin(k*77.31)*4123.67);}
 vec3 arc(float t,float k,float time){
  float a=k*2.4+time*1.56+t*2.5;
  float jitter=hash(k+floor(time*11.)+floor(t*32.)*7.)-.5;
  float radius=.28+sin(3.14159*t)*(.38+jitter*.45);
  return vec3(cos(a)*radius,sin(a)*radius,.1+.8*t);
 }
 vec3 point(vec3 u){
  vec3 p=(u-vec3(0.,0.,.5))*span;
  #ifdef LEG
   p=vec3(p.x,-p.z,p.y);
  #endif
  return (modelViewMatrix*vec4(pivot+p,1.)).xyz;
 }
 void main(){
  float t=position.x,side=position.y,k=position.z;
  float time=clockFX+phase;
  float width=min(span.x,span.y);
  vec3 at;
  vec3 gold=vec3(1.,.68,.08);
  offsetFX=vec2(t*2.-1.,side);
  lightFX=rank>=10.&&(k==-2.||k>3.)?gold:energy;
  if(k==0.){
   at=point(vec3(0.,0.,.83));
   at.xy+=offsetFX*width*1.18;
   alphaFX=.24+pulse*.31;
  }else if(k<0.){
   at=point(arc(t,k,time));
   vec2 dir=point(arc(t+.03,k,time)).xy-point(arc(t-.03,k,time)).xy;
   vec2 normal=normalize(vec2(-dir.y,dir.x)+vec2(.00001));
   at.xy+=normal*side*width*.057;
   alphaFX=(.56+.32*sin(time*6.+k)+pulse*.55)*sin(t*3.14159);
  }else{
   float age=fract(time*(.76+.64*hash(k))+k*.372);
   float a=hash(k*8.+floor(time*(.76+.64*hash(k))))*6.283;
   float radius=.38+(.54+.33*pulse)*(age+t*.15);
   vec3 p=vec3(cos(a)*radius,sin(a)*radius,.3+.42*hash(k)+.22*age);
   at=point(p);
   at.y+=width*(.16*age-.44*age*age);
   at.xy+=vec2(-sin(a),cos(a))*side*width*.035;
   alphaFX=(1.-age)*(1.2+pulse);
  }
  gl_Position=projectionMatrix*vec4(at,1.);
 }`
const fragment=`
 uniform float dissolve,ghost;
 varying vec2 offsetFX;
 varying vec3 lightFX;
 varying float alphaFX;
 void main(){
  float edge=max(0.,1.-dot(offsetFX,offsetFX));
  float v=edge*edge;
  gl_FragColor=vec4(lightFX+.4*v,v*alphaFX*(1.-dissolve)*(1.-ghost));
 }`
export function illuminate(mesh,copy,key){
 const id=mesh.name,rank=copy?.id===id?level(copy):0
 if(rank<5||!lights[id])return
 const mat=mesh.material,u=mat.uniforms,leg=key.startsWith('shin')
 const box=mesh.geometry.boundingBox,pivot=box.getCenter(new T.Vector3()),span=box.getSize(new T.Vector3())
 // Centre the field on the receiver rather than the bracket against the arm.
 if(key.startsWith('arm')||key.startsWith('temple'))pivot.x=0
 if(leg)[span.y,span.z]=[span.z,span.y]
 const phase=key.endsWith('R')?1.7:0
 const defines={ENHANCED:1,...(leg?{LEG:1}:{})}
 mat.defines=defines
 Object.assign(u,{rank:{value:rank},clockFX:{value:0},phase:{value:phase},
  energy:{value:new T.Color(lights[id]).convertLinearToSRGB()},pivot:{value:pivot},span:{value:span}})
 const motion=!reduced()
 mesh.onBeforeRender=()=>{u.clockFX.value=motion?performance.now()*.001:0}
 if(rank<8||!motion)return
 const fx=new T.Mesh(ribbons(rank,mobile()),new T.ShaderMaterial({
  uniforms:u,defines,vertexShader:vertex,fragmentShader:fragment,
  transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true
 }))
 fx.name='Weapon discharge'
 fx.frustumCulled=false
 mesh.add(fx)
}
export function muzzleLight(s){
 if(s.rank!==10||!lights[s.id]||reduced())return false
 return !mobile()||s.primary
}
