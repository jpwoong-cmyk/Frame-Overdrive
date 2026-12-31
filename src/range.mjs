import {dashing,advanceDash} from './dash.mjs'
import {MathUtils} from 'three'
import {animateEyes} from './optics.mjs'
// Timing in seconds and distances in game units. Each physical mount has its own timer.
export const profiles={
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
 switch(id){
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
 return mounts.filter(m=>profiles[m.id]).map(m=>({...m,spec:profiles[m.id],ready:0,sequence:0,queued:0}))
}
export function trigger(mounts,time,pressed,selected,emit){
 for(const m of mounts){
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
 const pace=sprint?7.25*(1+.12*boost):3.3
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
  const rate=boostStep?Math.min(distance/dt,7.25):distance/dt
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
 const gait=travel>delta*4?'run':travel>delta*.12?'walk':'idle'
 return {mode:airborne?'jump':gait,phase:state.jump??state.gait}
}

// Use the mount matrix after posing, including left/right mirroring and armour offsets.
export function launch(mount,sequence,aim,spawn){
 const {id,mesh,spec}=mount
 const pellets=spec.kind==='spread'
 const count=pellets||id==='rockets'?spec.count:1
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
  const arc=spec.arc||0
  const curve=arc?(barrel%2?-1:1)*(id==='rockets'?.85:.34+.38*(sequence%3)):0
  const duration=spec.kind==='beam'?0:Math.max(.04,from.distanceTo(to)/spec.speed)
  spawn({from,to,side,arc,curve,duration,spec,id,key:mount.key,elapsed:0,point:from.clone()})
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
 const enabled=mounts.filter(m=>!selected||m.key===selected)
 const active=enabled.map(m=>m.key)
 const events=[]
 trigger(mounts,state.time,fire,selected,(m,i)=>events.push([m,i]))
 for(const k in state.flashes)state.flashes[k]*=Math.exp(-delta*12)
 state.recoil*=Math.exp(-delta*13)
 for(const [m] of events){
  state.recoil=Math.max(state.recoil,m.spec.kick)
  state.flashes[m.key]=1
  state.braceUntil=state.time+.24
 }
 // Keep raised arms steady during sustained fire, even between shots.
 const braced=state.time<state.braceUntil||(fire&&enabled.length)
 const arms={...effects,left:active.includes('armL'),right:active.includes('armR')}
 const aimArm=arms.left||arms.right
 if(state.runWeight!==undefined){
  const goal=(braced||state.preAim)&&aimArm?1:0
  state.brace+=(goal-state.brace)*(1-Math.exp(-delta*(goal?14:9)))
 }else state.brace=braced&&aimArm?1:Math.max(0,state.brace-delta*5)
 animateEyes(state,delta,braced||state.preAim)
 const height=posePlayer(move.mode,move.phase,arms,state)
 return {height,events}
}
