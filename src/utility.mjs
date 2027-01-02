// Passive modules are resolved independently of weapon selection and Fire.
import {working,restorePart} from './integrity.mjs'
import {isUtility} from './arm-arsenal.mjs'
import {MathUtils} from 'three'
export function syncUtilities(state,mounts){
 state.utilities??={}
 for(const m of mounts)if(isUtility(m.spec)&&!state.utilities[m.key])state.utilities[m.key]={key:m.key,spec:m.spec,remaining:m.spec.capacity,pose:0,until:0,credit:0,target:null}
 return state.utilities
}
export const guards=state=>Object.values(state.utilities||{}).filter(u=>working(state,u)&&u.spec.kind==='guard')
export const technicians=state=>Object.values(state.utilities||{}).filter(u=>working(state,u)&&u.spec.kind==='repair')
export function blockRate(state){
 return 1-guards(state).reduce((remaining,u)=>remaining*(1-u.spec.absorb*u.remaining/u.spec.capacity),1)
}
export function anticipateBoulder(state,duration){
 for(const u of guards(state))if(u.remaining>0)u.until=Math.max(u.until,state.time+Math.max(.45,duration+.22))
}
export function absorbBoulder(state,raw){
 let remaining=raw
 for(const u of guards(state)){
  if(!u.remaining||remaining<=0)continue
  const amount=Math.min(u.remaining,remaining,Math.max(1,Math.round(remaining*u.spec.absorb*u.remaining/u.spec.capacity)))
  u.remaining-=amount;remaining-=amount
  u.until=Math.max(u.until,state.time+.48)
 }
 const blocked=raw-remaining
 state.blockedTotal=(state.blockedTotal||0)+blocked
 return blocked
}
// Only live friendly Frames in range; never the owner, opponents or targets.
export function repairAllies(state,friends,dt,maxHP=1000){
 let restored=0
 for(const u of technicians(state)){
  u.target=null
  if(!state.hp||u.remaining<=0){u.credit=0;continue}
  const target=friends.filter(f=>f!==state&&f.hp>0&&(f.parts?f.parts.some(x=>x<100):f.hp<(f.maxHP||maxHP))&&state.position.distanceTo(f.position)<=u.spec.range)
    .sort((a,b)=>(a.parts?.[4]??100)-(b.parts?.[4]??100)||a.hp/(a.maxHP||maxHP)-b.hp/(b.maxHP||maxHP)||state.position.distanceTo(a.position)-state.position.distanceTo(b.position))[0]
  if(!target){u.credit=0;continue}
  u.target=target;u.credit+=dt*u.spec.rate
  const points=Math.min(Math.floor(u.credit+1e-8),u.remaining)
  const amount=target.parts?restorePart(target,points):Math.min(points,(target.maxHP||maxHP)-target.hp)
  if(amount&&target.guard)target.guard.dirty=true
  if(!target.parts)target.hp+=amount
  u.remaining-=amount;u.credit-=amount;restored+=amount
 }
 state.repairedAllies=(state.repairedAllies||0)+restored
 return restored
}
export function poseUtilities(state,dt){
 for(const u of Object.values(state.utilities||{})){
  if(!working(state,u))u.target=null
  const active=u.spec.kind==='guard'?state.time<u.until:!!u.target
  u.pose=MathUtils.clamp(u.pose+(active?dt/.16:-dt/.28),0,1)
 }
}
