import {MathUtils,Vector4} from 'three'
const {clamp,smoothstep:smooth,lerp}=MathUtils

// The optic and light pipe are separate coloured surfaces on the curved visor.
// Keep the rim and lens together when the robot blinks or shifts its gaze.
export function expression(out,yaw,pitch,focus,elapsed,side=1){
 const blink=smooth(elapsed,0,.052)*(1-smooth(elapsed,.098,.265))
 const recover=smooth(elapsed,.105,.235)*(1-smooth(elapsed,.245,.47))
 const x=.042*clamp(yaw/.42,-1,1)+side*(recover*.022-blink*.016)
 const y=.024*clamp(pitch/.35,-1,1)-.013*focus+.021*blink-.01*recover
 return out.set(x,y,focus,blink)
}
export function onImpact(victim,source){
 if((victim.blinkAge??1)<.38)return
 victim.blinkAge=0
 const yaw=victim.facing||0
 const delta=source.clone().sub(victim.position)
 victim.hitSide=delta.x*Math.cos(yaw)-delta.z*Math.sin(yaw)<0?-1:1
}
export function animateEyes(state,dt,attacking){
 const target=attacking?1:0
 state.focus=lerp(state.focus||0,target,1-Math.exp(-dt*(attacking?23:8)))
 state.blinkAge=(state.blinkAge??1)+dt
 state.eyes??=new Vector4(0,0,0,0)
 expression(state.eyes,state.gaze||0,state.elevation||0,state.focus,state.blinkAge,state.hitSide)
}
export function previewEyes(out,clip,t,brace,recoil){
 if(clip==='eyes'){
  const aim=smooth(t,.16,.27)*(1-smooth(t,.45,.57))
  const track=Math.sin(t*Math.PI*4)*(1-smooth(t,.2,.34))*smooth(t,0,.08)
  return expression(out,track*.37,-aim*.13,aim,(t-.65)*3,-1)
 }
 return expression(out,0,-.14*brace+.08*recoil,brace,1)
}
