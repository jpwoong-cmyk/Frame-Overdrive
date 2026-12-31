// Right-handed, Y up, +Z faces forward. All transforms are rigid rest-to-pose deltas.
import {Vector3 as V,Quaternion as Q,Matrix4 as M,Euler,MathUtils} from 'three'
import {heavyOffset,heavyWrists,heavySpeed} from './arm-arsenal.mjs'
import data from './skeleton.json' with {type:'json'}
export const names=Object.keys(data.p),ranges=data.groups
export const rest=Object.fromEntries(names.map(key=>[key,new V(...data.p[key])]))
const {PI,sin,cos,abs,sqrt}=Math, tau=2*PI
const {lerp,smoothstep:smooth,clamp}=MathUtils
const rotate=(x=0,y=0,z=0)=>new Q().setFromEuler(new Euler(x,y,z,'YXZ'))
const diff=(a,b)=>a.clone().sub(b)
const delta=(a,b)=>new Q().setFromUnitVectors(a.normalize(),b.normalize())
const down=new V(0,-1,0)
const unit=new V(1,1,1)
const upperBody=names.filter(k=>/^(Spine|Head|Guard|UpperArm|Forearm|Hand)/.test(k))
export const modes={
 idle:{label:'Idle',frames:132,stride:0},walk:{label:'Walk',frames:66,stride:1.46},
 run:{label:'Run',frames:40,stride:3.04},aim:{label:'Aim',frames:120,stride:0},
 fire:{label:'Fire',frames:72,stride:0},runFire:{label:'Run + fire',frames:80,stride:6.08},jump:{label:'Jump',frames:84,stride:0},
 eyes:{label:'Eye reactions',frames:180,stride:0}
}
export function clipPace(mode,gear={}){
 return (mode==='run'||mode==='runFire'?1+.12*(gear.speed||0):1)*(gear.heavy&&['walk','run','runFire'].includes(mode)?heavySpeed:1)
}
// Colossus is attached to the dominant forearm. The right wrist stays on
// its mounting grip through the whole deployment; the left hand catches the
// support grip only near the end of the raise.
export function heavyDeployment(mode,t,live){
 if(live)return clamp(live.heavyDeploy||0,0,1)
 if(mode==='fire')return smooth(t,.025,.285)*(1-smooth(t,.72,.99))
 if(mode==='runFire')return smooth(t,0,.23)*(1-smooth(t,.78,1))
 if(mode==='aim')return smooth(t,.04,.30)*(1-smooth(t,.75,1))
 return 0
}
export function braceHeavy(matrices,p,deployment=0){
 const spine=matrices.Spine,spineQ=new Q().setFromRotationMatrix(spine)
 const u=smooth(clamp(deployment,0,1),0,1)
 const base=rest.Spine.clone().add(new V(...heavyOffset)).applyMatrix4(spine)
 const anchorR=new V(...heavyWrists.R),anchorL=new V(...heavyWrists.L)
 const shoulderR=rest['UpperArm.R'].clone().applyMatrix4(spine)
 const lenA=rest['UpperArm.R'].distanceTo(rest['Forearm.R']),lenB=rest['Forearm.R'].distanceTo(rest['Hand.R'])
 const facing=new V(0,0,1).transformDirection(spine).setY(0).normalize()
 const yawQ=delta(new V(0,0,1),facing)
 const idleUpper=new V(-.35,-.925,-.14).normalize().applyQuaternion(yawQ)
 const idleFore=new V(-.055,-.31,.95).normalize().applyQuaternion(yawQ)
 const idleElbow=shoulderR.clone().addScaledVector(idleUpper,lenA)
 const idleWrist=idleElbow.clone().addScaledVector(idleFore,lenB)
 // A half-roll parks the receiver outside the right wrist, rather than
 // intersecting the torso; the barrel points diagonally down and forward.
 const idleQ=delta(new V(0,0,1),idleFore.clone())
 const gunQ=idleQ.clone().slerp(spineQ,u).multiply(new Q().setFromAxisAngle(new V(0,0,1),Math.PI*(1-u)))
 const battleWrist=anchorR.clone().applyQuaternion(spineQ).add(base)
 const desiredR=idleWrist.clone().lerp(battleWrist,u)
 const pose=(k,at,q)=>{p[k]=at;matrices[k]=new M().compose(at,q,unit).multiply(new M().makeTranslation(...rest[k].clone().negate().toArray()))}
 function armIK(side,wrist,bendHint,handQ){
  const upper='UpperArm.'+side,fore='Forearm.'+side,hand='Hand.'+side,guard='Guard.'+side
  const shoulder=rest[upper].clone().applyMatrix4(spine)
  const A=rest[upper].distanceTo(rest[fore]),B=rest[fore].distanceTo(rest[hand])
  const dir=wrist.clone().sub(shoulder),dist=clamp(dir.length(),.01,A+B-.0001)
  dir.normalize();wrist=shoulder.clone().addScaledVector(dir,dist)
  const bend=bendHint.clone().addScaledVector(dir,-dir.dot(bendHint)).normalize()
  const along=(A*A-B*B+dist*dist)/(2*dist)
  const elbow=shoulder.clone().addScaledVector(dir,along).addScaledVector(bend,sqrt(Math.max(0,A*A-along*along)))
  pose(upper,shoulder,delta(diff(rest[fore],rest[upper]),diff(elbow,shoulder)))
  pose(fore,elbow,delta(diff(rest[hand],rest[fore]),diff(wrist,elbow)))
  pose(hand,wrist,handQ||delta(diff(rest[hand],rest[fore]),diff(wrist,elbow)))
  pose(guard,shoulder,spineQ)
  return wrist
 }
 const forward=new V(0,0,1).applyQuaternion(gunQ)
 const rightQ=delta(diff(rest['Hand.R'],rest['Forearm.R']),forward.clone())
 const rightBend=idleUpper.clone().lerp(new V(-.4,-1,-.10).transformDirection(spine),u)
 const wrist=armIK('R',desiredR,rightBend,rightQ)
 const root=wrist.clone().sub(anchorR.clone().applyQuaternion(gunQ))
 matrices.HeavyWeapon=new M().compose(root,gunQ,unit)
 p.HeavyWeapon=root
 // Free arm retains its normal gait until it reaches out to catch the support.
 const reach=smooth(u,.18,1)
 if(reach>0){
  const leftTarget=anchorL.clone().applyQuaternion(gunQ).add(root)
  const leftWrist=p['Hand.L'].clone().lerp(leftTarget,reach)
  const shoulderL=rest['UpperArm.L'].clone().applyMatrix4(spine)
  const bend=p['Forearm.L'].clone().sub(shoulderL).normalize().lerp(new V(.4,-1,-.10).transformDirection(spine),reach)
  const prior=new Q().setFromRotationMatrix(matrices['Hand.L'])
  const leftQ=prior.slerp(delta(diff(rest['Hand.L'],rest['Forearm.L']),forward.clone()),reach)
  armIK('L',leftWrist,bend,leftQ)
 }
}
export function solve(mode,t,gear={},live){
 const jumping=mode==='jump'
 const jumpPhase=clamp((t-.24)/.48,0,1)
 const air=jumping?4*jumpPhase*(1-jumpPhase):0
 const altitude=air*(live?2.25:.59)*(1+.3*(gear.jump||0))
 const compress=jumping?(.26*smooth(t,.025,.165)*(1-smooth(t,.165,.24))+.225*smooth(t,.72,.79)*(1-smooth(t,.79,1))):0
 const aimSide=gear.left&&!gear.right?1:-1
 const matrices={},p={}
 const put=(k,point,q)=>{
  p[k]=point
  matrices[k]=new M().compose(point,q,unit).multiply(new M().makeTranslation(...rest[k].clone().negate().toArray()))
 }
 const link=(from,to)=>rest[to].clone().applyMatrix4(matrices[from])
 const swing=(k,end,at,to)=>put(k,at,delta(diff(rest[end],rest[k]),diff(to,at)))
 const run=mode==='run'||mode==='runFire',walk=mode==='walk'
 const moving=run||walk||(mode==='idle'&&live?.sprintBlend!==undefined)
 const sprint=moving?(live?.sprintBlend??Number(run)):0
 const gait=(slow,fast)=>lerp(slow,fast,sprint)
 const cycle=(mode==='runFire'?2*t:t)%1
 const beat=tau*cycle,breath=sin(t*tau),stance=gait(.61,.34)
 // Keep the same gait phase through acceleration, pivot, braking and aim.
 const weight=jumping?1:(live?.runWeight??1),turn=live?.turn||0,look=live?.look||0
 const restWave=live?.runWeight!==undefined?sin(live.time*tau/2.2):breath
 const firing=mode==='fire'||mode==='runFire'
 const trigger=mode==='runFire'?(t*2)%1:t
 const brace=live?.brace??(mode==='aim'?smooth(t,0,.29)*(1-smooth(t,.73,1)):
  mode==='fire'?smooth(t,0,.25)*(1-smooth(t,.69,1)):mode==='runFire'?1:0)
 const dt=trigger-.33
 const recoil=(1-.25*(gear.damp||0))* (live?.recoil??(firing&&dt>=0?smooth(dt,0,.046)*Math.exp(-12*Math.max(0,dt-.046))*cos(18*(dt-.046))*(1-smooth(dt,.4,.53)):0))
 const swingWave=cos(beat+.14)
 const stand=1.358+.014*restWave-.051*brace+altitude-compress-.092*air
 const boost=live?.boostPose||0
 const height=-.13*boost+(moving?lerp(stand,gait(1.319-.031*cos(2*beat-.55),1.234-.114*cos(2*beat-1.99)),weight):stand)
 const hips=new V(moving?lerp(.015*restWave,gait(.091,.048)*sin(beat+.31),weight):.015*breath,height,.006-.043*recoil*(live&&moving?0:1))
 const hipYaw=moving?-gait(.105,.15)*swingWave*weight:-aimSide*brace*.086
 put('Hips',hips,rotate(0,hipYaw,moving?.038*sin(beat-.68)*weight:0))
 const lean=moving?lerp(.026+.016*restWave,gait(.112+.017*sin(beat*2),.36+.033*sin(beat*2)),weight):.026+.016*breath
 const twist=(moving?lerp(.033*restWave,gait(.17,.3)*swingWave,weight):.033*breath)*(1-.85*brace)-aimSide*(.34*brace-.15*recoil)+.24*look
 const chest=rotate(lean+.22*boost+compress*.89+brace*.065-.145*recoil,twist,moving?-.05*sin(beat)*weight-.085*turn:-.016*brace)
 put('Spine',link('Hips','Spine'),chest)
 put('Head',link('Spine','Head'),rotate(lerp(.02,.081,sprint*weight)+.2*lean+.015*cos(2*beat)-.043*recoil-(live?.elevation||0)*.8,twist*.18+.08*brace*aimSide+.68*look,-.015*restWave-.03*turn))
 for(const side of [1,-1]){
  const name=k=>k+(side===1?'.L':'.R')
  const thigh=name('Thigh'),shin=name('Shin'),foot=name('Foot')
  const hip=link('Hips',thigh)
  const phase=(cycle+(side===1?0:.5))%1
  const stride=gait(1.46,3.04),range=stride*stance
  const u=clamp((phase-stance)/(1-stance),0,1)
  // Constant ground speed through support. Smooth swing with matched boundary velocity.
  const travel=range*.5-stride*phase+stride*smooth(u,0,1)
  const lift=(.082*sprint)*sin(PI*u)+gait(.17,.20)*sin(PI*u)**2*(1+.77*cos(PI*u))
  const toe=gait(.44,.88)*smooth(phase,stance*.62,stance+(1-stance)*.32)*(1-smooth(u,.24,.77))
  const heel=gait(.17,.07)*(1-smooth(phase,0,.12)+smooth(u,.77,1))
  const tilt=moving?(toe-heel)*weight:0
  const support=(tilt>0?.556:.32)*abs(sin(tilt))+.307*cos(tilt)
  const ankle=new V(side*(moving?gait(.353,.318):.498),support+(moving?lift:0)+altitude+air*(.063+.035*side),moving?travel-(.16*sprint)*sin(PI*u)**2:-aimSide*side*.13*brace+air*.113*side)
  if(moving&&live?.runWeight!==undefined){
   const pivot=abs(turn)*(1-weight)
   const swing=sin(PI*u)**2
   ankle.x=lerp(side*.427,ankle.x,weight)
   ankle.y=support+lift*weight+.135*pivot*swing+.09*boost
   ankle.z=lerp(-aimSide*side*.1*brace,ankle.z,weight)-side*turn*(1-weight)*travel*.32
  }
  const lenA=rest[thigh].distanceTo(rest[shin]),lenB=rest[shin].distanceTo(rest[foot])
  const axis=diff(ankle,hip)
  // Shorten extreme diagonal steps horizontally to keep both links connected.
  if(live&&axis.lengthSq()>(lenA+lenB)**2){
   const reach=sqrt(Math.max(0,(lenA+lenB)**2-axis.y**2))
   const scale=reach/Math.max(.00001,Math.hypot(axis.x,axis.z))
   axis.x*=scale;axis.z*=scale
   ankle.copy(hip).add(axis)
  }
  const dist=axis.length();axis.normalize()
  const bend=new V(.108*side,0,1)
  bend.addScaledVector(axis,-axis.dot(bend)).normalize()
  const along=(lenA*lenA-lenB*lenB+dist*dist)/(2*dist)
  const knee=hip.clone().addScaledVector(axis,along).addScaledVector(bend,sqrt(Math.max(0,lenA*lenA-along*along)))
  swing(thigh,shin,hip,knee);swing(shin,foot,knee,ankle)
  put(foot,ankle,rotate(tilt,moving?-side*.116*weight:0,0))
  const upper=name('UpperArm'),fore=name('Forearm'),hand=name('Hand')
  const shoulder=link('Spine',upper)
  const wave=side*cos(beat-.33)
  const shot=side===aimSide||(gear.left&&gear.right)
  // Build the elbow and wrist from fixed length links. Keep the pauldron clear of the visor.
  const raise=moving?gait(.49,.91)*wave+gait(.11,.205):.035+.04*breath+compress*2.4-air*(.53+.43*side)
  const flex=moving?gait(.52+.18*wave,1.4-.18*wave):.32+.036*breath+(.29+.27*side)*air
  const arm=lerp(lerp(.035+.04*restWave,raise,weight),shot?-1.11+.41*recoil:.45,brace)
  const elbowAngle=lerp(lerp(-.285,raise-flex,weight),shot?-1.99+.126*recoil:-.67,brace)
  const spread=lerp(gait(.332,.372)+air*.65,shot?.135:.45,brace)
  const aDir=down.clone().applyQuaternion(rotate(arm,twist*.4,side*spread))
  const fDir=down.clone().applyQuaternion(rotate(elbowAngle,twist*.43,side*.126))
  if(brace){
   aDir.lerp(shot?new V(side*.18,-.187-.44*recoil,.965-.208*recoil):new V(.2*side,-.937,-.23),brace).normalize()
   fDir.lerp(shot?new V(-side*.124,.073+.29*recoil,.991):new V(-side*.45,.32,.83),brace).normalize()
  }
  if(live?.pitch&&shot&&brace){
   const axis=new V(1,0,0)
   aDir.applyAxisAngle(axis,live.pitch*brace*.68)
   fDir.applyAxisAngle(axis,live.pitch*brace)
  }
  const suffix=side===1?'Left':'Right',key=side===1?'armL':'armR'
  const preview=(mode==='fire'||mode==='aim')?smooth(t,.02,.24)*(1-smooth(t,.70,1)):0
  const guard=gear['boulder'+suffix]?(live?live.utilities?.[key]?.pose||0:preview):0
  const service=gear['tech'+suffix]?(live?live.utilities?.[key]?.pose||0:preview):0
  if(guard){
   aDir.lerp(new V(side*.10,-.48,.87),guard).normalize()
   fDir.lerp(new V(-side*(gear.boulderLeft&&gear.boulderRight?.35:.55),.73,.45),guard).normalize()
  }
  if(service){
   aDir.lerp(new V(side*.15,-.53,.83),service).normalize()
   fDir.lerp(new V(-side*.08,.12,.99),service).normalize()
  }
  const elbow=shoulder.clone().addScaledVector(aDir,rest[fore].distanceTo(rest[upper]))
  const wrist=elbow.clone().addScaledVector(fDir,rest[hand].distanceTo(rest[fore]))
  swing(upper,fore,shoulder,elbow);swing(fore,hand,elbow,wrist)
  const handRot=delta(diff(rest[hand],rest[fore]),fDir.clone())
  put(hand,wrist,handRot)
  put(name('Guard'),shoulder,rotate(arm*.26,twist*.4,side*(.04+brace*.07)))
 }
 if(gear.heavy)braceHeavy(matrices,p,heavyDeployment(mode,t,live))
 // Rotate the rigid upper assembly at the waist. Armour, hit volumes and
 // muzzle transforms all use the same joint positions and matrices.
 if(live?.swivel){
  const pivot=p.Spine
  const swivel=new M().makeRotationY(live.swivel)
  swivel.setPosition(pivot.clone().sub(pivot.clone().applyMatrix4(swivel)))
  for(const key of gear.heavy?[...upperBody,'HeavyWeapon']:upperBody){
   matrices[key].premultiply(swivel)
   p[key].applyMatrix4(swivel)
  }
 }
 return {matrices,p,brace,recoil,air}
}
