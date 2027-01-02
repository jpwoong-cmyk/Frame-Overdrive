import {full,distantHit,mobility} from './integrity.mjs'
import {crossing,interception} from './crossing.mjs'
import {duration} from './operation.mjs'
import {strategy} from './strategy.mjs'
import {highways,walkRoad,roadDrop} from './highways.mjs'
import {locations,districts,regionAt} from './world.mjs'

const opposite=side=>side==='X'?'Z':'X'
export const strength=100
export const streetCapacity=4
export function campaign(random=Math.random,brain=null,strategic=false,operations=false){
 const blocks=locations.map(site=>({site,units:[],visits:0}))
 const regions=districts.map((_,i)=>blocks.filter(b=>b.site.region===i))
 const pick=arr=>arr[Math.floor(random()*arr.length)]
 function shuffle(arr){
  for(let i=arr.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1))
   ;[arr[i],arr[j]]=[arr[j],arr[i]]
  }
  return arr
 }
 // Separate patrols on some streets. On the others, opposing routes can intersect.
 for(const group of regions){
  shuffle(group)
  group[0].only='X'
  group[1].only='Z'
 }
 const roads=highways(shuffle).map(site=>({site,units:[],visits:0}))
 const split=shuffle(roads.slice())
 split.forEach((b,i)=>{if(i<8)b.only=i%2?'X':'Z'})
 for(const side of ['X','Z']){
  let mobile=0
  for(const {site,units,only} of roads){
   if(only&&only!==side)continue
   const dir=units.length?-units[0].dir:random()<.5?-1:1
   const distance=22+random()*275
   const speed=1.9+random()*1.3
   const count=1+Math.floor(random()*(only?3:2))
   for(let j=0;j<count;j++){
    const s=site.border-dir*(distance+5*j),lane=dir*(1.1+j*.65)
    units.push({id:++mobile,side,hp:222,skin:Math.floor(random()*12),s,lane,dir,speed,
     ...site.sample(s,lane),cool:random()*2})
   }
  }
  const streets=blocks.filter(b=>!b.only||b.only===side)
  const slots=shuffle(streets.flatMap(b=>Array(streetCapacity-1).fill(b)))
  const assignments=shuffle([...streets,...slots.slice(0,strength-mobile-streets.length)])
  assignments.forEach(({site,units},index)=>{
   const lane=units.filter(u=>u.side===side).length
   const sign=side==='X'?-1:1
   const u={id:mobile+index+1,side,hp:222,skin:Math.floor(random()*12),x:site.x+sign*(.8+lane*.92),
    z:site.z+sign*(5+lane*7+random()*6),dir:random()<.68?-sign:sign,
    speed:1.4+random()*1.9,wait:random()*5,cool:random()*2}
   units.push(u)
  })
 }
 blocks.push(...roads)
 if(strategic)for(const b of blocks)for(const u of b.units)u.parts=full()
 const command=strategic?strategy(blocks,roads,random,brain):null
 let enemy=null,result=null,elapsed=0
 // The commander is additional to the 100 troops and never enters convoy AI.
 let boss=null,remaining=duration
 const arrival=strategic?120+random()*360:Infinity
 let escort=null,kills=0,serial=1200,clearTime=0
 function credit(u){
  if(!operations||result||u.hp||u.credited||u.side!==enemy)return
  u.credited=true
  kills++
 }
 function wave(site,dt){
  if(!operations||!enemy||result||kills>=50||!site||site.road)return false
  const block=blocks.find(b=>b.site===site)
  if(!block||block.units.some(u=>u.hp&&u.side===enemy)){clearTime=0;return false}
  clearTime+=dt
  if(clearTime<6)return false
  clearTime=0
  const reserved=roads.filter(b=>b.site.target===block).flatMap(b=>b.units).filter(u=>u.hp&&u.side===enemy).length
  const count=Math.min(50-kills,streetCapacity-reserved)
  for(let i=0;i<count;i++){
   block.units.push({id:serial++,side:enemy,hp:222,parts:full(),skin:Math.floor(random()*12),
    x:site.x-3+i*2,z:site.z-27-random()*5,dir:1,speed:2,wait:0,cool:1})
  }
  return count>0
 }
 function spawn(region){
  const block=pick(regions[region]||pick(regions))
  const {site}=block
  boss={site,side:enemy,boss:true,id:101,skin:Math.floor(random()*12),x:site.x,z:site.z-6,
   hp:1450,dir:1,speed:1.8,wait:0,cool:0}
 }
 const tally=(group,region)=>{
  const n={X:0,Z:0}
  for(const street of group)for(const u of street.units)if(u.hp>0&&(region===undefined||regionAt(u.x,u.z)===region))n[u.side]++
  return n
 }
 const alive=tally(blocks)
 function hit(side,region=0){
  if(enemy||result||!['X','Z'].includes(side))return false
  enemy=side
  if(operations){
   const route=pick(districts.map((_,i)=>crossing(roads,region,i)).filter(Boolean))
   escort=interception(route,enemy,full)
   blocks.push(escort)
   spawn(route.to)
  }
  return true
 }
 function landing(region,current,posts=[]){
  if(result||!Number.isInteger(region)||!regions[region])return null
  // Regional landings stay region-only. A live commander takes priority.
  const destination=boss?.hp&&boss.site.region===region&&(boss.site!==current||!alive[enemy])?boss.site:null
  if(destination)return {site:destination,x:destination.x,z:destination.z+35,yaw:0}
  const matches=u=>u.hp&&(!enemy||enemy===u.side)&&regionAt(u.x,u.z)===region
  const posted=b=>posts.some(g=>g.hp&&g.post===b.site.name)
  let options=blocks.filter(b=>!b.site.objective&&(b.units.some(matches)||(!b.site.road&&b.site.region===region&&posted(b))))
  if(operations){
   const towns=options.filter(b=>!b.site.road)
   options=towns.length?towns:regions[region]
  }
  if(!options.length)options=regions[region]
  if(options.length>1)options=options.filter(b=>b.site!==current)
  const stationed=options.filter(b=>posted(b)&&!b.visits)
  if(stationed.length)options=stationed
  const least=Math.min(...options.map(b=>b.visits))
  const next=pick(options.filter(b=>b.visits===least))
  next.visits++
  const site=next.site
  const drop=site.road?roadDrop(pick(next.units.filter(matches)),site,region):{x:site.x,z:site.z+39,yaw:0}
  return {site,...drop}
 }
 // No meshes or projectiles for distant streets. Units share position and HP
 // with the detailed simulation, which takes ownership near the pilot.
 function background(dt,local){
  if(result)return
  if(strategic)remaining=Math.max(0,remaining-dt)
  if(escort?.left)escort.remaining=Math.max(0,escort.remaining-dt)
  elapsed+=dt
  if(elapsed<.25||result)return
  const step=elapsed
  elapsed=0
  command?.advance(step,local)
  for(const {site,units} of blocks){
   if(site===local||site.convoy)continue
   for(const u of units){
    if(!u.hp)continue
    u.cool-=step
    let target=null,range=25
    for(const v of units){
     if(!v.hp||v.side===u.side)continue
     const d=Math.hypot(u.x-v.x,u.z-v.z)
     if(d<range){target=v;range=d}
    }
    if(target){
     if(u.cool<=0&&(!u.parts||u.parts[8])){
      distantHit(target,12+Math.floor(random()*20),random)
      u.cool=1.6+random()*2.4
     }
    }else if(!mobility(u.parts))continue
    else if(site.road){
     const p=walkRoad(u,site,step)
     const f=Math.min(1,step*u.speed/(Math.hypot(p.x-u.x,p.z-u.z)||1))
     u.x+=(p.x-u.x)*f;u.z+=(p.z-u.z)*f
    }else if(u.wait>0)u.wait-=step
    else{
     u.z+=u.dir*u.speed*step*mobility(u.parts)
     if((u.z-site.z)*u.dir>=32){u.dir*=-1;u.wait=random()*4}
    }
   }
  }
 }
 function finish(status){
  if(result)return result
  const ally=enemy&&opposite(enemy)
  result=Object.freeze({status,ally,coins:status==='victory'?alive[ally]:0})
  return result
 }
 function check(hp,reinforcements=0){
  if(result)return result
  alive.X=alive.Z=0
  for(const b of blocks)for(const u of b.units)if(u.hp>0)alive[u.side]++
  if(!hp)return finish('disabled')
  if(enemy&&!alive[opposite(enemy)]&&!reinforcements)return finish('defeat')
  if(remaining<=1e-7)return finish('timeout')
  if(operations&&enemy){
   if(escort.left&&escort.remaining<=0)return finish('escaped')
   if(!escort.left&&!boss.hp&&kills>=50)return finish('victory')
   return null
  }
  if(strategic&&enemy&&!boss&&(duration-remaining>=arrival||alive[enemy]<=30))spawn()
  if(enemy&&!alive[enemy])return boss?.hp?null:finish('victory')
  if(!enemy&&(!alive.X||!alive.Z))return finish('uncommitted')
  return null
 }
 function nearby(p,radius){
  for(const b of roads)for(const u of b.units)if(u.hp&&(p.x-u.x)**2+(p.z-u.z)**2<radius*radius)return b.site
 }
 return {blocks,roads,credit,wave,get kills(){return kills},get escort(){return escort},get boss(){return boss},get remaining(){return remaining},orders:command?.orders,nearby,alive,hit,landing,check,background,abort:()=>finish('withdrawn'),
  regional:i=>tally(blocks,i),get result(){return result},
  get enemy(){return enemy},get ally(){return enemy&&opposite(enemy)}}
}
