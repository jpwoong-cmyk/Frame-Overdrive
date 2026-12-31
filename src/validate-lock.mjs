import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3 as V} from 'three'
import {arenaCamera} from './arena-camera.mjs'
import {rangeInput} from './controls.mjs'
import {fighter} from './combat.mjs'
import {advanceDash,startDash} from './dash.mjs'

const camera=new PerspectiveCamera(58,1,.09,100)
const view=arenaCamera(camera)
const forward=()=>camera.getWorldDirection(new V())
const player=fighter(0,11),bot=fighter(1.85,-5)
function frame(dt,height=1.36){
 view.update(player.position,bot.position,height,camera.aspect,dt)
 assert(Math.max(Math.abs(camera.position.x),Math.abs(camera.position.z))<=31.4)
 if(view.locked){
  const chest=bot.position.clone().add(new V(0,1.9,0))
  assert(forward().dot(chest.sub(camera.position).normalize())>1-1e-9,'target left crosshair')
 }
}
for(const hz of [20,60,144])for(const aspect of [.46,1.6]){
 camera.aspect=aspect
 const dt=1/hz
 Object.assign(player,fighter(0,11),{dash:null})
 Object.assign(bot,fighter(1.85,-5),{dash:null})
 view.reset()
 view.turn(Math.PI,-.5)
 frame(dt)
 view.locked=true
 frame(dt)
 const dir=forward()
 view.turn(1,.2)
 frame(dt)
 assert(dir.distanceTo(forward())<1e-8,'mouse moved locked view')
 startDash(player,new V(-1,0,0))
 startDash(bot,new V(1,0,0))
 for(let i=0;i<hz*.3;i++){
  advanceDash(player,dt);advanceDash(bot,dt)
  frame(dt,1.36+2.25*Math.sin(i*dt*10))
 }
 // Pass right by the stationary opponent and wrap the camera yaw.
 for(let i=0;i<=hz;i++){
  player.position.copy(bot.position).add(new V(.01,0,4-8*i/hz))
  frame(dt)
 }
 for(const side of [-1,1]){
  player.position.set(22*side,0,-22)
  bot.position.set(21*side,0,-17)
  for(let i=0;i<hz/2;i++)frame(dt)
  const eye=camera.position.clone(),aim=forward()
  view.locked=false
  frame(dt)
  assert(camera.position.distanceTo(eye)<1e-7,'position snapped on release')
  assert(forward().distanceTo(aim)<1e-7,'sight jumped on release')
  view.turn(.45,.1)
  frame(dt)
  assert(forward().distanceTo(aim)>.2,'free aim did not resume')
  view.locked=true
 }
}
view.reset()
assert(!view.locked)
console.log('Passed rival tracking, opposing dashes, jumps, close passes, wall bounds and free aim at 20–144 Hz.')

globalThis.document=new EventTarget()
globalThis.window=new EventTarget()
const nodes={}
document.getElementById=id=>nodes[id]??={style:{}}
document.querySelectorAll=()=>[]
let active=true,changes=0
const cycles=[]
rangeInput({active:()=>active,toggleLock(){changes++;view.locked=!view.locked},cycle:dir=>cycles.push(dir)})
const key=(code,down=true,options={})=>window.dispatchEvent(Object.assign(new Event(down?'keydown':'keyup'),{code,...options}))
key('KeyQ');key('KeyQ',true,{repeat:true});key('KeyQ')
assert(view.locked&&changes===1&&cycles.length===0)
key('KeyQ',false);key('KeyQ');key('KeyQ',false)
assert(!view.locked&&changes===2)
key('KeyE');key('KeyE',false);key('KeyE',true,{shiftKey:true})
assert.deepEqual(cycles,[1,-1])
nodes.results.open=true
key('KeyQ');key('KeyQ',false)
nodes.results.open=false;active=false
key('KeyQ')
assert.equal(changes,2)
console.log('Passed one toggle per Q press, E / Shift+E, paused and inactive inputs.')
