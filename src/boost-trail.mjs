import {Group,PlaneGeometry,Mesh,Color,ShaderMaterial,DoubleSide,AdditiveBlending} from 'three'
import {dashDuration} from './dash.mjs'

// Crossed ribbons stay visible both from behind and across the arena.
// Anchor the tail to the launch point, independent of mouse rotation.
export function boostTrail(scene,colour){
 const trail=new Group()
 scene.add(trail)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const ribbon=new PlaneGeometry(1,1).rotateX(Math.PI/2).translate(0,0,.5)
 const material=new ShaderMaterial({
  uniforms:{hue:{value:new Color(colour)},power:{value:1}},
  side:DoubleSide,transparent:true,depthWrite:false,blending:AdditiveBlending,
  vertexShader:`varying vec2 coord;
   void main(){
    coord=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform vec3 hue; uniform float power; varying vec2 coord;
   void main(){
    float s=coord.y;
    float d=abs(coord.x-.5)*2./(.17+.83*s);
    float core=1.-smoothstep(.015,.095,d);
    float halo=pow(max(0.,1.-d),3.);
    float edge=(1.-smoothstep(.0,.04,abs(d-.48)))*s;
    gl_FragColor=vec4(mix(hue,vec3(1.),core*.92),power*s*(core+.77*halo+.42*edge));
   }`
 })
 for(const side of [-1,1]){
  for(const tilt of [0,Math.PI/2]){
   const mesh=new Mesh(ribbon,material)
   mesh.position.set(side*.43,.48,0)
   mesh.rotation.z=tilt+side*.25
   trail.add(mesh)
  }
 }
 trail.visible=false
 return state=>{
  const dash=state?.dash
  const age=dash?state.time-dash.started:Infinity
  const fade=Math.max(0,(age-dashDuration)/.17)
  trail.visible=fade<1&&!reduced.matches
  if(!trail.visible)return
  const length=dash.length*.5*(1-Math.cos(Math.PI*dash.elapsed/dashDuration))
  trail.rotation.y=Math.atan2(dash.dir.x,dash.dir.z)
  trail.position.copy(dash.from).addScaledVector(dash.dir,length*fade)
  trail.scale.set(1,1,length*(1-fade))
  material.uniforms.power.value=1-fade
 }
}
