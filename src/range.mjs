import {level} from './upgrades.mjs'
import {calibrated} from './rolls.mjs'
import {dashing,advanceDash} from './dash.mjs'
import {MathUtils} from 'three'
import {syncUtilities,poseUtilities} from './utility.mjs'
import {animateEyes} from './optics.mjs'
// Timing in seconds and distances in game units. Each physical mount has its own timer.
import {headGrade01} from './head-arsenal.mjs'
import {sideGrade01,sideMuzzle} from './side-arsenal.mjs'
import {armGrade01,armMuzzle,heavySpeed,isUtility} from './arm-arsenal.mjs'
import {shoulderGrade01,shoulderMuzzle} from './shoulder-arsenal.mjs'
const grade01={...headGrade01,...sideGrade01,...armGrade01,...shoulderGrade01}
export const profiles={
 ...grade01,
 rockets:{name:'Mini rocket',period:.94,speed:22,kick:.48,kind:'rocket',count:2,arc:1.55},
 rotary:{name:'Mini guns',period:.075,speed:83,kick:.12,kind:'tracer'},
 laser:{name:'Laser',period:.09,kick:.05,kind:'beam'},
 scatter:{name:'Shotgun',period:.73,speed:60,kick:.52,kind:'spread',count:8,spread:.115},
 ion:{name:'Plasma gun',period:.36,speed:32,kick:.26,kind:'orb',size:.16},
 auto:{name:'Machine gun',period:.125,speed:70,kick:.19,kind:'tracer'},
 salvo:{name:'Rocket launcher',period:1.65,speed:21,kick:.32,kind:'rocket',count:6,arc:2.55},
 tube:{name:'Bazooka',period:1.48,speed:30,kick:1,kind:'shell'},
 rattle:{name:'Machine gun',period:.085,speed:78,kick:.16,kind:'tracer'},
 pulse:{name:'Plasma',period:.49,speed:27,kick:.4,kind:'orb',size:.24},
 twin:{name:'Shotgun',period:.94,speed:56,kick:.74,kind:'spread',count:12,spread:.165},
 reactor:{name:'Plasma',period:1.16,speed:20,kick:.73,kind:'orb',size:.46},
 impact:{name:'Burst impact',period:1.28,speed:34,kick:.86,kind:'wave'}
}
export const muzzle=(id,i=0)=>{
 if(shoulderGrade01[id])return shoulderMuzzle(id,i)
 if(armGrade01[id])return armMuzzle(id,i)
 if(sideGrade01[id])return sideMuzzle(id,i)
 switch(id){
  case 'rattler01':case 'ironfang01':{const n=id==='rattler01'?6:4,a=i*Math.PI*2/n,r=id==='rattler01'?.069:.081;return [r*Math.cos(a),r*Math.sin(a),id==='rattler01'?.505:.575]}
  case 'spark01':return [0,0,.405]
  case 'ember01':return [0,0,.465]
  case 'pulse01':return [0,0,.611]
  case 'rockets':case 'rotary':return [i%2?.366:-.366,0,id==='rotary'?.496:.37]
  case 'salvo':return [((i%3)-1)*.123,i%2?.06:-.06,.43]
  case 'tube':return [0,0,.53]
  case 'laser':return [0,0,.417]
  case 'scatter':case 'twin':return [0,(i%2?.064:-.064)+(id==='twin'?.018:0),.35]
  case 'auto':return [0,0,.37]
  case 'rattle':return [0,.018,.51]
  case 'ion':case 'pulse':return [0,id==='pulse'?.018:0,.37]
  case 'reactor':case 'impact':return [0,0,.24]
  default:throw Error('Unknown mount '+id)
 }
}
export function magazines(mounts){
 return mounts.filter(m=>profiles[m.id]).map(m=>({...m,spec:calibrated(profiles[m.id],m.copy),ready:0,sequence:0,queued:0,heat:0,thermalTime:0,locked:false,chargeUntil:0,charging:false,spunUp:false}))
}
export const isSelected=(key,selected)=>!selected||selected===key||(selected==="capPair"&&(key==="capL"||key==="capR"))||(selected==="templePair"&&(key==="templeL"||key==="templeR"))
export function trigger(mounts,time,pressed,selected,emit){
 for(const m of mounts){
  if(isUtility(m.spec))continue
  if(grade01[m.id]){
 let dt=Math.max(0,time-m.thermalTime);m.thermalTime=time;
 let active=isSelected(m.key,selected)&&pressed;
 // Cooling during pause or shutdown. Each physical emitter manages its own heat.
 m.heat=Math.max(0,m.heat-(m.locked||!active?m.spec.cooling:m.spec.cooling*(m.spec.kind==="tracer"?.18:.30))*dt);
 if(m.locked&&m.heat<40)m.locked=false;
 if(!active||m.locked){m.charging=false;m.spunUp=false;m.chargeUntil=0;continue}
 if(time<m.ready)continue;
 if(!m.spunUp||!(m.spec.barrels||m.spec.sustain)){
  if(!m.charging){m.charging=true;m.chargeUntil=time+m.spec.charge;continue}
  if(time<m.chargeUntil)continue;
  m.spunUp=!!(m.spec.barrels||m.spec.sustain);
 }
 m.charging=false;m.ready=time+m.spec.period;
 m.heat=Math.min(100,m.heat+m.spec.heat);
 if(m.heat>=100)m.locked=true;
 emit(m,m.sequence++);continue
 }
  if(selected&&selected!==m.key){m.queued=0;continue}
  if(!m.queued&&(!pressed||time<m.ready))continue
  if(!m.queued){
   m.ready=time+m.spec.period
   m.queued=m.id==='salvo'?6:1
   m.next=time
  }
  if(time<m.next)continue
  m.next=time+.085
  m.queued--
  emit(m,m.sequence++)
 }
}

// Sweep between successive positions so a fast shot cannot skip a target at low frame rates.
export function firstHit(from,to,targets,padding=0){
 const step=to.clone().sub(from),length=step.length()
 if(!length)return null
 step.divideScalar(length)
 let nearest=null
 for(const target of targets){
  const offset=target.position.clone().sub(from),along=offset.dot(step)
  const radius=target.radius+padding
  const chord=radius*radius-offset.lengthSq()+along*along
  if(chord<0||along+Math.sqrt(chord)<0)continue
  const distance=Math.max(0,along-Math.sqrt(chord))
  if(distance<=length&&(!nearest||distance<nearest.distance)){
   nearest={distance,target,point:from.clone().addScaledVector(step,distance)}
  }
 }
 return nearest
}
export function pathPoint(shot,t){
 const pos=shot.from.clone().lerp(shot.to,t)
 const bend=4*t*(1-t)
 pos.y+=shot.arc*bend
 pos.addScaledVector(shot.side,bend*shot.curve)
 return pos
}

// Mouse yaw is the sight line. The legs steer into actual travel, even when
// firing. Brake into a pivot on a reversal instead of sliding across the floor.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const {clamp,lerp,smoothstep}=MathUtils
export function drive(state,delta,wish,sprint,jump,boost,limit,aim=0,firing=false){
 if(jump&&state.jump===null&&!dashing(state))state.jump=0
 if(state.jump!==null){
  state.jump+=delta/1.08
  if(state.jump>=1)state.jump=null
 }
 const {velocity,position}=state
 const mobility=state.mobility||1
 const pace=(sprint?7.25*(1+.12*boost):3.3)*mobility
 const goal=wish.clone().clampLength(0,1).multiplyScalar(pace)
 const steps=Math.max(1,Math.ceil(delta*90)),dt=Math.max(delta,1e-6)/steps
 state.heading??=aim
 const airborne=state.jump!==null
 let travel=0
 for(let i=0;i<steps;i++){
  const boostStep=dashing(state)
  if(!boostStep)velocity.lerp(goal,1-Math.exp(-dt*(airborne?7:16)))
  for(const axis of ['x','z']){
   if(Math.abs(position[axis])>=limit&&position[axis]*velocity[axis]>0)velocity[axis]=0
  }
  if(velocity.lengthSq()<.0004)velocity.setScalar(0)
  const speed=velocity.length()
  const direction=boostStep?state.dash.dir:velocity
  const heading=boostStep||speed>.18?Math.atan2(direction.x,direction.z):aim
  const error=wrap(heading-state.heading)
  const maxTurn=(boostStep?34:18)*dt
  const rotation=clamp(error*(1-Math.exp(-dt*(boostStep?44:28))),-maxTurn,maxTurn)
  state.heading=wrap(state.heading+rotation)
  state.turn=lerp(state.turn||0,clamp(rotation/dt/9,-1,1),1-Math.exp(-dt*16))
  const aligned=Math.cos(error-rotation)
  const push=airborne?1:smoothstep(aligned,0,.96)
  const x=position.x,z=position.z
  if(boostStep)advanceDash(state,dt,limit)
  else position.addScaledVector(velocity,dt*push).clampScalar(-limit,limit)
  const distance=Math.hypot(position.x-x,position.z-z)
  travel+=distance
  const rate=(boostStep?Math.min(distance/dt,7.25):distance/dt)/mobility
  state.runWeight=smoothstep(rate,0,1.9)
  state.sprintBlend=smoothstep(rate,3.3,6.55)
  const stride=lerp(1.46,3.04,state.sprintBlend)
  const pivot=(1-state.runWeight)*Math.abs(rotation)/Math.PI
  if(!airborne)state.gait=(state.gait+(boostStep?distance/11:distance/stride)+pivot)%1
  // Swivel the upper assembly independently. Keep the barrel on target
  // through recoil and the remaining rounds of a burst.
  const tracking=firing||state.time<state.braceUntil
  if(tracking){
   const facing=state.facing??aim
   state.swivel=wrap(facing+wrap(aim-facing)*(1-Math.exp(-dt*38))-state.heading)
  }else state.swivel=(state.swivel||0)*Math.exp(-dt*16)
  state.facing=state.heading+state.swivel
  const look=wrap(aim-state.facing)
  // Don't flick between left and right when running directly away from the sight line.
  const glance=tracking?0:clamp(look,-1.05,1.05)*(1-smoothstep(Math.abs(look),2.1,3))
  state.look=lerp(state.look||0,glance,1-Math.exp(-dt*14))
  state.gaze=clamp(Math.sin(look-state.look*.75),-.45,.45)
 }
 const gait=travel>delta*4*mobility?'run':travel>delta*.12?'walk':'idle'
 return {mode:airborne?'jump':gait,phase:state.jump??state.gait}
}

// Use the mount matrix after posing, including left/right mirroring and armour offsets.
export function launch(mount,sequence,aim,spawn){
 const {id,mesh,spec}=mount
 if(isUtility(spec))return
 const pellets=spec.kind==='spread'
 const count=pellets||id==='rockets'||spec.volley?spec.count:1
 const up=aim.clone().set(0,1,0)
 for(let i=0;i<count;i++){
  const barrel=count>1?i:sequence
  const from=aim.clone().set(...muzzle(id,barrel)).applyMatrix4(mesh.matrixWorld)
  const to=aim.clone()
  const forward=to.clone().sub(from).normalize()
  const side=forward.clone().cross(up).normalize()
  if(pellets&&i){
   const a=i*2.4+sequence*.53
   const r=Math.sqrt(i/(count-1))*spec.spread*from.distanceTo(to)
   to.addScaledVector(side,r*Math.cos(a)).addScaledVector(up,r*Math.sin(a))
  }
  if(spec.kind==='tracer'&&sequence%4!==0){
   to.addScaledVector(side,Math.sin(sequence*1.461)*.36).addScaledVector(up,Math.cos(sequence*3.71)*.3)
  }
  if(spec.range&&from.distanceTo(to)>spec.range)to.sub(from).normalize().multiplyScalar(spec.range).add(from)
  const arc=spec.arc||0
  const curve=arc?(barrel%2?-1:1)*(id==='rockets'?.85:.34+.38*(sequence%3)):0
  const duration=spec.kind==='beam'||spec.kind==='blade'?0:Math.max(.04,from.distanceTo(to)/spec.speed)
  spawn({from,to,side,arc,curve,duration,spec,id,rank:level(mount.copy),primary:i===0,key:mount.key,elapsed:0,point:from.clone()})
 }
}

export function stepShots(shots,delta,targets,onMove,onEnd){
 for(let i=shots.length-1;i>=0;i--){
  const s=shots[i]
  s.elapsed+=delta
  const t=s.duration?Math.min(1,s.elapsed/s.duration):1
  const point=pathPoint(s,t)
  const touch=firstHit(s.point,point,targets,s.spec.size||0)
  onMove(s,touch?.point||point,t)
  s.point.copy(touch?.point||point)
  if(touch||t>=1){
   onEnd(s,touch?.target)
   shots.splice(i,1)
  }
 }
}
export function livePose(state,mounts,selected,effects,posePlayer,move,fire,delta){
 syncUtilities(state,mounts)
 poseUtilities(state,delta)
 const enabled=mounts.filter(m=>!isUtility(m.spec)&&isSelected(m.key,selected))
 const active=enabled.map(m=>m.key)
 const heavyActive=!!(effects.heavy&&fire&&active.includes('armHeavy'))
 state.heavyDeploy=MathUtils.clamp((state.heavyDeploy||0)+(heavyActive?delta/.42:-delta/.48),0,1)
 const events=[]
 trigger(mounts,state.time,fire,selected,(m,i)=>{if(m.key!=='armHeavy'||state.heavyDeploy>=.999)events.push([m,i])})
 for(const k in state.flashes)state.flashes[k]*=Math.exp(-delta*12)
 state.recoil*=Math.exp(-delta*13)
 for(const m of mounts)if(grade01[m.id]&&m.charging)state.flashes[m.key]=Math.max(state.flashes[m.key]||0,.12+.65*Math.max(0,1-(m.chargeUntil-state.time)/m.spec.charge))
 for(const [m] of events){
  state.recoil=Math.max(state.recoil,m.spec.kick)
  state.flashes[m.key]=1
  state.braceUntil=state.time+.24
 }
 // Keep raised arms steady during sustained fire, even between shots.
 const braced=state.time<state.braceUntil||(fire&&enabled.length)
 const arms={...effects,left:active.includes('armL')||heavyActive,right:active.includes('armR')||heavyActive}
 const aimArm=arms.left||arms.right
 if(state.runWeight!==undefined){
  const goal=(braced||state.preAim)&&aimArm?1:0
  state.brace+=(goal-state.brace)*(1-Math.exp(-delta*(goal?14:9)))
 }else state.brace=braced&&aimArm?1:Math.max(0,state.brace-delta*5)
 animateEyes(state,delta,braced||state.preAim)
 const height=posePlayer(move.mode,move.phase,arms,state)
 return {height,events}
}
