import assert from 'node:assert/strict'
import {preferences,governor,pixelRatio} from './graphics.mjs'
const defaults=preferences(false)
assert.deepEqual(preferences(false,{fps:120,render:-1,smooth:'auto'}),defaults)
assert.equal(preferences(true).fps,30)
for(const fps of [30,60]){
 for(const hz of [60,90,120,144,165,240]){
  const g=governor(),opt={...defaults,fps}
  let frames=0,seconds=0
  for(let i=0;i<10*hz;i++){
   const dt=g.tick(i*1000/hz,opt)
   if(dt!==null){frames++;seconds+=dt}
  }
  assert(Math.abs(fps*10-frames)<=1,JSON.stringify({hz,fps,frames}))
  assert(Math.abs(seconds-10)<.036)
  assert.equal(g.scale,1)
  console.log(hz+' Hz input, '+fps+' FPS cap, '+frames+' frames over ten simulated seconds')
 }
}
const g=governor()
for(let i=0;i<200;i++)g.tick(i*50,defaults)
assert.equal(g.scale,.7)
for(let i=0;i<2700;i++)g.tick(10000+i*1000/60,defaults)
assert.equal(g.scale,1)
g.restart(true)
for(let i=0;i<240;i++)g.tick(80*i,{...defaults,smooth:0})
assert.equal(g.scale,1)
g.restart()
assert(Math.abs(g.tick(300000,defaults)-1/60)<1e-6)
const ratios=[0,1,2].map(render=>pixelRatio({...defaults,render},1,1,1440,900))
assert(ratios[0]<ratios[1]&&ratios[1]<ratios[2])
assert(pixelRatio(defaults,3,1,3840,2160)**2*3840*2160<=2800001)
console.log('Adaptive downscale, recovery, disabled smoothing, pause, quality and size limits passed.')
assert.equal(preferences(true).reflections,0)
assert.equal(preferences(false).reflections,1)
assert.equal(preferences(false,{wind:1.75}).wind,1.75)
assert.equal(preferences(false,{wind:9}).wind,1)
globalThis.matchMedia=()=>({matches:true})
assert.equal(preferences(false).wind,0)
assert.equal(preferences(false,{wind:1}).wind,1)
