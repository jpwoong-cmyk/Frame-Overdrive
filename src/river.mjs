import * as T from 'three'
import {river} from './region.mjs'
import {airLight} from './atmosphere.mjs'
export const waterLevel=-2.12
// A strip following the valley floor limits water shading to the channel.
export function channelMesh(){
 const geom=new T.PlaneGeometry(2672,39,1336,20)
 geom.rotateX(-Math.PI*.5)
 const pos=geom.attributes.position
 for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)+river(pos.getX(i)))
 geom.computeBoundingSphere()
 return geom
}
export const ripples=`
float axisY(float x){return -68.+19.*sin(x*.009)*sin((x+360.)*.007)*sin((x-520.)*.008);}
vec3 wavePosition(vec3 p){
 float z=p.z-axisY(p.x),along=p.x-clock*1.34;
 float wave=.018*sin(1.62*along+.78*z)+.011*sin(3.8*z-.93*p.x-2.15*clock);
 float fade=1.-smoothstep(11.,15.42,abs(z));
 p.y+=wave*fade*(.64+windPower*.59);
 return p;
}
`
// A second camera below the river looks up at the reflecting bank. The
// reflection projection is kept with each sample, even on skipped frames.
export function riverMirror(surface,sky,u){
 const aux=new T.PerspectiveCamera(),pv=new T.Matrix4(),frustum=new T.Frustum(),box=new T.Box3()
 const dir=new T.Vector3(),lastDir=new T.Vector3(),lastPos=new T.Vector3(1e5,1e5,1e5)
 const target=new T.WebGLRenderTarget(2,2,{
  minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false
 })
 target.texture.name='Kestrel river reflection'
 u.reflectionMap.value=target.texture
 let last=-100,priorProjection=0
 function update(renderer,scene,camera,time,mode,quality){
  u.reflectionStrength.value=0
  if(!mode||camera.position.y<waterLevel+.15)return
  const pos=camera.position
  const distance=Math.abs(pos.z-river(pos.x))
  if(distance>67)return
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  box.min.set(pos.x-110,waterLevel-.14,-103)
  box.max.set(pos.x+110,waterLevel+.14,-33)
  if(!frustum.intersectsBox(box))return
  u.reflectionStrength.value=1-T.MathUtils.smoothstep(distance,41,67)
  camera.getWorldDirection(dir)
  const longEdge=[320,512,704][quality],aspect=camera.aspect
  const w=Math.round(longEdge*Math.min(1,aspect)),h=Math.round(longEdge/Math.max(1,aspect))
  const wait=1/[10,16,24][quality]
  if(w===target.width&&h===target.height&&time>=last&&time-last<wait&&
    dir.dot(lastDir)>.998&&pos.distanceToSquared(lastPos)<.64&&priorProjection===camera.fov)return
  target.setSize(Math.max(1,w),Math.max(1,h))
  lastPos.copy(pos);lastDir.copy(dir);priorProjection=camera.fov;last=time
  aux.position.copy(pos);aux.position.y=2*waterLevel-pos.y
  dir.y=-dir.y
  aux.up.set(0,1,0).applyQuaternion(camera.quaternion);aux.up.y=-aux.up.y
  aux.lookAt(dir.add(aux.position))
  aux.near=camera.near;aux.far=camera.far;aux.aspect=aspect
  aux.fov=camera.fov+8
  aux.updateProjectionMatrix();aux.updateMatrixWorld()
  u.reflectionVP.value.multiplyMatrices(aux.projectionMatrix,aux.matrixWorldInverse)
  const original=renderer.getRenderTarget()
  surface.visible=false
  sky.position.copy(aux.position);u.mirrorPass.value=1
  try{
   renderer.setRenderTarget(target)
   renderer.render(scene,aux)
  }finally{
   renderer.setRenderTarget(original)
   surface.visible=true;sky.position.copy(pos)
   u.mirrorPass.value=0
  }
 }
 return {update,dispose:()=>target.dispose()}
}

export const waterShader=airLight+`
float bridgeSteel(vec2 p,vec2 ray,float side){
 // Intersect the reflected view with a truss side, using its actual bay spacing.
 float t=(side*7.16-p.x)/(abs(ray.x)>.001?ray.x:.001);
 float z=p.y+t*ray.y;
 float y=t-2.12;
 float X=abs(fract((z+22.)/5.5+.5)-.5)*5.5;
 float brace=abs(1.-2.*abs(fract((z+22.)/11.)-.5));
 float bar=min(abs(y-.25),abs(y-8.8));
 float gap=min(bar-.385,min(X-.315,abs(y-(.8+brace*7.4))-.42));
 float mask=(1.-smoothstep(-.19,.29,gap))*(1.-smoothstep(21.8,22.3,abs(z)));
 return mask*smoothstep(-.2,.25,y)*(1.-smoothstep(8.8,9.3,y));
}
uniform sampler2D riverDetail,reflectionMap;
uniform mat4 reflectionVP;
uniform float reflectionStrength;
float axisY(float x){return -68.+19.*sin(x*.009)*sin((x+360.)*.007)*sin((x-520.)*.008);}
float channelDepth(float across){
 return max(0.,4.6*(1.-smoothstep(11.,20.,abs(across)))-2.12);
}
vec3 channelFloor(vec2 p){
 vec4 stone=texture2D(surfaces,p*.167);
 vec4 fine=texture2D(surfaces,p*.724);
 vec3 bed=mix(vec3(.209,.228,.201),vec3(.709,.667,.5),stone.a);
 bed+=(stone.r-.5)*.34+(fine.r-.5)*.37+(fine.b-.5)*.23;
 return bed;
}
void main(){
 vec2 p=wp.xz;
 float curve=axisY(p.x);
 float crossStream=p.y-curve,across=abs(crossStream);
 float slope=.5*(axisY(p.x+1.)-axisY(p.x-1.));
 float depth=channelDepth(across);
 float speed=1.-smoothstep(7.,16.,across);
 vec2 stream=vec2(p.x,crossStream);
 float time=clock;
 float gust=windPower*gustAt(p);
 // Advect successive ripple scales at different speeds. Rotate the smallest
 // waves towards the prevailing wind so the layers do not slide in lockstep.
 vec4 broad=texture2D(riverDetail,(stream-vec2(time*1.15,0.))*.056);
 vec4 med=texture2D(riverDetail,(stream-vec2(time*.82,.07*time))*.124+.027*broad.rg);
 vec4 eddies=texture2D(riverDetail,(stream-vec2(time*.29,.018*time))*.215+.038*broad.gr);
 med=mix(eddies,med,speed);
 vec4 fine=texture2D(riverDetail,mat2(.837,.547,-.547,.837)*(p-air*weatherTime*.53-vec2(time*.34,0.))*.301+.026*med.gr);
 vec2 wave=(broad.rg-.5)*.202+(med.rg-.5)*.123+(fine.rg-.5)*(.047+.056*gust);
 wave.x-=slope*wave.y;
 wave*=mix(.53,1.,speed)*(.72+.33*gust);
 vec3 n=normalize(vec3(wave.x,1.,wave.y));
 vec3 eye=normalize(cameraPosition-wp);
 vec3 ray=reflect(-eye,n);
 float range=length(cameraPosition-wp);
 float grazing=1.-clamp(dot(eye,n),.0,1.);
 float fres=.052+.948*pow(grazing,3.74);
 float bend=clamp(depth,.0,1.);
 vec3 bed=channelFloor(p+wave*1.69*bend);
 float caustic=pow(max(.0,1.-abs(med.a+fine.a-1.)*4.8),3.);
 bed+=vec3(.136,.152,.102)*caustic*bend;
 // Wavelength-dependent absorption keeps submerged gravel legible at the edge.
 vec3 through=exp(-vec3(1.82,.797,.68)*depth/max(.48,eye.y));
 vec3 deep=mix(vec3(.042,.238,.232),vec3(.066,.334,.322),broad.b);
 vec3 water=mix(deep,bed,through);
 float axis=p.x< -180.?-360.:(p.x>260.?520.:0.);
 vec2 local=p-vec2(axis,-68.);
 vec2 dir=ray.xz/max(.06,ray.y);
 vec3 reflected=mix(vec3(.13,.257,.219),clearSky(ray),smoothstep(.055,.582,ray.y+.107*(med.b-.5)));
 if(abs(local.x)<69.){
  float truss=max(bridgeSteel(local,dir,-1.),bridgeSteel(local,dir,1.));
  reflected=mix(reflected,vec3(.48,.217,.135),truss*.87);
  vec2 deck=abs(local+dir*.88);
  reflected=mix(reflected,vec3(.075,.125,.15),1.-smoothstep(-.33,.32,max(deck.x-7.45,deck.y-22.)));
 }
 if(reflectionStrength>.0){
  vec4 proj=reflectionVP*vec4(wp.x,-2.12,wp.z,1.);
  vec2 uv=.5+.5*proj.xy/max(.0001,proj.w);
  vec2 edge=abs(uv-.5);
  float weight=(1.-smoothstep(.417,.499,max(edge.x,edge.y)))*reflectionStrength;
  vec3 perturb=ray-reflect(-eye,vec3(0.,1.,0.));
  vec2 delta=(reflectionVP*vec4(perturb,0.)).xy;
  vec2 ripple=clamp(.195*delta,vec2(-.047),vec2(.047));
  vec3 real=texture2D(reflectionMap,clamp(uv+ripple,vec2(.001),vec2(.999))).rgb;
  reflected=mix(reflected,real*vec3(.931,.974,.983),weight*step(.0,proj.w));
 }
 float openSun=1.-blocked(n);
 vec3 color=mix(water*(.52+.48*openSun),reflected,.191+.77*fres);
 float glint=max(0.,dot(sun,ray));
 color+=vec3(1.,.937,.776)*openSun*(.8*pow(glint,103.)+1.61*pow(glint,1100.));
 float silver=smoothstep(.824,.983,fine.a+.42*wave.y+.18*(med.a-.45));
 color+=vec3(.485,.61,.68)*silver*openSun*(.3+.7*speed);
 // The shallow last metre and small eddies break into thin, intermittent foam.
 float lace=abs(across-15.31+(med.b-.5)*.54+.12*sin(time*2.6+p.x*2.11));
 float wash=(1.-smoothstep(.052,.33,lace))*smoothstep(.27,.64,fine.a+.31*(med.a-.5));
 float bubbles=smoothstep(.71,.892,med.a*.45+fine.a*.55)*smoothstep(10.9,15.6,across);
 float pier=length(vec2(abs(local.x)-5.75,abs(local.y)-16.1));
 wash+=.48*smoothstep(.43,.71,fine.a)*exp(-.68*pier*pier);
 color=mix(color,vec3(.861,.921,.91)*(.8+.2*openSun),min(.89,.76*wash+.83*bubbles));
 gl_FragColor=vec4(mist(color),1.);
}
`
