import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {floatingDamage} from './floating-damage.mjs'
import {fighter,registerHit} from './combat.mjs'
globalThis.matchMedia=()=>({matches:false})
const children=new Set()
globalThis.document={createElement(){return {style:{},dataset:{},remove(){children.delete(this)}}}}
const numbers=floatingDamage({appendChild:n=>children.add(n),replaceChildren:()=>children.clear()})
const camera=new PerspectiveCamera(55,1,.1,100)
const anchor={position:new Vector3(0,0,-9),radius:.7}
const a=fighter(0,0),b=fighter(0,1)
function fire(n){
 for(let i=0;i<n;i++)numbers.add(anchor,registerHit(a,b,{id:'twin',key:'armR'}))
}
fire(4)
numbers.update(camera,.016,960,640)
const [first]=children
assert.equal(first.textContent,'40')
assert.equal(first.hidden,false)
const pos=first.style.transform
numbers.update(camera,.1,960,640)
assert.notEqual(first.style.transform,pos)
for(let i=0;i<20;i++){
 fire(1);numbers.update(camera,.075,960,640)
 assert(children.size<=6)
}
assert.equal(b.hp,760)
for(let i=0;i<14;i++)numbers.update(camera,.1,960,640)
assert.equal(children.size,0)
b.hp=3
numbers.add(anchor,registerHit(a,b,{id:'tube',key:'armR'}),true)
numbers.update(camera,.01,960,640)
assert.equal([...children][0].textContent,'−3')
anchor.position.z=9
numbers.update(camera,.01,960,640)
assert.equal([...children][0].hidden,true)
numbers.clear()
assert.equal(children.size,0)
console.log('Passed simultaneous hits, rising numbers, rapid-fire stacks, expiry, KO cap, off-camera hiding and reset.')

import {mouseLook} from './mouse-look.mjs'
globalThis.window=new EventTarget()
globalThis.document=new EventTarget()
const view=new EventTarget(),deltas=[]
const input={held:new Map(),release(){this.held.clear()},tap(){this.fired=true}}
const look=mouseLook(view,{setAttribute(){}},input,()=>true,(x,y)=>deltas.push([x,y]))
const send=(target,type,data={})=>target.dispatchEvent(Object.assign(new Event(type),data))
view.requestPointerLock=()=>{document.pointerLockElement=view}
document.exitPointerLock=()=>{
 document.pointerLockElement=null
 send(document,'pointerlockchange')
}
look.capture({pointerType:'touch'})
assert.equal(look.enabled(),false)
look.capture({pointerType:'mouse'})
send(document,'mousemove',{movementX:-200,movementY:-50})
assert.equal(deltas.length,0)
send(document,'pointerlockchange')
send(document,'mousemove',{movementX:21,movementY:-4,buttons:0})
assert.deepEqual(deltas,[[21,-4]])
assert.equal(input.held.size,0)
send(view,'mousedown',{button:0})
assert.ok(input.fired)
assert.equal(input.held.get('mouse'),'fire')
document.exitPointerLock()
assert.equal(input.held.size,0)
assert.equal(look.enabled(),false)
send(window,'keydown',{code:'KeyM'})
send(document,'pointerlockchange')
assert.equal(look.enabled(),true)
send(window,'blur')
assert.equal(document.pointerLockElement,null)
assert.equal(look.enabled(),false)
console.log('Passed touch entry, recenter guard, button-free look, firing, release, recapture and blur.')
