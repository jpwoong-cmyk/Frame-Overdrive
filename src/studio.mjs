import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const mint=0x45edff,rose=0xff406c
export function studio(scene){
 scene.background=new T.Color(0x090e24)
 scene.fog=new T.FogExp2(0x0f1739,.016)
 const materials=new Map(),batches=new Map()
 function metal(col){
  if(!materials.has(col))materials.set(col,new T.MeshBasicMaterial({color:col}))
  return materials.get(col)
 }
 function panel(x,y,z,w,h,d,c){
  const g=new T.BoxGeometry(w,h,d).translate(x,y,z)
  if(!batches.has(c))batches.set(c,[])
  batches.get(c).push(g)
 }
 // The derivative-width lines stay fine at long distances. Bloom is painted into the grid.
 const grid=new T.ShaderMaterial({
  vertexShader:'varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
  fragmentShader:`varying vec3 p;
  float line(vec2 q,float size){
   vec2 a=abs(fract(q+.5)-.5)/max(fwidth(q),vec2(.0001));
   return 1.-smoothstep(0.,size,min(a.x,a.y));
  }
  void main(){
   vec2 q=p.xz;
   float far=smoothstep(12.,62.,distance(cameraPosition,p));
   float b=abs(max(abs(q.x),abs(q.y))-23.4);
   float r=length(q);
   vec3 base=vec3(.034,.063,.127)+vec3(.008,.028,.07)*cos(.35*q.y);
   vec3 cyan=vec3(.01,.67,1.);
   base+=cyan*(.22*line(q*.5,1.05)+.28*line(q*.125,1.32)+.08*line(q*.125,5.));
   base+=vec3(.42,.09,.84)*(.8*exp(-5.*b)+.3*exp(-b));
   base+=cyan*(.84*exp(-22.*abs(r-7.8))+.24*exp(-5.*abs(r-8.2)));
   gl_FragColor=vec4(mix(base,vec3(.061,.102,.212),far*.93),1.);
  }`
 })
 const floor=new T.Mesh(new T.PlaneGeometry(70,70),grid)
 floor.rotation.x=-Math.PI/2;floor.position.y=-.018;scene.add(floor)
 for(let i=0;i<4;i++){
  const flat=i%2===0,sign=i<2?-1:1
  const strip=(offset,y,d,w,h,depth,c)=>panel(flat?offset:sign*d,y,flat?sign*d:offset,flat?w:depth,h,flat?depth:w,c)
  strip(0,10,32.2,65,22,.5,0x0c142a)
  for(const y of [.18,5.2,12,18])strip(0,y,31.8,64,.055,.13,y>10?0x705bea:0x319efc)
  for(let j=-32;j<=32;j+=4){
   const high=6+Math.cos(j*.7)*1.6
   strip(j,high/2,31,3.7,high,.72,0x111d37)
   strip(j,high,31,3.7,.055,.8,0x38589f)
   strip(j,1,30.58,2.9,.09,.11,0x2b8ece)
   if(j%8===0){
    strip(j,7,30.1,.91,14,1.18,0x070c21)
    strip(j,7.5,29.48,.14,10,.1,0x976dff)
    strip(j,2.25,29.46,.15,2.2,.1,mint)
    strip(j,14,30.1,1.15,.12,1.4,0x958bff)
   }
  }
  for(let j=-22;j<=22;j+=2)strip(j,.03,23.4,.18,.03,.66,0x8583ff)
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#798cff';ctx.textAlign='center';ctx.font='bold 156px Arial'
  ctx.fillText('0'+(i+1),512,160)
  ctx.fillStyle='#6bcdff';ctx.font='bold 32px Arial';ctx.fillText('F R A M E   /   O V E R D R I V E',512,219)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const label=new T.Mesh(new T.PlaneGeometry(16,4),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  label.rotation.y=i*Math.PI/2;label.translateZ(-29);label.position.y=9;label.material.fog=false;scene.add(label)
 }
 for(let j=-24;j<=24;j+=8){
  panel(j,19,0,.1,.065,64,0x285aa7)
  panel(0,19,j,64,.065,.1,0x285aa7)
 }
 for(const [c,parts] of batches){
  scene.add(new T.Mesh(mergeGeometries(parts),metal(c)))
  for(const g of parts)g.dispose()
 }
 const pads=[[1.9,-8],[-5.6,-2],[9.6,-3],[-19,-15],[21,-12],[-16,13],[16,14],[0,21]]
 const aura=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;void main(){
   float d=length(p);
   float v=.47*exp(-4.5*abs(d-1.21))+.36*exp(-2.1*d);
   gl_FragColor=vec4(1.,.048,.24,v);
  }`
 })
 const halo=new T.PlaneGeometry(5,5)
 const targets=pads.map(([x,z],index)=>{
  const mesh=new T.Group(),face=new T.Group()
  face.add(new T.Mesh(halo,aura));scene.add(mesh);mesh.position.set(x,2.58,z);mesh.add(face)
  const accent=new T.MeshBasicMaterial({color:rose,fog:false})
  function ring(r,w,mat,start=0,sweep=Math.PI*2,parent=face){
   const node=new T.Mesh(new T.RingGeometry(r-w,r,64,1,start,sweep),mat)
   parent.add(node);return node
  }
  for(let i=0;i<4;i++)ring(1.38,.12,accent,i*Math.PI/2+.15,Math.PI/2-.30)
  ring(1.17,.039,accent);ring(.76,.057,accent);ring(.38,.092,accent)
  ring(.19,.19,metal(0xfff5df))
  const field=new T.Mesh(new T.CircleGeometry(1.16,64),new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:'varying vec2 xy;void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 xy;void main(){float r=length(xy);gl_FragColor=vec4(.98,.06,.25,.13+.12*step(.5,fract(xy.y*12.))+.4*pow(r/1.16,6.));}`
  }))
  field.position.z=-.025;mesh.add(field)
  const base=new T.Group();base.position.set(x,.012,z);scene.add(base);base.rotation.x=-Math.PI/2
  ring(1.39,.05,accent,0,Math.PI*2,base)
  ring(1.16,.13,metal(0x6b315d),0,Math.PI*2,base)
  const pillar=new T.Mesh(new T.CylinderGeometry(1.1,.72,2.4,24,1,true),new T.MeshBasicMaterial({color:rose,transparent:true,opacity:.085,depthWrite:false,side:T.DoubleSide}))
  pillar.position.set(x,1.21,z);scene.add(pillar)
  return {mesh,base,pillar,position:mesh.position,radius:1.32,flash:0,index,face,accent}
 })
 return {targets,showTargets(visible){for(const target of targets){target.mesh.visible=target.base.visible=target.pillar.visible=visible}},update(time,player,dt){
  for(const t of targets){
   t.position.y=2.58+.12*Math.sin(2.2*time+t.index)
   t.mesh.rotation.y=Math.atan2(player.x-t.position.x,player.z-t.position.z)
   t.face.rotation.z=time*.32+t.index
   t.flash=Math.max(0,t.flash-5*dt)
   t.accent.color.setHex(rose).lerp(new T.Color(0xfff5ce),t.flash)
   t.mesh.scale.setScalar(1-.092*t.flash)
  }
 }}
}
