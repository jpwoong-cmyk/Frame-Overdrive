import * as T from 'three'
// A single draw for the robot's contact shadows. Project the live joints onto
// the terrain directly under the unit instead of using another shadow map.
export function fieldShadow(){
 const bounds=new T.PlaneGeometry(8,7).rotateX(-Math.PI/2)
 const uniforms={points:{value:Array.from({length:10},()=>new T.Vector2())}}
 const material=new T.ShaderMaterial({
  vertexShader:'varying vec2 st; void main(){st=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 st;uniform vec2 points[10];
  float cap(vec2 a,vec2 b,float r){
    vec2 p=st-a,d=b-a;
    float t=clamp(dot(p,d)/max(.001,dot(d,d)),0.,1.);
    return 1.-smoothstep(.54*r,r+.11,length(p-d*t));
  }
  void main(){
    float m=cap(points[0],points[1],.84);
    for(int i=0;i<2;i++){
      int k=2+4*i;
      m=max(m,cap(points[0],points[k],.49));
      m=max(m,cap(points[k],points[k+1],.34));
      m=max(m,cap(points[1],points[k+2],.4));
      m=max(m,cap(points[k+2],points[k+3],.36));
    }
    gl_FragColor=vec4(.035,.07,.095,.38*m);
  }`,uniforms,depthWrite:false,transparent:true})
 const obj=new T.Mesh(bounds,material)
 const keys=['Hips','Head','Shin.L','Foot.L','UpperArm.L','Hand.L','Shin.R','Foot.R','UpperArm.R','Hand.R']
 const v=new T.Vector3()
 return {obj,update(b){
  obj.position.copy(b.position);obj.position.y+=.075;obj.position.x+=1.7;obj.position.z+=1
  for(let i=0;i<10;i++){
   v.copy(b.joints[keys[i]]).applyMatrix4(b.rig.model.matrixWorld).sub(b.position)
   uniforms.points.value[i].set(v.x+.805*v.y-1.7,v.z+.46*v.y-1)
  }
 }}
}
