import {Mesh,PlaneGeometry,ShaderMaterial,DoubleSide,Matrix4} from 'three'
import {names} from './kinematics.mjs'

// Two wisps start at the edges of the visor. They use the head transform even during a dash.
export function eyeAura(part,kit){
 const blue=kit.role==='story'||(kit.boss&&kit.set!==2)||false
 const active=blue||!!kit.boss
 part.material.uniforms.blueEyes.value=blue
 if(part.aura){
  part.aura.visible=active
  part.aura.material.uniforms.blue.value=blue
  return part.aura
 }
 if(!active)return
 const joint=names.indexOf('Head')
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const material=new ShaderMaterial({
  uniforms:{blue:{value:blue},head:{value:new Matrix4()},clock:{value:0}},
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
   uniform bool blue;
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
    if(blue){
     float filament=1.-smoothstep(.0,.024,abs(k));
     float glow=1.-smoothstep(.0,.20,abs(y));
     vec3 tint=mix(vec3(.005,.16,1.),vec3(.19,.82,1.),core*core);
     tint+=vec3(.42,.28,.0)*filament;
     gl_FragColor=vec4(tint,f*max(max(core,.8*veil),.42*glow));
     return;
    }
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
 return aura
}
