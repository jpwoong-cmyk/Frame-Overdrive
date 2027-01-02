import {eyeAura} from './eye-aura.mjs'
import {contacts} from './contacts.mjs'
import * as T from 'three'
import {solve,names} from './kinematics.mjs'
import {modelIndex} from './roster.mjs'

const owners=new Map()
// Render only the opposite end of the link, using HQ's WebGL context and shared meshes.
export async function workshop({renderer,ensureSet,geometryAt,parts,grain,tex,release},vendor,signal){
 const profile=contacts[vendor.name]
 const token={}
 owners.set(vendor.set,token)
 // A rapid switch may reopen the same channel while its pack is still loading.
 function free(){
  if(owners.get(vendor.set)!==token)return
  owners.delete(vendor.set);release(vendor.set)
 }
 try{await ensureSet(vendor.set)}catch(error){free();throw error}
 if(signal.aborted){free();return}
 signal.addEventListener('abort',free,{once:true})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1,.1,18),frame=new T.Group()
 scene.background=new T.Color(0x111a20)
 scene.add(frame)
 const bones=names.map(()=>new T.Matrix4()),eyes=new T.Vector4(),materials=[]
 let highest=0,aura
 for(let i=0;i<=13;i++){
  const mat=parts[i].material.clone(),u=mat.uniforms
  u.bones.value=bones;u.optics.value=eyes;u.power.value=1;u.visibility.value=1
  u.ghost.value=u.accent.value=0;u.coat.value.setScalar(0)
  mat.transparent=false;mat.depthWrite=true
  const mesh=new T.Mesh(geometryAt(modelIndex(vendor,i)),mat)
  if(!i)aura=eyeAura(mesh,vendor)
  if(i)highest=Math.max(highest,mesh.geometry.boundingBox.max.y)
  mesh.frustumCulled=false;frame.add(mesh);materials.push(mat)
 }
 const steel=new T.MeshStandardMaterial({map:grain,color:0x424e54,roughness:.68})
 const dark=new T.MeshStandardMaterial({color:0x161d23})
 const rust=new T.MeshStandardMaterial({color:0xcf5625})
 const glow=new T.MeshBasicMaterial({color:0xffebbb})
 const cube=new T.BoxGeometry()
 function rail(x,y,z,w,h,d,mat){
  const o=new T.Mesh(cube,mat);o.position.set(x,y,z);o.scale.set(w,h,d);scene.add(o)
 }
 rail(0,2,-2.3,19,8,.2,dark)
 for(let i=-5;i<=5;i++)rail(i*1.38,2,-2.17,1.36,6,.13,steel)
 for(const y of [1.32,3.98]){
  rail(0,y,-2,16,.22,.15,dark)
  rail(0,y,-1.91,16,.055,.03,rust)
 }
 for(const side of [-1,1]){
  rail(side*2.62,2.5,-1.82,.33,6,.26,dark)
  rail(side*2.62,2.5,-1.64,.15,6,.1,steel)
  rail(side*2.44,2.48,-1.68,.039,1.54,.04,glow)
  rail(side*1.53,3.66,-1.96,1.53,.17,.24,dark)
  rail(side*1.53,3.59,-1.82,1.38,.054,.03,glow)
  for(let i=0;i<9;i++)rail(side*2.62,.47+i*.51,-1.54,.23,.045,.06,dark)
  for(let i=0;i<6;i++)rail(side*1.82,1.56+i*.079,-2.02,.84,.043,.06,dark)
 }
 const lettering=tex(512,256,c=>{
  c.fillStyle='#b1bab6';c.textAlign='center';c.font='900 197px Arial';c.fillText('FX',256,174)
  c.font='bold 31px monospace';c.fillText(profile.division,256,226,480)
 })
 const plaque=new T.MeshBasicMaterial({map:lettering,transparent:true,opacity:.52})
 rail(-1.82,2.82,-2.04,1.25,.625,.01,plaque)
 for(let i=0;i<4;i++)rail(1.68+i*.118,2.8,-2,.065,1.18,.12,dark)
 scene.add(new T.HemisphereLight(0xc6d5df,0x57697a,1.42))
 for(const side of [-1,1]){
  const light=new T.PointLight(side<0?profile.light:0xb1dbff,3.5,4)
  light.position.set(side*1.8,3.48,-1.43);scene.add(light)
 }
 signal.addEventListener('abort',()=>{
  aura?.geometry.dispose();aura?.material.dispose()
  for(const m of [...materials,cube,steel,rust,dark,glow,plaque,lettering])m.dispose()
 },{once:true})
 // Leave room above crests and horns, including under the call controls.
 const lift=vendor.i===0?0:Math.max(.07,highest-3.45)
 let lastRect
 return (rect,t,talking,still)=>{
  const {left,bottom,width,height}=rect
  if(width<1||height<1){lastRect=null;return}
  if(still&&lastRect===rect)return
  lastRect=still?rect:null
  const aspect=width/height
  cam.aspect=aspect;cam.updateProjectionMatrix()
  t*=profile.tempo
  const opening=still?0:1-T.MathUtils.smoothstep(t,.16,1.48)
  const d=(vendor.i===0?Math.max(4.7,4.25/aspect):Math.max(5.35,5.25/aspect))+opening*.52
  cam.position.set(0,2.69+lift,d);cam.lookAt(0,2.51+lift,0)
  const slow=still?0:Math.sin(t*.89),nod=still?0:talking*.049*Math.sin(t*6)
  const look=-opening*.85+.036*slow
  const {matrices}=solve('idle',still?0:t/3,{},{
   look,elevation:.055+nod-.12*opening,swivel:-.09+.021*slow,brace:0
  })
  frame.rotation.y=.09
  names.forEach((n,i)=>bones[i].copy(matrices[n]))
  const blink=still?0:Math.max(0,1-Math.abs(t%5.3-3.2)*10)
  eyes.set(look*.057,-opening*.02,.27+talking*.12,blink)
  materials[0].uniforms.accent.value=talking*.12
  renderer.setViewport(left,innerHeight-bottom,width,height)
  try{renderer.render(scene,cam)}
  finally{renderer.setViewport(0,0,innerWidth,innerHeight)}
 }
}
