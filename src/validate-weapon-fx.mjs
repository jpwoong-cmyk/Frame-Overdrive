import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {catalogue,fitOpponent,physicalMounts} from './equipment.mjs'
import {sockets,changeGear} from './fittings.mjs'
import {names,rest} from './kinematics.mjs'
import {applyCopies} from './exchange.mjs'
import {magazines,launch} from './range.mjs'
import {effects} from './shots.mjs'
import {lights,goldLight,socketKey} from './weapon-fx.mjs'

const kit=Array(13).fill(1)
const hardware=(load,copies)=>{
 const model=new T.Group()
 const gear=fitOpponent(model,load,kit,rest)
 applyCopies(gear,null,null,copies)
 return {model,gear}
}
test('all 26 equipment effects switch at +5, +8, +9, +10 and follow their physical mounts',()=>{
 const all=catalogue.flatMap(([,,...items])=>items.map(([id])=>id))
 assert.deepEqual(Object.keys(lights).sort(),all.sort())
 for(const [zone,,...entries] of catalogue)for(const [id] of entries){
  const slot=['arm','shoulder'].includes(zone)?zone+'R':zone
  const load=changeGear({},zone,id,slot===zone?'':'R')
  for(const level of [0,4,5,6,7,8,9,10]){
   const copy={id,level}
   const {model,gear}=hardware(load,{[slot]:copy})
   assert(model.children.length>0)
   for(const [i,m] of model.children.entries()){
    assert.equal(socketKey(physicalMounts(load)[i].key),slot)
    const u=m.material.uniforms
    assert.equal(u.rank?.value,level>=5?level:undefined)
    assert.equal(m.children.length,level>=8?1:0)
    if(level<5)continue
    m.onBeforeRender()
    assert(u.clockFX.value>0)
    assert.equal(u.energy.value.getHex(T.LinearSRGBColorSpace),lights[id])
    if(level>=8){
     const fx=m.children[0]
     assert.equal(fx.material.uniforms.dissolve,u.dissolve)
     assert.equal(fx.material.depthWrite,false)
     assert.equal(fx.geometry.index.count>42,level>=9)
    }
   }
   for(const m of gear.mounts())assert.equal(m.copy,copy)
  }
 }
})
test('switching copies and leaving HQ preview clears the old sparks and the gold layer',()=>{
 const body=new T.Group(),bones=names.map(()=>new T.Matrix4())
 const rack=sockets(body,bones,kit)
 const load={armL:'striker01',armR:'striker01'}
 const left={id:'striker01',level:4},right={id:'striker01',level:10}
 const copies={armL:left,armR:right}
 rack.update(load,0,0,copies)
 const rackGroup=body.children[0]
 const [a,b]=rackGroup.children
 assert.equal(a.children.length,0)
 assert.equal(b.children.length,1)
 let disposed=0
 b.children[0].material.addEventListener('dispose',()=>disposed++)
 rack.update(load,0,.55,copies)
 assert.equal(b.children[0].material.uniforms.dissolve.value,.55)
 rack.update(load,0,0,{armL:right,armR:left})
 assert.equal(disposed,1)
 assert.deepEqual(rackGroup.children.map(o=>o.children.length),[1,0])
 rack.update({})
 assert.equal(rackGroup.children.length,0)
 rack.dispose()
 assert.equal(body.children.length,0)
})
test('gold firing ring follows a real +10 shot, mobile uses fewer vertices, reduced motion keeps static circuits',()=>{
 let coarse=false,reduce=false
 globalThis.matchMedia=q=>({matches:q.includes('reduced')?reduce:coarse})
 try{
  function fire(level){
   const scene=new T.Scene(),fx=effects(scene,()=>{})
   const {model,gear}=hardware({armR:'nova01'},{armR:{id:'nova01',level}})
   const [m]=magazines(gear.mounts())
   launch(m,0,new T.Vector3(0,0,8),s=>{assert.equal(s.rank,level);fx.spawn(s)})
   const rings=scene.children[0].children.filter(m=>m.geometry.type==='TorusGeometry'&&m.material.color.getHex()===goldLight)
   assert.equal(rings.length,level===10&&!reduce?1:0)
   fx.clear()
   assert.equal(scene.children[0].children.length,0)
   return model.children[0]
  }
  fire(9)
  const desktop=fire(10)
  coarse=true
  const phone=fire(10)
  assert(phone.children[0].geometry.index.count<desktop.children[0].geometry.index.count)
  reduce=true
  const fixed=fire(10)
  assert.equal(fixed.children.length,0)
  fixed.onBeforeRender()
  assert.equal(fixed.material.uniforms.clockFX.value,0)
  assert.equal(fixed.material.uniforms.rank.value,10)
 }finally{delete globalThis.matchMedia}
})
