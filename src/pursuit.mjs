// Move along the chassis' forward axis. Turns start before push-off and finish
// during braking, leaving a stable stance for the next volley.
import {dashing,startDash,advanceDash,dashDistance,recovery} from './dash.mjs'
import {MathUtils,Vector3} from 'three'
const {smoothstep:smooth,clamp,lerp}=MathUtils
const {atan2,sin,cos,abs,PI}=Math
const wrap=a=>atan2(sin(a),cos(a))
const bearing=(from,to)=>atan2(to.x-from.x,to.z-from.z)
const limit=21
export function pursuit(bot){
 let heading=null,leg=-1,course=0,speed=0
 const start=new Vector3()
 let lastBoost=-1,dodgeSide=1
 function evade(player,now){
  // Prefer a lateral dodge, then try the other side or a diagonal near walls.
  const toward=bearing(bot.position,player.position)
  let best=-Infinity,choice
  for(const side of [dodgeSide,-dodgeSide]){
   for(const angle of [Math.PI/2,1.05,2.1]){
    const yaw=toward+angle*side
    const dir=new Vector3(sin(yaw),0,cos(yaw))
    const end=bot.position.clone().addScaledVector(dir,dashDistance)
    const edge=Math.max(abs(end.x),abs(end.z))
    if(edge>22||end.distanceTo(player.position)<3.3)continue
    const score=-Math.max(0,edge-18)-abs(angle-Math.PI/2)*3+.5*cos(yaw-heading)
    if(score>best){best=score;choice=dir}
   }
  }
  if(choice&&startDash(bot,choice,22,now))dodgeSide*=-1
 }
 function plan(player,pass){
  const facing=bearing(bot.position,player.position)
  const range=bot.position.distanceTo(player.position)
  // Cut diagonally toward distant players, then peel out to a new firing spot.
  const angle=clamp(1.24-(range-13)*.094,.27,2.03)
  let best=-Infinity
  for(const side of [pass%2?-1:1,pass%2?1:-1]){
   for(const offset of [angle,angle*.66,.15,1.8]){
    const yaw=facing+side*offset
    const end=bot.position.clone().add(new Vector3(sin(yaw),0,cos(yaw)).multiplyScalar(8.6))
    const edge=Math.max(abs(end.x),abs(end.z))
    const score=-Math.max(0,edge-limit)*6-abs(offset-angle)*3-Math.max(0,8-end.distanceTo(player.position))
    if(score>best){best=score;course=yaw}
   }
  }
 }
 function update(player,dt,phase,pass,live,now){
  const p=bot.position
  const target=bearing(p,player.position)
  if(heading===null)heading=target
  if(live&&phase>.8&&pass!==leg){leg=pass;plan(player,pass)}
  const steer=live?smooth(phase,.8,1.36)*(1-smooth(phase,2.72,3.42)):0
  if(live&&bot.dodgeAt!=null&&now>=bot.dodgeAt){
   bot.dodgeAt=null
   evade(player,now)
  }
  // Occasionally boost along a planned run even if the player isn't firing.
  if(live&&pass%2===0&&lastBoost!==pass&&phase>=1.65&&phase<1.8){
   lastBoost=pass
   const dir=new Vector3(sin(heading),0,cos(heading))
   const end=p.clone().addScaledVector(dir,dashDistance)
   if(bot.dodgeAt==null&&!recovery(bot,now)&&Math.max(abs(end.x),abs(end.z))<19&&end.distanceTo(player.position)>5){
    startDash(bot,dir,22,now)
   }
  }
  const boosting=live&&dashing(bot)
  const yaw=boosting?atan2(bot.dash.dir.x,bot.dash.dir.z):target+steer*wrap(course-target)
  const error=wrap(yaw-heading)
  const maxTurn=(boosting?34:4.7)*dt
  const rotation=clamp(error*(1-Math.exp(-dt*(boosting?44:13))),-maxTurn,maxTurn)
  heading+=rotation
  const push=live?smooth(phase,1.1,1.67)*(1-smooth(phase,2.59,3.07)):0
  const room=limit-Math.max(abs(p.x),abs(p.z))
  const outward=Math.max(p.x*sin(heading),p.z*cos(heading))>0
  const brake=outward?smooth(room,0,2):1
  const goal=push*brake*(bot.position.distanceTo(player.position)>20?6.3:5.12)
  speed=lerp(speed,goal,1-Math.exp(-dt*12))
  if(speed<.01)speed=0
  start.copy(p)
  if(boosting)advanceDash(bot,dt)
  else{p.x+=sin(heading)*speed*dt;p.z+=cos(heading)*speed*dt}
  const gap=p.distanceTo(player.position)
  if(live&&gap<3.2){
   const n=gap>.001?p.clone().sub(player.position).normalize():new Vector3(-sin(target),0,-cos(target))
   p.addScaledVector(n,3.2-gap)
  }
  p.clampScalar(-22,22)
  bot.velocity.subVectors(p,start).divideScalar(dt)
  const turn=clamp(rotation/dt/4.7,-1,1)
  bot.turn=lerp(bot.turn||0,turn,1-Math.exp(-dt*12))
  bot.runWeight=boosting?1:smooth(speed,0,4.45)
  // Drive the stride from distance. While turning in place use shorter pivot steps.
  const stride=boosting?p.distanceTo(start)/11:speed*dt/3.04
  bot.gait=(bot.gait+stride+(1-bot.runWeight)*(.82*abs(bot.turn)+.52*Math.min(speed,1))*dt)%1
  const tracking=live&&(phase<.8||phase>3.3)&&bot.time>1.1
  if(tracking&&(boosting||Math.abs(bot.swivel||0)>.001))bot.swivel=wrap(target-heading)
  else if(bot.swivel)bot.swivel*=Math.exp(-dt*15)
  const look=wrap(target-heading-(bot.swivel||0))
  bot.look=lerp(bot.look||0,clamp(look,-1.15,1.15),1-Math.exp(-dt*11))
  bot.gaze=clamp(look-bot.look*.75,-.45,.45)
  const aim=player.boxes[1]?.position
  bot.elevation=lerp(bot.elevation||0,aim?clamp(atan2(aim.y-2.75,Math.max(3,gap)),-.28,.34):0,1-Math.exp(-dt*10))
 }
 return (player,model,dt,live)=>{
  // Bound simulation steps on slower devices, without changing shot timers.
  const count=Math.max(1,Math.ceil(dt*90))
  for(let i=0;i<count;i++){
   const now=bot.time-dt*(1-i/count)
   const t=Math.max(0,now+dt/count-1.45)
   update(player,dt/count,t%3.6,Math.floor(t/3.6),live,now)
  }
  model.position.copy(bot.position)
  model.rotation.y=heading
  return {mode:'run',phase:bot.gait}
 }
}
