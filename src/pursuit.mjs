// Move along the chassis' forward axis. Turns start before push-off and finish
// during braking, leaving a stable stance for the next volley.
import {MathUtils,Vector3} from 'three'
const {smoothstep:smooth,clamp,lerp}=MathUtils
const {atan2,sin,cos,abs,PI}=Math
const wrap=a=>atan2(sin(a),cos(a))
const bearing=(from,to)=>atan2(to.x-from.x,to.z-from.z)
const limit=21
export function pursuit(bot){
 let heading=null,leg=-1,course=0,speed=0
 const start=new Vector3()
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
 function update(player,dt,phase,pass,live){
  const p=bot.position
  const target=bearing(p,player.position)
  if(heading===null)heading=target
  if(live&&phase>.8&&pass!==leg){leg=pass;plan(player,pass)}
  const steer=live?smooth(phase,.8,1.36)*(1-smooth(phase,2.72,3.42)):0
  const yaw=target+steer*wrap(course-target)
  const error=wrap(yaw-heading)
  const rotation=clamp(error*(1-Math.exp(-dt*13)),-4.7*dt,4.7*dt)
  heading+=rotation
  const push=live?smooth(phase,1.1,1.67)*(1-smooth(phase,2.59,3.07)):0
  const room=limit-Math.max(abs(p.x),abs(p.z))
  const outward=Math.max(p.x*sin(heading),p.z*cos(heading))>0
  const brake=outward?smooth(room,0,2):1
  const goal=push*brake*(bot.position.distanceTo(player.position)>20?6.3:5.12)
  speed=lerp(speed,goal,1-Math.exp(-dt*12))
  if(speed<.01)speed=0
  start.copy(p)
  p.x+=sin(heading)*speed*dt;p.z+=cos(heading)*speed*dt
  const gap=p.distanceTo(player.position)
  if(live&&gap<3.2){
   const n=gap>.001?p.clone().sub(player.position).normalize():new Vector3(-sin(target),0,-cos(target))
   p.addScaledVector(n,3.2-gap)
  }
  p.clampScalar(-22,22)
  bot.velocity.subVectors(p,start).divideScalar(dt)
  const turn=clamp(rotation/dt/4.7,-1,1)
  bot.turn=lerp(bot.turn||0,turn,1-Math.exp(-dt*12))
  bot.runWeight=smooth(speed,0,4.45)
  // Drive the stride from distance. While turning in place use shorter pivot steps.
  bot.gait=(bot.gait+speed*dt/3.04+(1-bot.runWeight)*(.82*abs(bot.turn)+.52*Math.min(speed,1))*dt)%1
  const look=wrap(target-heading)
  bot.look=lerp(bot.look||0,clamp(look,-1.15,1.15),1-Math.exp(-dt*11))
  bot.gaze=clamp(look-bot.look*.75,-.45,.45)
  const aim=player.boxes[1]?.position
  bot.elevation=lerp(bot.elevation||0,aim?clamp(atan2(aim.y-2.75,Math.max(3,gap)),-.28,.34):0,1-Math.exp(-dt*10))
 }
 return (player,model,dt,live)=>{
  // Bound simulation steps on slower devices, without changing shot timers.
  const count=Math.max(1,Math.ceil(dt*90))
  for(let i=0;i<count;i++){
   const t=Math.max(0,bot.time-1.45-dt*(1-(i+1)/count))
   update(player,dt/count,t%3.6,Math.floor(t/3.6),live)
  }
  model.position.copy(bot.position)
  model.rotation.y=heading
  return {mode:'run',phase:bot.gait}
 }
}
