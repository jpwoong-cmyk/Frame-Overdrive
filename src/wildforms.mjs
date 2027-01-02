import {restorePart} from './integrity.mjs'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {routes} from './world.mjs'
import {ground,bank,sites,obstructed,safe} from './region.mjs'
const V=T.Vector3
// Species, converted module, shell colour, attack interval, effective range.
export const forms=[
 ['Squirrel','Scatter',0xe28b48,.56,24],['Sparrow','Needle',0x7ad9fa,1.5,45],
 ['Rabbit','Ricochet',0xe3edf1,1.2,30],['Crow','Shadow',0x9876db,1.35,37],
 ['Hedgehog','Quill',0xd9a04c,2,15],['Firefly','Glimmer',0xb4fc76,3,0],
 ['Spider','Weaver',0x68c0ce,2,24],['Beetle','Bulwark',0x659de3,3,0],
 ['Hawk','Talon',0xe95f45,1.8,44],['Wolf','Fang',0x9fb1bc,.72,18],
 ['Scorpion','Sting',0xf1a46a,1.6,31],['Tortoise','Aegis',0x6bceac,4,0]
]
const meshes=new Map(),metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.42,flatShading:true})
const lamp=new T.MeshBasicMaterial({color:0x85fff3}),lens=new T.SphereGeometry(.074,8,6)
const aerial=i=>[1,3,5,8].includes(i)
function shell(i,drone){
 const key=i+':'+drone
 if(meshes.has(key))return meshes.get(key)
 const bits=[],accent=forms[i][2],steel=0xb6c7d1,dark=0x263641
 function plate(c,x,y,z,w,h,d,pitch=0,roll=0){
  const g=new T.IcosahedronGeometry(1,1)
  g.scale(w,h,d);g.rotateX(pitch);g.rotateZ(roll);g.translate(x,y,z)
  const color=new T.Color(c),a=new Float32Array(g.attributes.position.count*3)
  for(let j=0;j<a.length;j+=3)color.toArray(a,j)
  g.setAttribute('color',new T.BufferAttribute(a,3));bits.push(g)
 }
 const fly=aerial(i),bug=[5,6,7,10].includes(i)
 plate(dark,0,0,0,.32,.29,.52)
 plate(accent,0,.12,-.09,.36,i===11?.36:.23,.47)
 plate(steel,0,.16,.37,.27,.25,.26)
 plate(dark,0,.17,.52,.25,.145,.15)
 for(const s of [-1,1]){
  plate(dark,s*.29,.05,0,.085,.18,.19)
  if(drone){
   plate(steel,s*.32,-.02,.24,.095,.095,.55)
   plate(accent,s*.43,.08,-.09,.12,.17,.33,0,s*.48)
  }else if(!fly){
   const legs=bug?4:2
   for(let j=0;j<legs;j++){
    const z=.25-j*.5/(legs-1),x=s*(bug?.46:.23)
    plate(steel,x,-.1,z,bug?.052:.118,.24,.12,0,s*(bug?1.07:.38))
    plate(dark,x*(bug?1.4:1.16),-.3,z+.02,.08,.16,.145,.32)
   }
  }
  if([0,2,9].includes(i))plate(accent,s*.14,i===2?.62:.4,.31,.091,i===2?.39:.17,.09,-.2,-s*.24)
  if(fly)for(let j=0;j<3;j++)plate(j===0?accent:steel,s*(i===8?.67:.5),.12-j*.035,-.14*j,i===8?.59:.36,.045,.14,0,s*.38)
  if(i===4)for(let j=0;j<5;j++)plate(steel,s*.17,.34,.15-j*.13,.063,.24,.06,-.65,-s*.38)
  if(i===10)plate(accent,s*.41,.05,.49,.14,.1,.25)
 }
 if(fly)plate(i===5?accent:dark,0,.1,.69,.094,.08,.2)
 if(i===0||i===10||i===9){
  plate(dark,0,.14,-.59,.13,.18,.36,.66)
  plate(accent,0,.46,-.77,i===0?.21:.105,.42,.16,-.22)
  if(i!==9)plate(steel,0,.84,-.62,.115,.13,.24,-.52)
 }
 if(i===7)plate(steel,0,.41,.5,.07,.25,.07,.55)
 const geo=mergeGeometries(bits);meshes.set(key,geo);return geo
}
function model(i,drone=false){
 const o=new T.Group();o.add(new T.Mesh(shell(i,drone),metal))
 for(const s of [-1,1]){
  const eye=new T.Mesh(lens,lamp);eye.position.set(s*.112,.18,.642);eye.scale.set(1,.6,.6);o.add(eye)
 }
 return o
}
// Index route arc lengths once. Only nearby sites get a scene object.
let grid
const cell=(x,z)=>Math.floor(x/120)+2048*Math.floor(z/120)
function indexRoads(){
 grid=new Map()
 for(const line of routes){
  let next=76
  for(let j=1;j<line.length;j++){
   const [x,z]=line[j-1],dx=line[j][0]-x,dz=line[j][1]-z,len=Math.hypot(dx,dz)
   if(!len)continue
   for(;next<len;next+=127){
    const a=x+dx*next/len,b=z+dz*next/len
    if(bank(a,b)<27||safe(a,b)||sites.some(s=>Math.hypot(s.x-a,s.z-b)<68))continue
    const k=cell(a,b)
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push({x:a,z:b,yaw:Math.atan2(dx,dz)})
   }
   next-=len
  }
 }
}
export function wildforms(scene,seed,notify){
 if(!grid)indexRoads()
 const active=[],drones=[],taken=new Set()
 let last=null,shield=0
 function remove(a){scene.remove(a.root);active.splice(active.indexOf(a),1)}
 function update(p,time){
  const k=cell(p.x,p.z)
  if(last!==k){
   last=k
   for(const a of [...active])if(Math.abs(a.home.x-p.x)>240||Math.abs(a.home.z-p.z)>240)remove(a)
   for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)for(const home of grid.get(k+x+z*2048)||[]){
    if(taken.has(home)||active.some(a=>a.home===home))continue
    const i=Math.abs(Math.floor(home.x*31+home.z*17+seed))%forms.length
    const root=model(i),position=root.position,zone={position,radius:.62}
    const a={home,i,position,root,hp:39,max:39,wild:true,boxes:[zone,zone],name:forms[i][0]}
    zone.bot=a;active.push(a);scene.add(root)
   }
  }
  for(const a of active){
   const {home:h,i,position:q,root}=a
   root.visible=Math.hypot(h.x-p.x,h.z-p.z)<105
   const t=time+i,u=Math.sin(t*.7)*4,v=Math.sin(t*.43)*2.7
   q.set(h.x+Math.sin(h.yaw)*u+Math.cos(h.yaw)*v,0,h.z+Math.cos(h.yaw)*u-Math.sin(h.yaw)*v)
   q.y=ground(q.x,q.z)+(aerial(i)?2.1+.35*Math.sin(t*2):.47+.08*Math.abs(Math.sin(t*5)))
   root.rotation.set(.07*Math.sin(t*5),h.yaw+Math.atan2(1.16*Math.cos(t*.43),2.8*Math.cos(t*.7)),aerial(i)?.25*Math.sin(t*2):0)
  }
 }
 function hit(a,damage,time){
  if(!a.hp)return
  a.hp=Math.max(0,a.hp-damage)
  if(a.hp)return
  taken.add(a.home);remove(a)
  if(drones.length===3){notify('Wildform slots full · 3/3');return}
  const root=model(a.i,true);root.position.copy(a.position);scene.add(root)
  drones.push({root,i:a.i,next:time+.65,since:time,origin:a.position.clone()})
  notify(a.name+' → '+forms[a.i][1]+'  ·  '+drones.length+'/3 this mission')
 }
 function act(me,foes,time,near,shoot,rounds){
  const p=me.position
  drones.forEach((d,j)=>{
   const {root,i}=d,[,name,,cool,reach]=forms[i],t=time-d.since,f=Math.min(1,t/.65)
   const offset=new V([1.48,-1.48,0][j],(j===2?4:3.13)+.13*Math.sin(time*3+j),-.84).applyAxisAngle(new V(0,1,0),me.heading)
   root.position.lerpVectors(d.origin,offset.add(p),f);root.scale.setScalar(.66*f);root.rotation.y=me.heading+(1-f)*6.28
   if(time<d.next||!me.hp)return
   if(i===5){if(me.parts)restorePart(me,12);else me.hp=Math.min(me.max,me.hp+12);d.next=time+cool;return}
   if(i===11){shield=Math.max(shield,time)+1.4;d.next=time+cool;return}
   if(i===7){
    const incoming=rounds.find(s=>!s.ended&&!s.intercepted&&s.shooter.side!==me.side&&s.shooter!==me&&s.point.distanceTo(p)<6)
    if(incoming){incoming.intercepted=true;d.next=time+cool}
    return
   }
   const targets=foes.filter(b=>b.hp&&b.boxes[1]&&b.position.distanceTo(p)<reach&&obstructed(root.position,b.boxes[1].position,near)>.99)
   targets.sort((a,b)=>i===3?a.hp-b.hp:a.position.distanceTo(p)-b.position.distanceTo(p))
   if(!targets.length)return
   root.lookAt(targets[0].boxes[1].position)
   d.next=time+cool
   if(i===6)targets[0].slowUntil=time+1.8
   for(const b of targets.slice(0,i===4?5:i===2?2:1))shoot(root.position,b.boxes[1].position,[0,9].includes(i)?'striker01':[1,3,6].includes(i)?'prism01':'nova01',name+j)
  })
 }
 return {active,drones,update,hit,act,protectedAt:time=>time<shield}
}
