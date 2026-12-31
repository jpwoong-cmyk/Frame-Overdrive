import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {fitOpponent} from './equipment.mjs'
import {rest,solve} from './kinematics.mjs'
import {profiles,launch,stepShots,magazines,firstHit} from './range.mjs'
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
const slots={cap:['rockets','rotary'],templeL:['laser','scatter','ion','auto'],shoulderR:['tube','salvo'],armR:['rattle','pulse','twin'],core:['reactor','impact']}
assert.deepEqual(Object.keys(profiles).sort(),Object.keys(damage).sort())
for(const [key,ids] of Object.entries(slots))for(const id of ids){
 const player=fighter(0,0),enemy=fighter(0,15)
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
 const row=player.ledger.get(key)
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

for(const mode of ['walk','run'])for(let f=0;f<90;f++)for(let n=0;n<16;n++){
 const a=n*Math.PI/8
 const {p,matrices}=solve(mode,f/90,{}, {stepSide:Math.sin(a),stepForward:Math.cos(a),brace:.8,recoil:.4})
 for(const side of ['.L','.R']){
  const point=rest['Shin'+side].clone().applyMatrix4(matrices['Thigh'+side])
  assert(point.distanceTo(p['Shin'+side])<1e-6,'disconnected knee')
 }
}
console.log('Passed walking and sprinting in 16 directions while firing.')
