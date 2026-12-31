// Both frames use the same ground boost. Times are simulation seconds.
export const dashDistance=4.6,dashDuration=.22,dashCooldown=1.6,dashProtection=.14
export const dashing=state=>!!state.dash&&state.dash.elapsed<dashDuration
export const protectedByDash=state=>!!state.dash&&state.dash.elapsed<dashProtection-1e-8
export function recovery(state,now=state.time){
 const left=state.dash?dashCooldown-(now-state.dash.started):0
 return left>1e-8?left:0
}
export function startDash(state,direction,limit=22,now=state.time){
 if(!state.hp||state.jump!==null||recovery(state,now)>0||dashing(state))return false
 const dir=direction.clone().setY(0).normalize()
 if(!dir.lengthSq())return false
 // Keep a straight line at an oblique wall. Don't spend a charge when pinned.
 let length=dashDistance*(state.mobility||1)
 for(const axis of ['x','z']){
  if(Math.abs(dir[axis])<1e-8)continue
  const edge=Math.sign(dir[axis])*limit
  length=Math.min(length,(edge-state.position[axis])/dir[axis])
 }
 if(length<.2)return false
 state.dash={dir,length,from:state.position.clone(),elapsed:0,started:now}
 state.velocity.setScalar(0)
 return true
}

// Integrating the curve between substeps keeps the range independent of FPS.
export function advanceDash(state,dt,limit=22){
 const dash=state.dash
 const prev=dash.elapsed/dashDuration
 dash.elapsed=Math.min(dashDuration,dash.elapsed+dt)
 const t=dash.elapsed/dashDuration
 const distance=dash.length*.5*(Math.cos(Math.PI*prev)-Math.cos(Math.PI*t))
 state.position.addScaledVector(dash.dir,distance).clampScalar(-limit,limit)
 state.boostPose=t===1?0:Math.sin(t*Math.PI)
}
