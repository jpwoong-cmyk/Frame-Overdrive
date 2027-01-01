// Seconds from the first spark. All transforms are rigid changes from the Steel rest pose.
import {Vector3 as V,Quaternion as Q,Matrix4 as M,Euler,MathUtils} from 'three'
import skeleton from './skeleton.json' with {type:'json'}
import {expression} from './optics.mjs'
const rest=Object.fromEntries(Object.entries(skeleton.p).map(([k,v])=>[k,new V(...v)]))
const step=MathUtils.smoothstep,mix=MathUtils.lerp,{sin,cos,sqrt,max,min,PI}=Math
const rot=(x=0,y=0,z=0)=>new Q().setFromEuler(new Euler(x,y,z,'YXZ'))
const diff=(a,b)=>a.clone().sub(b)
const up=new V(0,1,0),one=new V(1,1,1)
const wave=(t,a,b,c,d)=>step(t,a,b)*(1-step(t,c,d))
const mounts=[0,4.51,4.34,4.39,4.18,2.97,3.28,3.36,4.04,3.61,2.64,2.53,2.35,2.24]
export const onlineAt=5.05
export function platePhase(i,t){return step(t,mounts[i],mounts[i]+.43)}
export function rigMotion(bones,eyes){
 const matrix=Object.fromEntries(Object.keys(rest).map((k,i)=>[k,bones[i]]))
 const offset=Object.fromEntries(Object.entries(rest).map(([k,p])=>[k,new M().makeTranslation(-p.x,-p.y,-p.z)]))
 const at=(base,k)=>rest[k].clone().applyMatrix4(matrix[base])
 const put=(k,p,q)=>matrix[k].compose(p,q,one).multiply(offset[k])
 const align=(a,b,target)=>new Q().setFromUnitVectors(diff(rest[b],rest[a]).normalize(),target.clone().normalize())
 // Aim the knee along the forward bend plane while preserving both link lengths.
 function leg(s,suffix,ankle,pitch){
  const a='Thigh'+suffix,b='Shin'+suffix,c='Foot'+suffix
  const hip=at('Hips',a),axis=diff(ankle,hip),d=axis.length()
  const A=rest[b].distanceTo(rest[a]),B=rest[c].distanceTo(rest[b])
  axis.normalize()
  const bend=new V(s*.205,.46,1)
  bend.addScaledVector(axis,-axis.dot(bend)).normalize()
  const x=(A*A-B*B+d*d)/(2*d)
  const knee=hip.clone().addScaledVector(axis,x).addScaledVector(bend,sqrt(max(0,A*A-x*x)))
  put(a,hip,align(a,b,diff(knee,hip)));put(b,knee,align(b,c,diff(ankle,knee)))
  put(c,ankle,rot(pitch,s*.07))
 }
 return function pose(t,kit,shutdownFrom=null){
  // Keep the current gesture when shutting down and lower the arms before sitting.
  const shutting=shutdownFrom!==null
  const attention=shutting?step(t,2.65,onlineAt):1
  const clock=shutdownFrom??t
  const rise=step(t,1.1,2.19),plant=step(t,.52,1.28)
  const settling=wave(t,2.03,2.24,2.27,2.65)
  const ready=step(t,2.15,2.7)*attention
  const breath=ready*(.73*sin(clock*2.28)+.27*sin(clock*3.13+.7))
  const check=shutting?0:wave(t,2.05,2.52,2.92,3.5)
  const upper=shutting?0:wave(t,3,3.29,3.4,3.78)
  const time=max(0,clock-onlineAt),idle=step(time,0,1.1)*attention
  // Lead with the eyes. Offset the looks from the elbow lifts and wrist turns.
  const first=kit[8]||!kit[7]?-1:1
  const next=-first
  const scan=(t,side)=>{
   const a=side===first
   return a?wave(t,3.42,3.94,4.47,5.08):wave(t,4.32,5.04,5.83,6.56)
  }
  const inspection=(t,side)=>{
   const a=side===first
   return a?wave(t,3.14,3.62,4.23,4.85):wave(t,4.37,4.89,5.61,6.32)
  }
  const cycle=time%20.7
  const revisit=wave(cycle,13.65,14.38,15.42,16.21)
  const side=Math.floor(time/20.7)%2?first:next
  const glance=u=>attention*(wave(u,3.2,3.91,4.81,5.54)-.72*wave(u,7.97,8.51,9.28,10.32)+.48*wave(u,17.61,18.24,18.8,19.24))
  const look=delay=>attention*(first*inspection(clock+delay,first)+next*inspection(clock+delay,next)+side*wave(cycle+delay,13.51,14.21,15.26,16.01))
  const eyeLead=look(.13),eyeSide=glance(cycle+.16)
  const tilt=look(0),active=Math.abs(tilt)
  const nod=attention*wave(clock,6.38,6.61,6.64,6.98)
  const lift=step(t,.22,.8)
  const launch=wave(t,.48,1.17,1.22,2.11)
  const shift=ready*(.047*sin(1.11*clock)+.017*sin(.52*clock))-.055*tilt
  const hip=new V(shift,.319+.27*plant+.752*rise+.021*settling+.017*breath,.55*step(t,.73,1.94)+.038*launch)
  put('Hips',hip,rot(0,.017*breath,-shift*.087))
  const twist=.158*look(-.13)+.086*glance(cycle-.21)+.025*breath
  const lean=-.105*(1-lift)+.45*launch+.045*rise+.094*check+.029*active+.021*breath
  const spine=rot(lean,twist,-.31*shift+.012*sin(clock*1.7)*ready)
  put('Spine',at('Hips','Spine'),spine)
  const yaw=.6*tilt+.42*glance(cycle)+.08*sin(1.47*clock)*idle-.11*check
  const pitch=.38*(1-lift)+.29*launch+.56*check+.44*active+.16*upper+.15*nod+.035*breath+.018*cos(2.8*clock)*idle
  put('Head',at('Spine','Head'),rot(pitch,yaw,-.116*tilt+.047*glance(cycle)+.016*breath))
  const blink=min(...[.84,3.11,4.42,6.39,9.25,9.58,13.1,17.82,21.3,24.7].map(a=>clock<a?1:clock-a))
  const flick=min(...[2.9,7.94,11.86,15.85,18.95].map(a=>cycle<a?1:cycle-a))
  expression(eyes,.31*eyeLead+.32*eyeSide,-.31*check-.21*active-.07*nod,.55*active+.29*check,min(blink,flick))
  if(shutting)eyes.multiplyScalar(attention)
  if(t<.45)eyes.w=1-step(t,.07,.41)
  for(const s of [-1,1]){
   const k=s===1?'.L':'.R'
   const tuck=step(t,.47+(s+1)*.089,1.16+(s+1)*.089)
   const heel=-.77*(1-tuck)
   const ankle=new V(s*mix(.61,.51,tuck),.307*cos(heel)-.31*sin(heel)+.056*sin(PI*tuck),mix(1.02,.55+s*.06,tuck))
   leg(s,k,ankle,heel)
   const arm='UpperArm'+k,fore='Forearm'+k,hand='Hand'+k,guard='Guard'+k
   const raise=attention*(scan(clock,s)+(side===s?revisit:0))
   const roll=attention*((s===first?wave(clock,3.91,4.16,4.34,4.74):wave(clock,4.99,5.35,5.58,6.04))+(s===side?wave(cycle,14.34,14.73,15.1,15.74):0))
   const shrug=shutting?0:wave(t,3.18+(s+1)*.063,3.39+(s+1)*.063,3.42+(s+1)*.063,3.81+(s+1)*.063)
   const shoulder=at('Spine',arm)
   shoulder.y+=.044*shrug+.012*breath+.027*raise
   const loose=.045*ready*sin(clock*1.81+s*.66)
   const brace=wave(t,.52,1.03,1.12,1.82)
   const upperDir=new V(s*(.33+.12*shrug+.15*brace+loose),-.98,.17*(1-rise)-.2*brace+loose)
   const foreDir=new V(s*(.13+.09*shrug),-.94,.36+.32*(1-rise)-.58*brace-.052*breath)
   upperDir.lerp(new V(.42*s,-.69,.7),raise).normalize().applyQuaternion(spine)
   foreDir.lerp(new V(-s*(.65+.13*roll),.48+.27*roll,.74-.16*roll),raise).normalize().applyQuaternion(spine)
   const elbow=shoulder.clone().addScaledVector(upperDir,rest[arm].distanceTo(rest[fore]))
   const wrist=elbow.clone().addScaledVector(foreDir,rest[fore].distanceTo(rest[hand]))
   put(arm,shoulder,align(arm,fore,upperDir))
   const q=align(fore,hand,foreDir)
   const turn=angle=>new Q().setFromAxisAngle(foreDir,s*angle).multiply(q)
   put(fore,elbow,turn(.2*raise+.43*roll))
   put(hand,wrist,turn(.34*raise+1.07*roll+.06*breath).multiply(rot(-.17*roll)))
   put(guard,shoulder,spine.clone().multiply(rot(-.18*raise,0,s*(.12*raise+.16*shrug))))
  }
  return rise
 }
}
