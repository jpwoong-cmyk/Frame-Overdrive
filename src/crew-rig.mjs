// Build a lower-detail copy of the existing armour for the workshop crew.
// Preserve the same joints, surface IDs, optical outlines and hard edges.
import * as T from 'three'
import {names,rest,solve,modes} from './kinematics.mjs'
import {expression} from './optics.mjs'
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,one=new V(1,1,1)
const {sin,cos,PI}=Math
const {lerp,smoothstep}=T.MathUtils
const turn=(x,y=0,z=0)=>new Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const diff=(a,b)=>a.clone().sub(b)
export function crewGeometry(source){
 const a=source.attributes,n=a.position.count
 const cache=new Map(),index=new Uint32Array(n),pos=[],norm=[],finish=[],bone=[],centers=new Map()
 const xyz=new V(),normal=new V()
 for(let i=0;i<n;i++){
  const f=a.finish.getX(i),b=a.joint.getX(i)
  xyz.fromBufferAttribute(a.position,i)
  normal.fromBufferAttribute(a.normal,i)
  const grid=f===7||f===8?115:36
  const cell=[b,grid,Math.round(xyz.x*grid),Math.round(xyz.y*grid),Math.round(xyz.z*grid)].join('/')
  // Keep adjacent paint surfaces welded even where normals split.
  let center=centers.get(cell)
  if(!center){center={sum:new V(),count:0};centers.set(cell,center)}
  center.sum.add(xyz);center.count++
  const key=cell+'/'+f
  let k=cache.get(key)
  if(k===undefined){
   k=pos.length;cache.set(key,k);pos.push(center);norm.push(new V())
   finish.push(f);bone.push(b)
  }
  index[i]=k;norm[k].add(normal)
 }
 for(const c of centers.values())c.sum.multiplyScalar(1/c.count)
 const points=[],normals=[],faces=[]
 for(let i=0;i<pos.length;i++){
  points.push(...pos[i].sum.toArray())
  normals.push(...norm[i].normalize().toArray())
 }
 const src=source.index.array
 for(let i=0;i<src.length;i+=3){
  const x=index[src[i]],y=index[src[i+1]],z=index[src[i+2]]
  if(x!==y&&x!==z&&z!==y)faces.push(x,y,z)
 }
 const g=new T.BufferGeometry()
 for(const [key,arr,size] of [['position',points,3],['normal',normals,3],['finish',finish,1],['joint',bone,1]])
  g.setAttribute(key,new T.Float32BufferAttribute(arr,size))
 g.setIndex(faces)
 return g
}
const up=new V(0,1,0),forward=new V(0,0,1)
// The listener reacts a moment after the speaker. Keep hand props on both wrists.
export function routine(kind,t,id,seated=kind==='slack',chat=null){
 const rhythm=kind==='beat',time=chat?.time??0
 const reply=smoothstep(time,0,.84)*(1-smoothstep(time,3.45,5.25))
 const look=(chat?.side??0)*reply,nod=reply*sin(time*5.1)
 const tap=rhythm?sin(6*t):0
 const beat=t*(id===0?5.74:4.88),sw=sin(beat),pulse=cos(2*beat),breath=sin(t*2.17+id)
 const dance=kind==='dance',slack=kind==='slack',book=kind==='read',study=kind==='study',fix=kind==='repair'
 const aim=kind==='train',locked=kind==='fit'||fix
 const kick=aim&&t%2.6<1.28?Math.max(0,1-(t%.32)/.16):0
 const yaw=seated?.97*look+.065*sin(1.34*t):locked?0:aim?-.08+.056*sin(t*2.3):dance?.23*sw:slack?-.22:book?.12*sin(t*1.7):study?.18*sin(t*1.84):.17*sin(.9*t)
 const tilt=dance?.2*sw:slack?.18*(1-reply):rhythm?.1*tap:.018*breath
 const spine=turn(slack?-.23+.21*reply:book?.14:study?.11:rhythm?.04*tap:.03,yaw*(seated?.48:.55),tilt*.6)
 const hip=new V(dance?.145*sw:.015*breath,seated?.897:dance?1.235-.08*pulse:1.352+.013*breath,0)
 const q={},p={},matrices={}
 function put(k,v,r){
  p[k]=v;q[k]=r;matrices[k]=new M().compose(v,r,one).multiply(new M().makeTranslation(...rest[k].clone().negate().toArray()))
 }
 const link=(a,b)=>rest[b].clone().applyMatrix4(matrices[a])
 const align=(a,b,dir)=>new Q().setFromUnitVectors(diff(rest[b],rest[a]).normalize(),dir.clone().normalize())
 put('Hips',hip,turn(0,seated?0:-yaw*.42))
 put('Spine',link('Hips','Spine'),spine)
 const pitch=seated?lerp(slack?-.21+.12*breath:book?.49+.04*cos(t*2):study?.31+.08*breath:.08+.11*tap,.03,reply)+.14*nod:aim?-.02+.046*cos(2*t):slack?-.31+.064*breath:book?.48+.04*cos(t*2):study?.28+.09*sin(t*2.3):fix?.17:.045+.06*(dance?pulse:breath)
 put('Head',link('Spine','Head'),turn(pitch,yaw,tilt))
 for(const s of [-1,1]){
  const side=s>0?'.L':'.R',th='Thigh'+side,sh='Shin'+side,foot='Foot'+side
  const h=link('Hips',th)
  const lift=dance?.17*Math.max(0,s*sw)**2:0
  const ankle=seated?new V(s*.5,.307+(slack?.075:rhythm?.053*(1+s*tap):0),slack?.86+s*.045:.65+s*.04)
   :new V(s*(dance?.516:.432),.307+lift,s*.09+lift)
  const axis=diff(ankle,h),A=rest[th].distanceTo(rest[sh]),B=rest[sh].distanceTo(rest[foot])
  const d=axis.length();axis.normalize()
  const bend=new V(s*.22,.55,1);bend.addScaledVector(axis,-bend.dot(axis)).normalize()
  const along=(A*A-B*B+d*d)/(2*d)
  const knee=h.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,A*A-along*along)))
  put(th,h,align(th,sh,diff(knee,h)));put(sh,knee,align(sh,foot,diff(ankle,knee)))
  put(foot,ankle,turn(slack?-.38:0,s*.11))
  const arm='UpperArm'+side,fore='Forearm'+side,hand='Hand'+side
  const shoulder=link('Spine',arm)
  let a=new V(.32*s,-1,.05),b=new V(s*.18,-1,.39)
  if(aim){
   if(s<0){a.set(-.29,-.43,.93-kick*.31);b.set(.01,.065+kick*.16,1)}
   else{a.set(.35,-.91,.31);b.set(-.81,.05,.71)}
  }else if(dance){
   const pump=s*sw
   a.set(s*(.72+.18*pulse),-.26+.92*pump,.39)
   b.set(s*(.32+.65*cos(beat)*s),.58+.63*pump,.62)
  }else if(rhythm){
   const wave=chat?.side===s?reply:0
   a.set(s*(.37+.36*wave),-.94+.51*wave,.26)
   b.set(-s*.46+s*wave*.55,-.32+.24*tap*s+wave*(1.3+.22*sin(time*9)),.85-.55*wave)
  }else if(book){
   a.set(.31*s,-.74,.62);b.set(-s*.78,.36+.065*breath-.27*reply,.89)
  }else if(study){
   const tap=.5+.5*sin(t*4.1)
   if(s>0){a.set(.19,-.65,.64);b.set(-.86,.21+.28*tap,.98)}
   else{a.set(-.34,-.79,.54);b.set(.86,.1,.93)}
  }else if(slack){
   a.set(.48*s,-.81,.19);b.set(-.25*s,-.47+.22*nod,.85)
  }else if(fix){a.set(.21*s,-.99,.08);b.set(.05*s,-.97,.2)}
  a.normalize().applyQuaternion(spine);b.normalize().applyQuaternion(spine)
  const elbow=shoulder.clone().addScaledVector(a,rest[arm].distanceTo(rest[fore]))
  const wrist=elbow.clone().addScaledVector(b,rest[hand].distanceTo(rest[fore]))
  put(arm,shoulder,align(arm,fore,a));put(fore,elbow,align(fore,hand,b))
  put(hand,wrist,align(fore,hand,b))
  put('Guard'+side,shoulder,spine.clone().multiply(turn(-.08,0,dance?s*(.35+.35*sw*s):0)))
 }
 return {matrices,p,reply,look}
}
export function animateCrew(actor,clock){
 const {kind,id,activity,cycle,walkWeight,bones,eyes,hold}=actor
 const base=routine(kind,clock,actor.role??id,actor.spot?.seat,actor.chat)
 const gait=walkWeight>0?solve('walk',cycle,{}, {sprintBlend:0,runWeight:1,time:clock}):null
 const stand=activity<1?solve('idle',clock*.4):null
 const a=new Q(),b=new Q(),v=new V(),src=new V()
 for(const [i,key] of names.entries()){
  const m=base.matrices[key]
  if(activity>=1&&!gait){bones[i].copy(m);continue}
  a.setFromRotationMatrix(m);v.copy(base.p[key])
  if(stand){a.slerp(b.setFromRotationMatrix(stand.matrices[key]),1-activity);v.lerp(stand.p[key],1-activity)}
  if(gait){a.slerp(b.setFromRotationMatrix(gait.matrices[key]),walkWeight);v.lerp(gait.p[key],walkWeight)}
  v.sub(src.copy(rest[key]).applyQuaternion(a))
  bones[i].compose(v,a,one)
 }
 const age=(clock+(actor.role??id)*1.13)%(3.1+.39*(actor.role??id))
 expression(eyes,.13*sin(clock*1.92)+.3*base.look,kind==='read'||kind==='study'?-.22*(1-base.reply):0,kind==='study'?.64:.04,age)
 if(kind==='slack')eyes.w=lerp(eyes.w,.93,activity*(1-base.reply))
 const left=rest['Hand.L'].clone().applyMatrix4(bones[names.indexOf('Hand.L')])
 const right=rest['Hand.R'].clone().applyMatrix4(bones[names.indexOf('Hand.R')])
 hold.position.copy(left).lerp(right,.5);hold.position.y+=.143;hold.position.z+=.11
 hold.rotation.set(-.76,.09*sin(clock*1.53)+.53*base.look,.018*cos(clock),'YXZ')
 hold.scale.setScalar(smoothstep(activity,.36,.93))
}
