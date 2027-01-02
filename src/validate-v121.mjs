import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {initialSave,validSave} from './cloud-data.mjs'
import {verifyEconomy,marketKey} from './economy.mjs'
import {tuning} from './exchange.mjs'
import {rollDrop,stash,stock} from './hunt.mjs'
import {sortie,bootLoad} from './patrols.mjs'
import {lightRig,npcGear} from './field-rig.mjs'
import {streetCapacity} from './mission.mjs'
import {portrait} from './orientation.mjs'
const noop=()=>{}
globalThis.matchMedia=()=>({matches:false})
test('vertical and square play areas block entry until landscape',()=>{
 globalThis.window={innerWidth:390,innerHeight:844}
 assert(portrait())
 window.innerHeight=390
 assert(portrait())
 window.innerWidth=844
 assert(!portrait())
 delete globalThis.window
})
function field(saveBag){
 const player=lightRig(bootLoad),scene=new T.Scene()
 const geometry=new T.BoxGeometry(.3,.4,.5)
 geometry.computeBoundingBox()
 player.plates=Array(14).fill({geometry})
 const bag=[]
 const victim=new T.BoxGeometry(.8,.35,.7)
 victim.computeBoundingBox()
 const npc=Array.from({length:streetCapacity*2},(_,i)=>({...lightRig(npcGear[i%4]),plates:Array(14).fill({geometry:victim})}))
 const sim=sortie({scene,player,npc,
  notice:noop,number:noop,sound:noop,bag,saveBag:()=>saveBag(bag),strategic:true,operations:true,seed:1})
 function step(fire=false){
  const t=sim.target,p=sim.me.position,wish=new T.Vector3()
  if(fire&&t&&t.position.distanceTo(p)>20)wish.copy(t.position).sub(p).setY(0).normalize()
  const yaw=t?Math.atan2(t.position.x-p.x,t.position.z-p.z):Math.PI
  sim.advance(1/24,{wish,yaw,slope:0,fire,run:true,jump:false,aim:()=>t?.boxes[1]?.position.clone()||new T.Vector3()})
 }
 function place(drop,x){
  const root=new T.Group(),piece=new T.Group()
  root.position.copy(sim.me.position);root.position.x+=x
  root.add(piece);scene.add(root)
  const item={...drop,drop,position:root.position,root,piece,until:100}
  sim.loot.push(item)
  return item
 }
 return {sim,bag,place,step,victim}
}
test('automatic and manual armour recovery use the same persistent stash, weapons remain manual',()=>{
 const id='Pilot',d=initialSave(id),before={...d}
 const store={getItem:k=>d[k]??null},key=stash(id,store)
 const {sim,bag,place,step}=field(items=>{d[key]=JSON.stringify(items);return true})
 const plate=place(rollDrop(()=>.5),3),other=place(rollDrop(()=>.63),4.5)
 const weapon=place(rollDrop(()=>.71),2)
 weapon.piece.material={dispose:noop}
 step();step()
 assert.deepEqual(bag,[plate.drop])
 assert.deepEqual(sim.loot,[other,weapon])
 weapon.position.x+=10
 sim.collect()
 assert.deepEqual(bag,[other.drop,plate.drop])
 assert.deepEqual(stock(id,store).items,bag)
 assert(validSave(id,d)&&verifyEconomy(id,before,d,null))
 const state={slots:{['pilot.'+plate.id]:plate.drop.serial},bought:[]}
 d[marketKey(id)]=JSON.stringify(state)
 assert(validSave(id,d))
 assert(tuning(id,'pilot',store).protection>0)
 assert.equal(tuning(id,1,store).protection,0)
})
test('failed automatic save leaves the plate available for a single manual retry',()=>{
 let calls=0
 const {sim,bag,place,step}=field(()=>++calls>1)
 const item=place(rollDrop(()=>.52),1)
 step();step();step()
 assert.equal(calls,1);assert.equal(bag.length,0);assert.equal(sim.loot[0],item)
 sim.collect();step()
 assert.equal(sim.loot.length,0);assert.deepEqual(bag,[item.drop])
})
test('actual patrol drops can produce a rotating, centred armour part',()=>{
 const {sim,step,victim}=field(()=>true)
 sim.travel(1)
 for(let i=0;i<24*75&&!sim.loot.some(t=>t.kind==='armour');i++)step(true)
 const t=sim.loot.find(t=>t.kind==='armour')
 assert(t?.piece.isGroup)
 assert(t.piece.children[0].isMesh)
 assert.equal(t.piece.children[0].geometry,victim)
 assert.match(t.id,/^plate-([1-9]|1[0-3])$/)
 assert(t.drop.serial)
 assert.match(t.drop.source,/^(Z|X([0-9]|1[01]))$/)
})
