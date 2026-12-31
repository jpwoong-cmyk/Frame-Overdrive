import assert from 'node:assert/strict'
import {Group,Vector3 as V} from 'three'
import {rangeInput} from './controls.mjs'
import {createRival,fighter,registerHit} from './combat.mjs'
import {drive,stepShots,launch,magazines} from './range.mjs'
import {dashDistance,dashCooldown,dashing,protectedByDash,recovery,startDash} from './dash.mjs'
import {rest,solve} from './kinematics.mjs'
import {fitOpponent} from './equipment.mjs'

// Exercise the same key handlers that feed the arena, including taps that
// start and end between frames.
globalThis.window=new EventTarget()
globalThis.document=new EventTarget()
const nodes={}
document.getElementById=id=>nodes[id]??={style:{}}
document.querySelectorAll=()=>[]
let active=true
const input=rangeInput({active:()=>active})
function key(code,t,down=true,repeat=false){
 const e=Object.assign(new Event(down?'keydown':'keyup'),{code,repeat})
 Object.defineProperty(e,'timeStamp',{value:t})
 window.dispatchEvent(e)
}
const tap=(k,t)=>{key(k,t);key(k,t+5,false)}
for(const [k,dir] of Object.entries({KeyW:[0,1],KeyS:[0,-1],KeyA:[-1,0],KeyD:[1,0]})){
 input.release()
 key(k,0);key(k,30,true,true)
 assert.equal(input.read().dash,null)
 key(k,40,false)
 tap(k,300)
 assert.equal(input.read().dash,null)
 tap(k,510)
 assert.deepEqual(input.read().dash,dir)
 assert.equal(input.read().dash,null)
}
tap('KeyW',600);tap('KeyA',650)
assert.equal(input.read().dash,null)
window.dispatchEvent(new Event('blur'))
tap('KeyA',700)
assert.equal(input.read().dash,null)
input.release()
active=false
tap('KeyD',800);tap('KeyD',870)
active=true
assert.equal(input.read().dash,null)
nodes.dash.onclick({detail:0})
assert.deepEqual(input.read().dash,[0,1])
console.log('Passed WASD pairs, single taps, key repeat, mixed keys, blur, inactive arena and button fallback.')

const right=new V(1,0,0)
const tick=(s,dt,aim=0)=>{s.time+=dt;return drive(s,dt,new V(),false,false,0,22,aim,true)}
for(const hz of [10,20,30,60,120,144]){
 for(const dir of [right,new V(-1,0,0),new V(0,0,1),new V(0,0,-1),new V(1,0,1)]){
  const s=fighter(0,0)
  assert(startDash(s,dir))
  assert(!startDash(s,right))
  for(let i=0;i<hz;i++)tick(s,1/hz,i*.02)
  assert(s.position.distanceTo(dir.clone().setLength(dashDistance))<1e-6,'range or direction changed')
  assert(!dashing(s)&&!protectedByDash(s)&&recovery(s)>0)
  assert(!startDash(s,right))
  tick(s,dashCooldown-1)
  assert(startDash(s,right))
 }
}
const wall=fighter(21,0)
assert(startDash(wall,new V(1,0,1)))
for(let i=0;i<30;i++)tick(wall,1/60)
assert(wall.position.distanceTo(new V(22,0,1))<1e-6)
wall.time=3
assert(!startDash(wall,right))
assert.equal(recovery(wall),0)
wall.jump=.4
assert(!startDash(wall,right.clone().negate()))
console.log('Passed 10–144 Hz dash range, direction, cooldown, walls and midair lockout.')

// Hit a point on the robot with the actual beam path on each side of the window.
const attacker=fighter(0,0),victim=fighter(0,10)
const mount=magazines([{key:'templeL',id:'laser',mesh:new Group()}])[0]
function beam(){
 const shots=[]
 const center=victim.position.clone().add(new V(0,2,0))
 launch(mount,0,center,s=>shots.push(s))
 let contact=false
 stepShots(shots,.01,[{position:center,radius:.6}],()=>{},(s,zone)=>{
  assert(zone);contact=true;registerHit(attacker,victim,s)
 })
 assert(contact)
}
startDash(victim,right)
tick(victim,.1);tick(victim,.039)
beam()
assert.equal(victim.hp,1000)
assert.equal(attacker.ledger.size,0)
assert.equal(victim.blinkAge,undefined)
tick(victim,.002)
assert(dashing(victim)&&!protectedByDash(victim))
beam()
assert.equal(victim.hp,992)
assert.equal(attacker.ledger.get('templeL').hits,1)
console.log('Laser blocked at 139 ms, landed at 141 ms. Protected contacts leave HP, hit reactions and ledger untouched.')

function opponent(){
 const model=new Group()
 const gear=fitOpponent(model,{armR:'rattle',shoulderL:'salvo'},Array(13).fill(2),rest)
 return createRival({model,gear,pose(mode,t,effects,state){
  const result=solve(mode,t,effects,state)
  state.joints=result.p
  gear.update(result.matrices,0,result.recoil,result.air,false,state.flashes)
  return result.p.Hips.y
 }})
}
const player=fighter(0,11)
player.boxes[1]={position:new V(0,2,11)}
const rival=opponent()
const advance=(r,n,live=true)=>{for(let i=0;i<n;i++)r.step(player,.01,live,()=>{})}
rival.threatened()
advance(rival,15)
assert(!dashing(rival.bot))
advance(rival,6)
assert(protectedByDash(rival.bot))
assert.equal(registerHit(player,rival.bot,{id:'laser',key:'cap'}),0)
const first=rival.bot.dash
advance(rival,30)
assert(Math.abs(rival.bot.position.x-1.85)>4)
rival.threatened()
advance(rival,30)
assert.equal(rival.bot.dash,first)
const stationary=opponent()
stationary.threatened()
advance(stationary,450,false)
assert.equal(stationary.bot.dash,undefined)
const patrol=opponent()
advance(patrol,335)
assert(patrol.bot.dash)
console.log('Passed rival reaction delay, lateral dodge, immunity, cooldown, independent boost and stationary practice.')
