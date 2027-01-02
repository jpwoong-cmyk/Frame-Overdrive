import {workshop} from './transmission.mjs'
import {dealers} from './exchange.mjs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {Mesh,ShaderMaterial,Texture,Vector4} from 'three'
import {campaign} from './mission.mjs'
import {factions,zTroops,zBoss} from './roster.mjs'
import {ensureSet,geometryAt,release} from './model-library.mjs'
import {dress} from './frame-surface.mjs'
import {rollDrop} from './hunt.mjs'
import {initialSave,validSave} from './cloud-data.mjs'
import {saves} from './save-keys.mjs'
import {wear,fittedPlates} from './plate-style.mjs'
import sets from './set-meta.json' with {type:'json'}

globalThis.window={FRAME_ASSETS:Object.fromEntries(sets.slice(1).map(({file})=>[file,readFileSync(file).toString('base64')]))}
await Promise.all([1,2].map(ensureSet))
function mesh(){
 return new Mesh(undefined,new ShaderMaterial({uniforms:{coat:{value:new Vector4()},blueEyes:{value:false},zTrace:{value:0}}}))
}
test('World picks one stable commander per mission and all twelve full suits can render',async()=>{
 const seen=new Set()
 for(let seed=1;seed<=130;seed++){
  let n=seed
  const m=campaign(()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296),null,true,true)
  m.hit('X',0)
  const unit=m.boss
  assert.equal(unit.side,'X')
  const skin=unit.skin
  assert(factions.X.story[skin])
  seen.add(skin)
  m.hit('Z',1);m.check(1000)
  assert.equal(m.boss.skin,skin)
 }
 assert.equal(seen.size,12)
 for(const vendor of factions.X.story){
  await ensureSet(vendor.set)
  const p=mesh()
  for(let i=1;i<=13;i++){
   dress(p,vendor,i)
   assert.notEqual(p.geometry,geometryAt(i))
   assert.equal(p.material.uniforms.zTrace.value,0)
  }
  release(vendor.set)
 }
})
test('FrameZ commander spines keep their bindings, and switching to Steel clears the aura',()=>{
 const p=mesh()
 dress(p,zBoss,0)
 assert(p.aura.visible)
 assert.equal(p.material.uniforms.zTrace.value,7)
 let expanded=0
 for(let i=1;i<=13;i++){
  dress(p,zBoss,i)
  const base=geometryAt(13+i),g=p.geometry
  if(base===g)continue
  expanded++
  assert.equal(g.attributes.joint.getX(g.attributes.joint.count-1),base.attributes.joint.getX(0))
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
 }
 assert.equal(expanded,10)
 dress(p,Array(13).fill(1),0)
 assert(!p.aura.visible)
 assert.equal(p.material.uniforms.zTrace.value,0)
})
test('Six patrol patterns survive loot and cloud save without changing pilot optics',()=>{
 const pilot='Pilot',p=mesh(),data=initialSave(pilot),seen=new Set()
 for(let i=0;i<12;i++){
  const rolls=[.56,0,.8,.5]
  const t=rollDrop(()=>rolls.shift(),false,{side:'Z',skin:i})
  data[saves.hunt(pilot)+'.salvage']=JSON.stringify([t])
  assert(validSave(pilot,data))
  const kit=Array(13).fill(1)
  wear(kit,fittedPlates([t],{slots:{'pilot.plate-1':t.serial}}))
  dress(p,kit,0)
  assert.equal(p.material.uniforms.zTrace.value,0)
  dress(p,kit,1)
  assert.equal(p.material.uniforms.zTrace.value,zTroops[i%6].trace)
  seen.add(t.trace)
 }
 assert.equal(seen.size,6)
})

test('Only FrameX commanders and vendor calls get blue trails, even after switching models',()=>{
 const head=mesh()
 const check=(kit,blue,visible)=>{
  dress(head,kit,0)
  assert.equal(head.material.uniforms.blueEyes.value,blue)
  assert.equal(!!head.aura?.visible,visible)
  if(visible)assert.equal(head.aura.material.uniforms.blue.value,blue)
  assert(head.children.length<=1)
 }
 for(const [i,vendor] of factions.X.story.entries()){
  const infantry=factions.X.troops[i]
  check({...infantry,boss:true},true,true)
  check(vendor,true,true)
  check(infantry,false,false)
  check(zBoss,false,true)
  check(vendor,true,true)
  check(zTroops[i%6],false,false)
  check(Array(13).fill(1),false,false)
 }
})

test('Each vendor can speak with a blue aura and releases both effects on disconnect',async()=>{
 globalThis.innerWidth=960;globalThis.innerHeight=540
 const parts=Array.from({length:14},()=>{
  const p=mesh()
  for(const key of ['bones','optics','power','visibility','ghost','accent'])p.material.uniforms[key]={value:0}
  return p
 })
 for(const vendor of dealers){
  const life=new AbortController()
  let disposed=0
  const renderer={setViewport(){},render(scene){
   const head=scene.children[0].children[0]
   assert(head.material.uniforms.accent.value>0)
   assert(head.material.uniforms.blueEyes.value)
   assert(head.aura.material.uniforms.blue.value)
   for(const resource of [head.aura.material,head.aura.geometry])resource.addEventListener('dispose',()=>disposed++)
  }}
  const draw=await workshop({renderer,parts,ensureSet,geometryAt,release,grain:null,tex:()=>new Texture()},vendor,life.signal)
  draw({left:0,bottom:540,width:960,height:540},2,.8,false)
  life.abort()
  assert.equal(disposed,2)
  assert.equal(parts[0].material.uniforms.blueEyes.value,false)
 }
})
