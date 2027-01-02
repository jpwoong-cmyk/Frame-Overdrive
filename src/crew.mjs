import {moodOf} from './personality.mjs'
import {validName,inventory} from './recovery.mjs'
import {gameStorage} from './cloud.mjs'
import {saves} from './save-keys.mjs'
import {MathUtils} from 'three'
import {locations} from './world.mjs'
import {companionKit} from './armour.mjs'
import {loadout} from './fittings.mjs'
import {floor,berths,platform} from './layout.mjs'
import {spot} from './navigation.mjs'
import {cycleLength} from './transfer.mjs'
const {clamp}=MathUtils
export const profiles=[
 {type:'Performer',color:'#eba52c',trim:'#974325',speed:2.5,condition:93,likes:{dance:14,train:9,watch:2,inspect:3,slack:6},intro:'Starts a dance wherever there’s room. Often heads over to watch practice.'},
 {type:'Lounger',color:'#46ac91',trim:'#20605b',speed:1.57,condition:72,likes:{slack:14,train:3,read:4,watch:2,inspect:1},intro:'Claims the sofa for a long recharge. Sometimes picks up a manual.'},
 {type:'Reader',color:'#9c83e6',trim:'#474679',speed:1.9,condition:85,likes:{read:14,train:5,study:4,watch:2,slack:2},intro:'Carries a book between quiet spots and browses manuals in the common room.'},
 {type:'Researcher',color:'#44a5eb',trim:'#224c87',speed:2.25,condition:64,likes:{study:14,train:11,inspect:7,watch:1,read:2},intro:'Studies schematics on a tablet and checks equipment between experiments.'}
]
export const verbs={beat:'Keeping time',dance:'Dancing',slack:'Lounging',read:'Reading',study:'Studying',inspect:'Inspecting gear',watch:'Looking around',repair:'Under repair',train:'Practising',fit:'Fitting weapons'}
export const crewKey=saves.crew
export function readCrew(pilot,storage=gameStorage()){
 const key=crewKey(pilot)
 const data=JSON.parse(storage.getItem(key)||'[]')
 if(!Array.isArray(data)||new Set(data.map(a=>a.id)).size!==data.length||data.some(a=>!Number.isInteger(a.id)||!profiles[a.role??a.id]||!Number.isFinite(a.condition)))throw Error('Roster unreadable')
 return data.map(a=>({...a,role:a.role??a.id,id:a.id,condition:clamp(a.condition,1,100),post:locations.some(s=>s.name===a.post)?a.post:null}))
}
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export function createCrew(pilot,storage=gameStorage(),random=Math.random,brain=null){
 const memoryKey=saves.needs(pilot)
 let memory={};try{memory=JSON.parse(storage.getItem(memoryKey)||'{}')||{}}catch{}
 let sinceSave=0
 const roster=readCrew(pilot,storage)
 // The first saved member is the original starter, even while posted.
 const starterLost=!!inventory(pilot,storage).starterLost
 const starterId=roster[0]?.id??Math.floor(random()*profiles.length)
 const actors=[],repair=berths.find(b=>b.kind==='repair')
 const range=berths.find(b=>b.kind==='train')
 const training=()=>actors.find(a=>a.goal===range||a.spot===range)
 const busy=a=>!!a.post||a.goal===repair||a.spot===repair||a.goal===platform||a.spot===platform
 function fit(a){
  if(!actors.includes(a)||busy(a)||!available(platform,a))return false
  send(a,platform);return true
 }
 function release(a){
  if(a&&(a.goal===platform||a.spot===platform))send(a,choose(a))
 }
 const point=b=>spot(b.x,b.z)
 const squash=value=>Math.min(1,Math.max(0,value))
 function save(data){storage.setItem(crewKey(pilot),JSON.stringify(data))}
 function records(){return actors.map(({id,name,role,condition,post,stats,origin,reserve,parts,shell,mood})=>({id,name,role,condition,post,stats,origin,reserve,parts,shell,mood}))}
 function rename(a,name){
  if(!actors.includes(a)||!validName(name))return false
  const rows=records();rows.find(r=>r.id===a.id).name=name;save(rows);a.name=name;return true
 }
 const activeCount=()=>actors.filter(o=>!o.post&&!o.reserve).length
 function store(a,reserve){
  if(!actors.includes(a)||busy(a)||(!reserve&&activeCount()>=4))return false
  const rows=records();rows.find(r=>r.id===a.id).reserve=reserve;save(rows)
  a.reserve=reserve;a.spot=a.goal=a.chat=null;a.activity=0;a.route=[];a.drilling=false
  if(!reserve){a.position.copy(spot(-4.9,2.45));send(a,choose(a))}
  return true
 }
 function assign(a,post){
  if(!actors.includes(a)||(post&&a.condition<=1)||(!a.post&&busy(a))||(post!==null&&!locations.some(s=>s.name===post)))return false
  const rows=records()
  const row=rows.find(row=>row.id===a.id);row.post=post;row.reserve=!post&&activeCount()>=4
  save(rows)
  a.reserve=row.reserve;a.post=post;a.goal=a.spot=null;a.route=[];a.activity=0;a.kind='watch';a.drilling=false;a.shot=0
  if(a.unit)a.unit.visible=!post&&!a.reserve
  if(!post&&!a.reserve){
   const spawn=[[-4.9,2.45],[-4.6,8.88],[-7.35,10.46],[-11.45,1.46]].map(p=>spot(...p))
   a.position.copy(spawn.find(p=>actors.every(o=>o===a||o.post||o.reserve||o.position.distanceTo(p)>2.07))||spawn.at(-1))
   send(a,choose(a))
  }
  return true
 }
 function available(b,actor){return actors.every(other=>other===actor||other.spot!==b&&other.goal!==b)}
 // A cushion is reserved independently of what its occupant decides to do.
 function settle(a,b){
  a.spot=b;a.goal=null
  if(b.seat){
   a.kind=a.needs.energy<18?'slack':['beat','slack','read','study'][a.role]
   if(a.role===1&&a.visits&&random()<.24)a.kind='read'
   a.visits++
   a.wait=(a.role===1?26:17)+random()*9
  }else{
   a.kind=b.kind
   a.wait=b===platform?Infinity:b===range?16:7+10*random()
  }
 }
 let conversation=null
 function socialise(dt){
  const pair=actors.filter(a=>!a.post&&!a.reserve&&!a.goal&&a.spot?.seat&&a.activity===1)
  for(const a of actors)a.chat=null
  if(pair.length!==2){conversation=null;return}
  const [left,right]=pair.sort((a,b)=>a.position.x-b.position.x)
  if(!conversation){
   const lead=left.role===0||right.role===1||left.needs.social>right.needs.social&&right.role!==0
   conversation={time:0,first:lead?left:right}
  }
  conversation.time+=dt
  const t=conversation.time
  if(t>12){conversation={time:0,first:conversation.first===left?right:left};return}
  if(t>6.8)return
  for(const a of pair){
   const other=a===left?right:left
   const time=t-(conversation.first===a?0:1.45)
   if(time<0||time>5.25)continue
   a.chat={with:other.id,side:a===left?1:-1,time}
   a.needs.social=clamp(a.needs.social-dt*4,0,100)
  }
 }
 function choose(a,first=false){
  const temperament=moodOf(a)
  const prefs={...a.profile.likes,slack:a.profile.likes.slack||2}
  for(const kind of Object.keys(temperament.likes))prefs[kind]??=2
  const options=berths.filter(b=>prefs[b.kind]&&available(b,a)&&b!==a.spot)
  const needs=a.needs
  const seat=options.find(b=>b.seat)
  const neighbour=actors.find(o=>o!==a&&!o.post&&o.spot?.seat&&!o.goal)
  if(seat&&!a.spot?.seat&&(first||needs.energy<18||a.away>=42)){a.suggestion=null;return seat}
  const weights=options.map(b=>{
   const rest=b.kind==='slack',stim=['dance','train','study','read','inspect'].includes(b.kind)
   const utility=rest?1+(100-needs.energy)/16:stim?.35+needs.energy/75+needs.boredom/45:1+needs.social/60
   const weight=rest&&neighbour?1+needs.social/14:1
   return prefs[b.kind]*(temperament.likes[b.kind]||1)*(neighbour&&rest?temperament.social:1)*utility*weight*(a.spot?.kind===b.kind?.06:1)/options.filter(c=>b.kind===c.kind).length
  })
  const suggestion=a.suggestion;a.suggestion=null
  if(suggestion&&needs.energy>12){const b=options.find(b=>b.kind===suggestion);if(b)return b}
  const kinds=[...new Set(options.map(b=>b.kind))]
  if(!first&&kinds.length>1)brain?.ask('crew-'+a.id,kinds,{personality:temperament.name+" "+a.profile.type,needs,previous:a.kind,condition:a.condition},choice=>{if(!busy(a))a.suggestion=choice})
  if(first)return options.find(b=>b.kind===Object.keys(prefs)[0])??options.find(b=>b.kind==='read')??options[0]
  let roll=random()*weights.reduce((x,y)=>x+y,0)
  return options.find((b,i)=>(roll-=weights[i])<=0)??options.at(-1)
 }
 function send(a,b){
  if(!b)return
  a.delay=0;a.goal=b;a.route=floor.path(a.position,point(b));a.blocked=0
 }
 function add({id,condition,post=null,role=id,name,stats,origin,reserve=false,parts,shell,mood},arrive){
  const profile=profiles[role]
  const stored=memory[id]||{},needs=Object.fromEntries(['energy','boredom','social'].map((k,i)=>[k,Number.isFinite(stored[k])?clamp(stored[k],0,100):[80,40,40][i]]))
  const a={id,role,name,shell,mood,profile,stats,origin,reserve,parts,post,needs,armour:companionKit(pilot,id,profile,storage),gear:loadout(pilot,id,storage),condition,position:spot(-4.98,2.92),yaw:0,phase:random()*24,cycle:0,walkWeight:0,activity:0,kind:'watch',
   visits:0,away:0,chat:null,goal:null,spot:null,route:[],wait:0,blocked:0,service:0}
  const b=post||reserve?null:choose(a,true)
  actors.push(a)
  if(post||reserve)return a
  if(arrive){
   const spawn=[[-4.9,2.45],[-4.6,8.88],[-7.35,10.46],[-11.45,1.46]].map(p=>spot(...p))
   a.position.copy(spawn.find(p=>actors.every(o=>o===a||o.post||o.reserve||o.position.distanceTo(p)>2.07))||spawn.at(-1))
   send(a,b)
  }else{a.position.copy(point(b));settle(a,b);a.yaw=b.yaw;a.activity=1}
  return a
 }
 roster.forEach(r=>add(r,false))
 function recruit(id){
  if(starterLost||id!==starterId||actors.length||readCrew(pilot,storage).length)return
  const r={id,condition:100,post:null}
  companionKit(pilot,id,profiles[id],storage).save(Array(13).fill(1))
  loadout(pilot,id,storage).save({})
  save([r]);return add(r,true)
 }
 const servicing=()=>actors.find(a=>a.goal===repair||a.spot===repair&&a.condition<100)
 function request(id){
  const a=actors.find(v=>v.id===id)
  if(!a||a.reserve||busy(a)||servicing()||a.condition>=100||!available(repair,a))return false
  send(a,repair);a.service=0;return true
 }
 function advance(dt,player){
  sinceSave+=dt
  if(sinceSave>=15){sinceSave=0;try{storage.setItem(memoryKey,JSON.stringify(Object.fromEntries(actors.map(a=>[a.id,a.needs]))))}catch{}}
  for(const a of actors){
   if(a.post||a.reserve)continue
   const profile=a.profile
   a.phase+=dt
   const seated=a.spot?.seat&&!a.goal
   a.away=seated?0:a.away+dt
   const n=a.needs,rest=seated,active=!a.goal&&['train','dance','study','read','inspect','beat'].includes(a.kind)
   n.energy=clamp(n.energy+dt*(rest?1.8:active?-.95:-.35),0,100)
   n.boredom=clamp(n.boredom+dt*(active?-1.8:.8),0,100)
   n.social=clamp(n.social+dt*(a.kind==='dance'||a.kind==='watch'?-.9:.35),0,100)
   const from=a.position.clone()
   if(a.goal){
    a.activity=squash(a.activity-dt*(a.kind==='repair'?.78:a.spot?.seat?1.12:2.6))
    if(!a.activity){
     a.spot=null
     const dst=a.route[0]||point(a.goal)
     const v=dst.clone().sub(a.position),d=v.length()
     if(d<=.058){
      a.route.shift();a.delay=0
      if(!a.route.length){
       a.position.copy(dst)
       settle(a,a.goal)
      }
     }else{
      v.normalize()
      const speed=profile.speed*dt
      // A crowd in a narrow doorway yields to the longest waiting unit.
      a.delay+=dt
      const yieldTime=a.delay>3&&actors.every(o=>o===a||!o.goal||o.delay<a.delay||o.delay===a.delay&&o.id>a.id)
      // Yield to crew on a collision course. A blocked unit finds a side step.
      for(const other of [...actors,player]){
       if(other===a||!other||other.post||other.reserve)continue
       const away=a.position.clone().sub(other.position),gap=away.length()
       if(gap>2.35||gap<.001)continue
       away.normalize()
       if(!yieldTime&&away.dot(v)<0&&d>1.1){
        const lateral=spot(-v.z,v.x)
        const side=away.dot(lateral)<-.12?-1:1
        v.addScaledVector(lateral,side*1.4*squash((2.35-gap)/.86)).normalize()
       }
      }
      const angle=delta(a.yaw,Math.atan2(v.x,v.z));a.yaw+=clamp(angle,-dt*5.6,dt*5.6)
      if(Math.abs(angle)<1.04){
       const q=a.position.clone().addScaledVector(v,Math.min(d,speed))
       const free=yieldTime||actors.every(o=>o===a||o.post||o.reserve||o.position.distanceTo(q)>1.48||o.position.distanceTo(q)>o.position.distanceTo(a.position))
       if(free&&floor.legal(q)&&floor.clear(a.position,q))a.position.copy(q)
       else a.blocked+=dt
      }
      if(a.blocked>.28&&yieldTime){a.route=floor.path(a.position,point(a.goal));a.blocked=0}
      else if(a.blocked>1.45){
       const p=a.position.clone(),dir=spot(-v.z,v.x)
       const safe=[1,-1,1.5,-1.5].map(k=>p.clone().addScaledVector(dir,k*1.8)).find(q=>floor.legal(q)&&floor.clear(p,q)&&actors.every(o=>o===a||o.post||o.reserve||o.position.distanceTo(q)>1.58))
       if(safe)a.route=[safe,...floor.path(safe,point(a.goal))]
       else a.route=floor.path(p,point(a.goal))
       a.blocked=0
      }
     }
    }
   }else if(a.spot){
    const turn=delta(a.yaw,a.spot.yaw);a.yaw+=clamp(turn,-dt*4.9,dt*4.9)
    if(Math.abs(turn)<.28)a.activity=squash(a.activity+dt*(a.kind==='repair'?.69:a.spot.seat?.95:2.2))
    if(a.spot===repair&&a.condition<100){
     if(a.activity===1)a.service=squash(a.service+dt/6)
     if(a.service>=1){
      const data=records();const repaired=data.find(b=>b.id===a.id);repaired.condition=100;delete repaired.parts
      try{save(data);a.parts=null;a.condition=100;a.failed=false;a.wait=.85;a.service=0}catch{a.service=0;a.wait=.1;send(a,choose(a));a.failed=true}
     }
    }else if(a.condition>1&&(a.wait-=dt)<=0)send(a,choose(a))
   }
   const dist=a.position.distanceTo(from)
   a.cycle+=dist/cycleLength
   a.walkWeight=clamp(a.walkWeight+(dist>.0001?1:-1)*dt*6,0,1)
  }
  socialise(dt)
 }
 return {pilot,storage,actors,starterId,starterLost,rename,store,activeCount,addRecovered:r=>add(r,false),assign,advance,recruit,request,servicing,fit,release,training,busy}
}
