import {MathUtils,Vector3} from 'three'
const {clamp}=MathUtils
const {sin,cos,atan2,hypot}=Math
export const shoulderOffset=aspect=>aspect<.83?Math.min(1.25,aspect*2.65):1.85

// Orbit around the player, with the shoulder offset kept separate from
// the actual sight line. Aiming straight down the orbit would miss at close range.
export function arenaCamera(camera){
 const eye=new Vector3(),offset=new Vector3(),delta=new Vector3()
 let angle,slope,locked,orbit,acquiring,lastBearing
 function reset(){
  angle=orbit=lastBearing=0;slope=.076;locked=acquiring=false
  offset.setScalar(0)
 }
 reset()
 function turn(dx,dy){
  if(locked)return
  angle+=dx
  slope=clamp(slope+dy,-.62,.83)
 }
 function movementAngle(player,target){
  if(!locked)return angle
  const dx=target.x-player.x,dz=target.z-player.z
  return hypot(dx,dz)>.01?atan2(dx,-dz):lastBearing
 }
 function position(player,yaw,pitch,dist,side,height){
  const back=dist*cos(pitch)
  eye.set(player.x-sin(yaw)*back+cos(yaw)*side,
   Math.max(.55,height+dist*sin(pitch)),player.z+cos(yaw)*back+sin(yaw)*side)
 }
 function update(player,target,height,aspect,dt){
  const dist=aspect<.83?10.5:9.35,side=shoulderOffset(aspect)
  const pivot=4+Math.max(0,height-1.38)*.64
  if(locked){
   const bearing=movementAngle(player,target)
   lastBearing=bearing
   const range=hypot(target.x-player.x,target.z-player.z)
   // Offset the orbit by the shoulder angle so the player stays to one
   // side of the reticle. Limit the correction for point-blank passes.
   const yaw=bearing-Math.asin(side/Math.max(3.2,range))
   const error=atan2(sin(yaw-orbit),cos(yaw-orbit))
   orbit=acquiring?yaw:orbit+clamp(error,-dt*18,dt*18)
   acquiring=false
   const along=Math.sqrt(Math.max(0,range*range-side*side))
   const pitch=Math.min(.48,atan2(pivot-1.9,along))
   position(player,orbit,pitch,dist,side,pivot)
   eye.clampScalar(-31.4,31.4)
   // Track chest height, ignoring individual footsteps and recoil.
   delta.subVectors(target,eye)
   delta.y+=1.9
   angle=atan2(delta.x,-delta.z)
   slope=atan2(-delta.y,hypot(delta.x,delta.z))
   camera.position.copy(eye)
   // Preserve the sight line and ease the shoulder back on release.
   position(player,angle,slope,dist,side,pivot)
   offset.subVectors(camera.position,eye)
  }else{
   position(player,angle,slope,dist,side,pivot)
   camera.position.copy(eye).add(offset).clampScalar(-31.4,31.4)
   offset.multiplyScalar(Math.exp(-dt*15))
   orbit=angle
  }
  camera.rotation.set(-slope,-angle,0,'YXZ')
  return dist
 }
 return {reset,turn,update,movementAngle,get slope(){return slope},
  get locked(){return locked},set locked(value){acquiring=value&&!locked;locked=value}}
}
