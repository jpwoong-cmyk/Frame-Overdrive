// Same order as the thirteen Steel paint slots. Only failed components go offline.
export const parts=['Helmet','Left sensor','Right sensor','Jaw','Torso','Left shoulder','Right shoulder','Left arm','Right arm','Left knee','Right knee','Left foot','Right foot']
export const full=()=>parts.map(()=>100)
const size=[.32,.18,.18,.18,.68,.22,.22,.26,.26,.24,.24,.17,.17]
const slots={cap:0,capL:0,capR:0,templeL:1,templeR:2,core:4,shoulderL:5,shoulderR:6,armL:7,armR:8,armHeavy:8}
export function working(b,m){
 const p=b.parts
 return !p||m.key==='armHeavy'&&p[7]>0&&p[8]>0||m.key!=='armHeavy'&&p[slots[m.key]??4]>0
}
export function mobility(p){
 if(!p)return 1
 return (Number(p[9]>0)+Number(p[10]>0))*.5*(p[11]?1:.76)*(p[12]?1:.76)
}
export const condition=p=>Math.min(p.some(x=>x<100)?99:100,Math.ceil(p.reduce((n,x)=>n+x,0)/13))
export function sync(b){
 const p=b.parts
 const mounted=[...(b.arms||[]),...(b.modules||[])]
 const disabled=!mobility(p)&&!(mounted.length?mounted.some(m=>m.spec?.kind!=='guard'&&working(b,m)):b.arms?false:p[8])
 b.status=!p[4]?'Destroyed':disabled?'Disabled':'Online'
 b.hp=p[4]&&!disabled?Math.max(1,Math.round(condition(p)*(b.max||222)/100)):0
 return b.hp
}
// Save condition as a percentage. Reinforcement increases the HP behind it.
function partCapacity(b,i){
 const factor=b.plateFactors?.[i]??b.guard?.tuning?.plateFactors?.[i]??1
 return (b.max||222)*size[i]*(b.guard?.stats?.durability||100)/100*factor
}
export function impactPart(b,i,amount){
 const p=b.parts??=full()
 const capacity=partCapacity(b,i)
 const before=p[i]
 if(!before||!amount)return 0
 p[i]=Math.max(0,before-Math.ceil(100*amount/capacity))
 b.lastHit={i,until:(b.time||0)+.33}
 sync(b)
 return Math.min(amount,Math.ceil(capacity*before/100))
}
export function restorePart(b,points){
 const p=b.parts
 if(!p[4])return 0
 const i=p[4]<100?4:p.indexOf(Math.min(...p))
 const cap=partCapacity(b,i)
 const used=Math.min(points,Math.ceil(cap*(100-p[i])/100))
 p[i]=Math.min(100,p[i]+100*used/cap)
 sync(b)
 return used
}
export function distantHit(u,amount,random){
 if(!u.parts){u.hp=Math.max(0,u.hp-amount);return}
 const live=u.parts.flatMap((x,i)=>x?[i]:[])
 const i=random()<.33?4:live[Math.floor(random()*live.length)]
 impactPart(u,i,amount)
}
