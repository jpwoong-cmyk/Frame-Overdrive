import {MathUtils,Vector3,CatmullRomCurve3} from 'three'
import {cycleLength} from './transfer.mjs'
const {smoothstep:step,lerp}=MathUtils
// Facing +Z in the seated bay. Clear the trailing cable and the cupboard
// before passing the left bulkhead. Sample by arc length for planted feet.
const route=new CatmullRomCurve3([
 [2.43+.55*Math.sin(-.33),1.15+.55*Math.cos(-.33)],
 [1.75,2.48],[.83,3.14],[-1.2,3.43],[-4.6,3.5],[-7.6,3.78],[-9.97,5.18],[-11.17,7.34],[-11.8,9.85]
].map(([x,z])=>new Vector3(x,0,z)))
export const dock=route.getPointAt(1)
export const duration=8.85
const lead=.42, ramp=.65,span=duration-lead-.61
function easeTime(t){
 if(t<=0)return 0
 if(t<ramp)return .5*t*t/ramp
 if(t<=span-ramp)return t-ramp*.5
 return span-ramp-.5*Math.max(0,span-t)**2/ramp
}
const length=route.getLength()
export function approach(t){
 const u=t-lead
 const k=Math.min(1,easeTime(u)/(span-ramp))
 const position=route.getPointAt(k),tangent=route.getTangentAt(k)
 const weight=step(u,-.2,.36)*(1-step(u,span-.44,span+.22))
 const arrival=step(t,duration-1.15,duration)
 const yaw=lerp(lerp(-.33,Math.atan2(tangent.x,tangent.z),step(t,.22,.93)),-.16,arrival)
 const phase=k*length/cycleLength
 const look=-.77*step(t,0,.35)*(1-step(t,.42,1.3))+.69*step(t,5.81,6.37)*(1-arrival)
 return {position,yaw,phase,look,weight,arrival}
}
