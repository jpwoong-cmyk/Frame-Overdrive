import {distantHit,mobility} from './integrity.mjs'
import {routes,locations,districts,regionAt} from './world.mjs'
const key=p=>p.map(v=>Math.round(v*100)/100).join(',')
const graph=new Map(),points=new Map()
function link(a,b){
 const x=key(a),y=key(b),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(!d||x===y)return
 for(const [k,p,v] of [[x,a,y],[y,b,x]]){if(!graph.has(k))graph.set(k,[]);points.set(k,p);graph.get(k).push([v,d])}
}
const stations=locations.map(s=>[s.x,s.z])
const crosses=[-360,0,520].flatMap(x=>[-570,-246,14,442,804].map(z=>[x,z]))
const splits=[...stations,...crosses,...routes.flatMap(p=>[p[0],p.at(-1)])]
for(const path of routes){
 if(path.length===2){
  const [a,b]=path,dx=b[0]-a[0],dz=b[1]-a[1],q=dx*dx+dz*dz
  const inside=splits.map(p=>({p,t:((p[0]-a[0])*dx+(p[1]-a[1])*dz)/q})).filter(({p,t})=>t>0&&t<1&&Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)<.02).sort((a,b)=>a.t-b.t).map(x=>x.p)
  const list=[a,...inside,b];for(let i=1;i<list.length;i++)link(list[i-1],list[i])
 }else for(let i=1;i<path.length;i++)link(path[i-1],path[i])
}
const cache=new Map()
export function roadPath(from,to){
 const start=key([from.x,from.z]),end=key([to.x,to.z]),id=start+'>'+end
 if(cache.has(id))return cache.get(id)
 const d=new Map([[start,0]]),prev=new Map(),todo=new Set([start])
 while(todo.size){
  let x;for(const k of todo)if(x===undefined||d.get(k)<d.get(x))x=k
  todo.delete(x);if(x===end)break
  for(const [y,w] of graph.get(x)||[]){const n=d.get(x)+w;if(n<(d.get(y)??Infinity)){d.set(y,n);prev.set(y,x);todo.add(y)}}
 }
 if(!d.has(end)||start===end){cache.set(id,null);return null}
 const path=[];for(let x=end;x!==undefined;x=prev.get(x))path.push(points.get(x));path.reverse()
 const lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths.at(-1)+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]))
 const max=lengths.at(-1)
 const sample=(s,lane=0)=>{s=Math.max(0,Math.min(max,s));let lo=1,hi=lengths.length-1;while(lo<hi){const m=(lo+hi)>>1;if(lengths[m]<s)lo=m+1;else hi=m}const a=path[lo-1],b=path[lo],len=lengths[lo]-lengths[lo-1],dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,t=s-lengths[lo-1];return {x:a[0]+dx*t-dz*lane,z:a[1]+dz*t+dx*lane}}
 const result={max,sample};cache.set(id,result);return result
}
export function strategy(blocks,roads,random,brain){
 let clock=0,next=12,serial=0
 const orders={X:null,Z:null},choices={X:null,Z:null}
 const count=(b,side)=>b.units.filter(u=>u.hp&&u.side===side).length
 function advance(dt,local){
  clock+=dt
  // Off-screen contacts include road traffic crossing a convoy's route.
  const live=blocks.filter(b=>b.site!==local&&!b.site.objective).flatMap(b=>b.units.filter(u=>u.hp).map(u=>({u,b})))
  const grid=new Map(),cell=(x,z)=>Math.floor(x/28)+','+Math.floor(z/28)
  for(const e of live){const k=cell(e.u.x,e.u.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(e)}
  const nearby=(u,b)=>{
   const x=Math.floor(u.x/28),z=Math.floor(u.z/28)
   let enemy=null,best=25
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const e of grid.get((x+i)+','+(z+j))||[]){
    if(e.b===b||!e.u.hp||e.u.side===u.side)continue
    const d=Math.hypot(e.u.x-u.x,e.u.z-u.z);if(d<best){best=d;enemy=e.u}
   }
   return enemy
  }
  // Convoys advancing outside the displayed area use compressed strategic travel time.
  for(const b of roads.slice()){
   const s=b.site;if(!s.convoy||s===local)continue
   for(const u of b.units)if(u.hp){
    u.cool-=dt
    const enemy=nearby(u,b)
    if(enemy){
     if(u.cool<=0&&(!u.parts||u.parts[8])){distantHit(enemy,12+Math.floor(random()*20),random);u.cool=1.6+random()*2.4}
     // The other patrol responds even when its route is represented by another block.
     if(enemy.hp&&enemy.cool<=0&&(!enemy.parts||enemy.parts[8])){distantHit(u,12+Math.floor(random()*20),random);enemy.cool=1.6+random()*2.4}
    }else{u.s=Math.min(s.max,u.s+dt*180*mobility(u.parts));Object.assign(u,s.sample(u.s,u.lane))}

   }
   const target=s.target
   if(target.site===local)continue
   if(b.units.some(u=>u.hp&&u.s<s.max))continue
   for(const u of b.units){if(u.hp){const n=count(target,u.side);Object.assign(u,{x:target.site.x+(u.side==='X'?-1:1)*(.8+n*.92),z:target.site.z+5+n*6,wait:0,dir:1});delete u.s;delete u.lane}target.units.push(u)}
   blocks.splice(blocks.indexOf(b),1);roads.splice(roads.indexOf(b),1)
  }
  if(clock<next)return;next=clock+24
  const towns=blocks.filter(b=>!b.site.road)
  for(const side of ['X','Z']){
   const other=side==='X'?'Z':'X'
   const reports=districts.map((_,i)=>({region:i,own:0,contacts:0,damaged:0}))
   for(const b of blocks){for(const u of b.units)if(u.hp&&u.side===side){const r=reports[regionAt(u.x,u.z)];if(!r)continue;r.own++;r.damaged+=u.hp<100?1:0;if(b.units.some(v=>v.hp&&v.side===other&&Math.hypot(v.x-u.x,v.z-u.z)<35))r.contacts++}}
   const candidates=[]
   const reserved=b=>roads.filter(r=>r.site.target===b).reduce((n,r)=>n+count(r,side),0)
   for(const target of towns){
    if(target.site===local||count(target,side)+reserved(target)>=4)continue
    const r=reports[target.site.region]
    const sources=towns.filter(b=>b!==target&&b.site!==local&&count(b,side)>(clock<90?1:0))
    sources.sort((a,b)=>Math.hypot(a.site.x-target.site.x,a.site.z-target.site.z)-Math.hypot(b.site.x-target.site.x,b.site.z-target.site.z))
    const source=sources[0];if(!source)continue
    const distance=Math.hypot(source.site.x-target.site.x,source.site.z-target.site.z)
    const mode=r.contacts?'reinforce':r.damaged>r.own*.35?'regroup':r.own<8?'scout':'assemble'
    const contact=target.units.some(u=>u.hp&&u.side===side&&target.units.some(v=>v.hp&&v.side!==side&&Math.hypot(u.x-v.x,u.z-v.z)<35))
    const score=(contact?5:0)+(mode==='reinforce'?(side==='X'?12:10):mode==='scout'?(side==='Z'?11:7):mode==='regroup'?8:5)+Math.max(0,12-r.own)*.3-Math.min(5,distance/12000)+random()*2
    candidates.push({id:mode+':'+towns.indexOf(target),mode,source,target,score})
   }
   candidates.sort((a,b)=>b.score-a.score)
   const options=candidates.slice(0,6);if(!options.length)continue
   const selected=options.find(o=>o.id===choices[side])||options[0];choices[side]=null
   const route=roadPath(selected.source.site,selected.target.site)
   if(route&&roads.filter(r=>r.site.convoy&&count(r,side)).length<6){
    const source=selected.source,target=selected.target
    const u=source.units.find(u=>u.side===side&&u.hp>0)
    if(u){source.units.splice(source.units.indexOf(u),1);Object.assign(u,{s:0,lane:side==='X'?-1.2:1.2,dir:1,...route.sample(0,side==='X'?-1.2:1.2)})
     const site={...route,min:0,border:route.max*.5,road:true,convoy:true,target,name:'Transit '+(++serial)+' · '+target.site.name}
     const b={site,units:[u],visits:0,only:side};blocks.push(b);roads.push(b)
     orders[side]={mode:selected.mode,region:target.site.region,at:clock}
    }
   }
   brain?.ask('faction-'+side,options.map(o=>o.id),{role:side==='X'?'disciplined protective faction':'aggressive mobile faction',reports,options:options.map(o=>({id:o.id,region:o.target.site.region,distance:Math.round(Math.hypot(o.source.site.x-o.target.site.x,o.source.site.z-o.target.site.z))}))},choice=>{if(clock<next+3)choices[side]=choice})
  }
 }
 return {advance,orders}
}
export function guardChoices(id,hp,hasTarget,hasRepair,damagedAlly){
 const options=['hold','cover','scout'];if(hasTarget)options.push('reinforce');if(hasRepair&&damagedAlly)options.push('support');if(hp<350)options.unshift('retreat')
 const best=hp<350?'retreat':hasRepair&&damagedAlly?'support':id===0&&hasTarget?'reinforce':id===1?'hold':id===2?'cover':hasTarget?'reinforce':'scout'
 return {options,best}
}
