import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {landscape} from './landscape.mjs'
import {biome,roadDist} from './region.mjs'
const read=file=>readFileSync(new URL(file,import.meta.url))
const packs=JSON.parse(read('valley-packs.json'))
const [glb,surface,weather]=packs.map(path=>gunzipSync(read('../'+path)))
const split=192*192*36*2
assert.equal(weather.length,split+512*512*4)
assert.equal(surface.length,5*1024*1024)
const kit={clouds:weather.subarray(0,split),waves:weather.subarray(split),sprigs:surface.subarray(0,1048576),surfaces:surface.subarray(1048576)}
const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(glb).buffer,'')
scene.traverse(o=>{if(o.isMesh)kit[o.name]=o.geometry})
for(const id of ['Fir0','Fir1','Fir2','Fir3','Tuft']){
 const {uv,position}=kit[id].attributes
 assert.equal(uv.count,position.count)
 assert(uv.array.every(n=>n>=0&&n<=1))
}
for(const i of [-1,0])for(const o of biome(i,-1))assert(roadDist(o.x,o.z)>8)
const noop=()=>{},ctx={setTransform:noop,fillRect:noop,fillText:noop,beginPath:noop,moveTo:noop,lineTo:noop,ellipse:noop,fill:noop}
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const field=new T.Scene(),camera=new T.PerspectiveCamera(),land=landscape(field,kit)
for(const [level,x,z] of [[1,0,0],[0,0,0],[0,0,-90],[2,520,-246],[1,-7700,-37200],[1,25900,24900],[1,-360,-570]]){
 land.setLevel(level)
 camera.position.set(x,6,z+10)
 for(let i=0;i<60;i++)land.update(new T.Vector3(x,0,z),camera,i/60)
 assert.equal(land.count,[81,169,225][level])
 let trees=0
 field.traverse(o=>{
  if(!o.isInstancedMesh)return
  assert(o.instanceMatrix.array.every(Number.isFinite))
  if(o.name.startsWith('Fir'))trees+=o.count
 })
 assert(trees>100)
 console.log('Verified',land.count,'terrain tiles and',trees,'pines at',x,z)
}
// Coverage, depth cache and material switches at the same world position.
for(const key of ['Hangar','Tank','Control','Truss','HangarKit','TankKit','CargoKit','ControlKit','TrussKit']){
 const uv=kit[key].attributes.uv
 assert(uv&&uv.count===kit[key].attributes.position.count,key)
 assert(uv.array.every(Number.isFinite))
}
const origin=new T.Vector3()
const basic={mesh:0,distance:1,shading:0,backlight:0,shadows:0}
const high={mesh:1,distance:1,shading:1,backlight:1.35,shadows:2}
function draw(settings){
 land.configure(settings);land.update(origin,camera,0)
 const u=field.getObjectByName('Hangar').material.uniforms
 assert.equal(u.shadeMode.value,settings.shading)
 assert.equal(u.shadowMode.value,settings.shadows)
 assert.equal(u.backlight.value,settings.backlight)
 assert.equal(!!field.getObjectByName('HangarKit'),!!settings.mesh)
 return u.siteDepth.value
}
draw(basic)
const shadow=draw(high)
assert(shadow.image.data.some(x=>x>0))
const version=shadow.version
draw(high)
assert.equal(shadow.version,version)
const highData=Buffer.from(shadow.image.data)
draw({...basic,shadows:1})
assert(shadow.version>version)
assert(!highData.equals(Buffer.from(shadow.image.data)))
console.log('Mesh groups, per-vertex finishes and occlusion, shadow reuse and graphics switches passed.')
// Same camera and clock path used by the river inspection view.
camera.position.set(-24,.78,-54)
camera.lookAt(-1,.5,-70)
camera.updateMatrixWorld()
const options={...high,wind:1.75,reflections:1,render:2}
land.configure(options)
land.update(camera.position,camera,1)
const u=field.getObjectByName('Hangar').material.uniforms
assert.equal(u.windPower.value,1.75)
assert.equal(u.cloudSteps.value,40)
assert.equal(u.cloudField.value.image.data.length,split)
const gustTime=u.weatherTime.value
land.configure({...options,wind:0})
land.update(camera.position,camera,2)
assert.equal(u.weatherTime.value,gustTime)
assert.equal(u.clock.value,2)
land.configure({...options,wind:1})
land.update(camera.position,camera,3)
assert.equal(u.weatherTime.value,gustTime+1)
let n=0,target=null
const renderer={
 getRenderTarget(){return target},setRenderTarget(t){target=t},
 render(s,c){
  assert.equal(s,field)
  assert.equal(u.mirrorPass.value,1)
  assert.equal(target.width,704)
  assert(Math.abs(c.position.y+camera.position.y+4.24)<.00001)
  n++
 }
}
for(const t of [3,3.001,3.07]){
 land.reflect(renderer,camera,t)
 assert.equal(target,null)
 assert.equal(u.mirrorPass.value,0)
 assert.equal(u.reflectionStrength.value,1)
}
assert.equal(n,2)
land.configure({...options,reflections:0})
land.reflect(renderer,camera,4)
assert.equal(n,2)
assert.equal(u.reflectionStrength.value,0)
land.configure(options)
camera.position.z=35
land.reflect(renderer,camera,5)
assert.equal(n,2)
assert.equal(u.reflectionStrength.value,0)
console.log('Weather data, wind controls, render clock, mirror projection, reuse, reset and culling passed.')
const blades=[]
field.traverse(m=>{if(m.name==='Meadow')blades.push(m)})
assert(blades.length>0&&blades.length<=9)
assert(blades.every(m=>m.material.uniforms.grassPass.value===2))
const rows=new Set(Array.from(kit.Tuft.attributes.uv.array).filter((_,k)=>k%2))
assert(rows.size>=4)
for(const view of [[-11.9,1.25,-40],[-25,3,-64],[-34,2,-59],[0,4,3]]){
 camera.position.fromArray(view)
 land.update(camera.position,camera,6)
 const mats=field.children.filter(m=>m.name==='Meadow')
 assert(mats.length<=9)
 for(const m of mats)assert(m.instanceMatrix.array.every(Number.isFinite))
}
console.log('Grass bend rows, local patch bounds and camera movements passed.')
