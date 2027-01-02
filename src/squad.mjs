import {distantHit,full,mobility,working} from './integrity.mjs'
import {profiles} from './range.mjs'

export const technician=g=>Object.values(g.gear).includes('technician01')
export function orderSquad(posts,selection,order,site,troops){
 const group=posts.filter(g=>g.slot&&g.hp&&(selection===1||selection===g.slot+1))
 for(const g of group){
  g.order=order==='rush'&&technician(g)?'repair':order
  const bot=troops.find(b=>b.guard===g)
  if(g.order==='hold'){
   g.station=g.station||site
   if(bot)g.anchor=bot.position.clone()
   g.detached=!g.station&&!!g.anchor
  }else{
   if(g.order!=='rush')g.station=null
   g.detached=false;g.anchor=null
  }
  if(bot)bot.anchor.copy(bot.position)
 }
 return group
}
// Distant posts and rush teams exchange fire on the campaign clock. Only
// the current location needs meshes. Never count player units in the OD pool.
export function reserves(posts,mission,random,saveGuard,notice){
 let elapsed=0
 return (dt,site)=>{
  elapsed+=dt
  if(elapsed<2||!mission.enemy)return false
  elapsed=0
  let changed=false
  const foes=b=>b?.units.filter(u=>u.hp&&u.side===mission.enemy)||[]
  for(const g of posts){
   if(!g.hp||g.detached)continue
   if(g.slot&&g.order!=='rush'&&g.order!=='hold')continue
   let block=mission.blocks.find(b=>g.slot?b.site===(g.station||site):b.site.name===g.post)
   if(g.slot&&g.order==='rush'&&!foes(block).length&&mobility(g.parts)){
    const options=mission.blocks.filter(b=>foes(b).length)
    const destination=options[Math.floor(random()*options.length)]
    if(!destination)continue
    const wasLocal=!g.station||g.station===site
    block=destination;g.station=block.site
    if(wasLocal||g.station===site)changed=true
    continue
   }
   if(!block||block.site===site)continue
   const target=foes(block)[0]
   if(!target)continue
   g.parts??=full().map(()=>g.condition||100)
   const weapons=Object.entries(g.gear).map(([key,id])=>({key,id,spec:profiles[id]}))
   const bot={parts:g.parts,guard:g,max:1000,arms:weapons,hp:g.hp}
   const guns=weapons.filter(m=>m.spec&&!['guard','repair'].includes(m.spec.kind)&&working(bot,m))
   if(guns.length)distantHit(target,Math.round((g.stats?.power||100)*.3),random)
   if(!target.hp)mission.credit?.(target)
   if(target.hp&&target.parts?.[8]){
    distantHit(bot,15+Math.floor(random()*21),random)
    g.hp=bot.hp;saveGuard(g)
    if(!g.hp)notice(g.name+(g.slot||g.parts[4]?' disabled · Returning to HQ':' destroyed at '+block.site.name))
   }
  }
  return changed
 }
}
