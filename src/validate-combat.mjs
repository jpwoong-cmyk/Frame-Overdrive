import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {fitOpponent} from './equipment.mjs'
import {rest,solve} from './kinematics.mjs'
import {drive,profiles,launch,stepShots,magazines,firstHit} from './range.mjs'
import {fighter,damage,registerHit,maxHP,hitZones,createRival} from './combat.mjs'

function rig(load,kit=2){
 const model=new Group(),gear=fitOpponent(model,load,Array(13).fill(kit),rest)
 function pose(mode,phase,effects,state){
  const result=solve(mode,phase,effects,state)
  state.joints=result.p
  gear.update(result.matrices,0,result.recoil,result.air,mode==='run'?.7:0,state.flashes)
  return state.joints.Hips.y
 }
 return {model,gear,pose}
}
const slots={cap:['rockets','rotary'],temple:['lumen01','lance01','breach01','scatterjaw01','arc01','furnace01','needle01','jackal01'],shoulderR:['tube','salvo'],armR:['rattle','pulse','twin'],core:['reactor','impact']}
assert.deepEqual(Object.keys(profiles).sort(),Object.keys(damage).sort())
for(const [key,ids] of Object.entries(slots))for(const id of ids){
 const player=fighter(0,0),enemy=fighter(0,key==='temple'?9:15)
 const shooter=rig({[key]:id},1)
 const target=rig({})
 target.model.position.copy(enemy.position)
 target.model.rotation.y=Math.PI
 target.pose('idle',0,{},enemy)
 target.model.updateMatrixWorld()
 hitZones(enemy,target.model)
 player.brace=1
 shooter.pose('idle',0,{},player)
 shooter.model.updateMatrixWorld()
 const shots=[],m=magazines(shooter.gear.mounts())[0]
 launch(m,0,enemy.boxes[1].position,s=>shots.push(s))
 for(let i=0;i<100;i++)stepShots(shots,1/60,enemy.boxes,()=>{},(shot,part)=>{
  if(part)registerHit(player,enemy,shot)
 })
 const row=player.ledger.get(m.key)
 assert(row&&row.hits>0,id)
 assert.equal(maxHP-enemy.hp,damage[id]*row.hits)
 assert.equal(player.hp,maxHP)
 console.log(id,row.hits,'contacts,',row.total,'HP')
}
const a=fighter(0,0),b=fighter(0,0)
b.hp=6
assert.equal(registerHit(a,b,{id:'tube',key:'shoulderR'}),6)
assert.equal(b.hp,0)
assert.equal(registerHit(b,a,{id:'tube',key:'shoulderR'}),0)
assert.equal(registerHit(a,b,{id:'tube',key:'shoulderR'}),0)
assert.equal(a.ledger.get('shoulderR').total,6)

const hero=fighter(0,11),player=rig({})
player.model.position.copy(hero.position);player.model.updateMatrixWorld()
const opponent=rig({armR:'rattle',shoulderL:'salvo'})
const rival=createRival(opponent)
const shots=[]
let traveled=0
for(let i=0;i<60*60&&hero.hp;i++){
 const dt=1/60
 player.pose('idle',i%60/60,{},hero)
 hitZones(hero,player.model)
 const before=rival.bot.position.clone()
 rival.step(hero,dt,true,s=>shots.push(s))
 traveled+=before.distanceTo(rival.bot.position)
 assert(Math.max(Math.abs(rival.bot.position.x),Math.abs(rival.bot.position.z))<=22)
 stepShots(shots,dt,hero.boxes,()=>{},(s,t)=>{if(t)registerHit(rival.bot,hero,s)})
}
assert(traveled>10)
assert.equal(hero.hp,0)
assert.equal(rival.bot.hp,maxHP)
assert.equal(rival.bot.ledger.size,2)
console.log('Stationary player defeated at',rival.bot.time.toFixed(2),'s. Travel',traveled.toFixed(2))
const next=createRival(opponent)
const start=next.bot.position.clone()
for(let i=0;i<250;i++)next.step(hero,1/30,false,()=>assert.fail('Stationary bot fired'))
assert.equal(next.bot.hp,maxHP)
assert(next.bot.position.equals(start))
player.pose('jump',.48,{},hero)
hitZones(hero,player.model)
assert(!firstHit(new Vector3(0,1,0),new Vector3(0,1,20),hero.boxes))
console.log('Passed KO, reset, no return fire in stationary mode and jumping over a shot.')

// Check actual movement and posed joints together. A connected skeleton alone
// won't catch a forward-facing character that slides sideways on the floor.
const up=new Vector3(0,1,0)
const forward=yaw=>new Vector3(Math.sin(yaw),0,Math.cos(yaw))
for(const sprint of [false,true])for(const firing of [false,true])for(let n=0;n<16;n++){
 const camera=2.94,dir=forward(camera+n*Math.PI/8),state=fighter(0,0)
 let min=Infinity,max=-Infinity
 for(let i=0;i<72;i++){
  state.time+=1/60
  const {mode,phase}=drive(state,1/60,dir,sprint,false,0,22,camera,firing)
  state.brace=Number(firing)
  const {p,matrices}=solve(mode,phase,{right:true},state)
  for(const side of ['.L','.R']){
   for(const [a,b] of [['Thigh','Shin'],['Shin','Foot'],['UpperArm','Forearm'],['Forearm','Hand']]){
    assert(rest[b+side].clone().applyMatrix4(matrices[a+side]).distanceTo(p[b+side])<1e-6,a+' detached')
   }
  }
  if(i<24)continue
  assert(forward(state.heading).dot(dir)>.999,'legs not facing travel')
  assert(forward(state.facing).dot(firing?forward(camera):dir)>.999,'torso facing error')
  if(firing){
   const barrel=p['Hand.R'].clone().sub(p['Forearm.R']).normalize().applyAxisAngle(up,state.heading)
   assert(barrel.dot(forward(camera))>.96,'weapon off aim')
  }
  const stride=p['Foot.L'].clone().sub(p.Hips).applyAxisAngle(up,state.heading).dot(dir)
  min=Math.min(min,stride);max=Math.max(max,stride)
 }
 assert(max-min>.74,'shortened stride in direction '+n)
}
console.log('Passed full player strides and independent weapon aim in 16 directions, walking and sprinting.')

function reverse(hz){
 const state=fighter(0,0),aim=Math.PI
 let heading=aim
 for(let i=0;i<hz*2;i++){
  state.time+=1/hz
  const dir=new Vector3(i<hz?1:-1,0,0)
  drive(state,1/hz,dir,true,false,1,22,aim,true)
  assert(forward(state.heading).angleTo(forward(heading))<=18/hz+1e-6,'abrupt pivot')
  assert(forward(state.facing).dot(forward(aim))>.999,'aim drift on reversal')
  heading=state.heading
 }
 assert(forward(heading).x<-.999)
 for(let i=0;i<hz;i++){
  state.time+=1/hz
  drive(state,1/hz,new Vector3(),false,false,0,22,aim,false)
 }
 assert(forward(state.heading).dot(forward(aim))>.999,'idle facing')
 return state.position
}
const reference=reverse(60)
for(const hz of [20,30,120])assert(reverse(hz).distanceTo(reference)<.12)
const jumper=fighter(0,0)
let peak=0
for(let i=0;i<80;i++){
 jumper.time+=1/60
 const move=drive(jumper,1/60,new Vector3(1,0,0),true,i===3,0,22,Math.PI,true)
 const pose=solve(move.mode,move.phase,{jump:1},jumper)
 peak=Math.max(peak,pose.p['Foot.L'].y)
}
assert(peak>3&&jumper.jump===null,'boosted jump while turning')
console.log('Passed reversal, braking, idle, jump and aim stability at 20–120 Hz.')
