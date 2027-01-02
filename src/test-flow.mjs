// Isolate input and camera logic with an in-memory HUD and a Three scene.
import * as T from 'three'
import assert from 'node:assert/strict'
import {enterBase} from './base.mjs'
import {names} from './kinematics.mjs'
import skeleton from './skeleton.json' with {type:'json'}
import {rigMotion} from './awakening.mjs'
import {crewKey} from './crew.mjs'
import {loadout} from './fittings.mjs'
import {platform} from './layout.mjs'
import {saves} from './save-keys.mjs'
import {dock} from './path.mjs'
let seed=385
Math.random=()=>((seed=seed*16807%2147483647)/2147483647)
const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)}
const noop=()=>{},table={},get=id=>table[id]??=new Element(id)
const elements=[]
class Element{
 constructor(tag){this.tag=tag;this.dataset={};this.style={setProperty:noop};this.classList={add:noop,remove:noop,toggle:noop};this.children=[];this.firstChild={style:{}};elements.push(this)}
 set id(s){table[s]=this}
 get options(){return this.children}
 getAttribute(k){return this[k]}
 getBoundingClientRect(){return {x:18,y:32,width:300,height:175}}
 getContext(){return ctx}
 toDataURL(){return "data:image/png;base64,"}
 append(...items){this.children.push(...items)}
 add(el){this.append(el)}
 replaceChildren(){this.children=[]}
 focus(){} setAttribute(k,v){this[k]=v} addEventListener(){} removeAttribute(){} remove(){}
 close(){this.open=false} showModal(){this.open=true}
 querySelector(k){return get(k.replace(/^#/,''))}
 querySelectorAll(k){return this.children.flatMap(c=>c.tag===k?[c]:c.querySelectorAll(k))}
}
const events={}
let pageHash='',next,now=performance.now()
Object.assign(globalThis,{document:{body:new Element('body'),addEventListener:noop,createElement:t=>new Element(t),getElementById:get,activeElement:get('roam')},Option:Element,history:{replaceState(a,b,url){pageHash=url}},window:{addEventListener:(name,fn)=>events[name]=fn},innerWidth:1440,innerHeight:900,matchMedia:()=>new Element('media'),localStorage:storage,sessionStorage:storage,requestAnimationFrame:cb=>next=cb,cancelAnimationFrame:noop})
const ctx=new Proxy({getImageData(){return {data:new Uint8ClampedArray(300*175*4)}}},{get:(t,k)=>t[k]||(()=>ctx)})
const tex=(w,h,paint)=>{paint(ctx,w,h);return new T.Texture({getContext:()=>ctx})}
const scene=new T.Scene(),body=new T.Group(),camera=new T.PerspectiveCamera(46,1.6,.04,160),bones=names.map(()=>new T.Matrix4()),eyes=new T.Vector4(),pose=rigMotion(bones,eyes)
const find=test=>elements.findLast(test)
storage.setItem(saves.hunt('Review'),'1')
storage.setItem(saves.hunt('Review')+'.salvage',JSON.stringify([{kind:'weapon',id:'colossus01',label:'Colossus',condition:98}]))
storage.setItem(crewKey('Review'),JSON.stringify([0,1,2,3].map(id=>({id,condition:80}))))
enterBase({scene,body,camera,bones,eyes,room:new T.Group(),grain:new T.Texture(),shadow:new T.Texture(),tex,
  pose:(t,kit)=>pose(t,kit),contact:[new T.Group(),new T.Group()],renderer:{render(){camera.updateMatrixWorld();assert(camera.matrixWorld.elements.every(Number.isFinite))}},kit:Array(13).fill(1),account:{id:'Review'},reduced:{matches:false},start:10,home:{skeleton,names},wall:{},baseShade:{material:{}},returning:false})
function run(test,limit=500){
 for(let i=0;i<limit;i++){next(now+=80);if(test())return}
 throw Error('Timeout '+test+' '+get('bayCode').textContent+' '+get('p').textContent)
}
function pause(n){run(()=>--n===0)}
function station(id,verb){
 get('plan').onclick();find(el=>el.dataset.zone===id).onclick()
 if(['deployment','training','equipment'].includes(id)){assert(!get('fitPanel').hidden);return}
 run(()=>!get('engage').hidden&&get('engage').textContent.includes(verb))
 get('engage').onclick()
 console.log('opened',id)
}
function choose(id){
 run(()=>get('fitPanel').hidden===false&&get('bayCode').textContent.includes('ARMOURY'))
 find(el=>el.dataset.unit===id).onclick()
 run(()=>!!get('bayBody').querySelectorAll('button').find(el=>el.className==='finishFit'))
 pause(26)
 const frame=new T.Vector3(dock.x+platform.x,2.31,platform.z).project(camera)
 console.log('projected target',frame.x,frame.y)
 assert(frame.x<0&&Math.abs(frame.x)<.5)
}
run(()=>pageHash==='#hangar')
assert(get('panel').hidden)
assert.equal(get('roam').hidden,false)
assert.equal(storage.getItem('frame.hq.active.v2'),'Review')
console.log('Animated walk entered hangar with active pilot')
station('equipment','Use fitting');choose('pilot')
find(el=>el.dataset.weapon==='striker01'&&el.dataset.side==='L').onclick()
assert.equal(loadout('Review').value.armL,'striker01')
// Exclude the static wall display from the search for a fitted mesh.
const weapon=(group,id)=>group.getObjectsByProperty('name',id).find(o=>o.parent.children.length<=12)?.material.uniforms.dissolve.value
const click=text=>get('bayBody').querySelectorAll('button').find(b=>b.textContent===text).onclick()
const paint=(id,value)=>{
 const el=get('bay-'+(value.startsWith('#')?'colour-':'finish-')+id)
 el.value=value;el.onchange();pause(2)
}
click('Armour')
paint(0,'3');paint(1,'#224466');paint(13,'0')
const player=()=>JSON.parse(storage.getItem('frame-overdrive.player-paint.v2'))
assert.equal(player().outfit[0],'#224466')
assert.equal(player().outfit[12],0)
assert.equal(player().last[12],3)
click('Undo');assert.equal(player().outfit[12],3)
assert.equal(weapon(body,'striker01'),0)
click('Weapons');pause(1)
assert.equal(weapon(body,'striker01'),0)
click('‹ All Frames');pause(1)
assert.equal(weapon(body,'striker01'),0)
get('endFit').onclick();pause(4)
assert(weapon(body,'striker01')>0&&weapon(body,'striker01')<1)
pause(28)
assert.equal(weapon(body,'striker01'),undefined)
station('equipment','Use fitting');choose(1)
find(el=>el.dataset.weapon==='colossus01').onclick()
pause(8)
assert.equal(loadout('Review',1).value.armR,'colossus01')
assert.equal(loadout('Review').value.armL,'striker01')
click('Armour');paint(0,'4');paint(13,'#ee6600')
assert.equal(weapon(scene,'colossus01'),0)
assert.equal(player().outfit[0],'#224466')
innerWidth=390;innerHeight=844;pause(22)
const phone=new T.Vector3(dock.x+platform.x,2.31,platform.z).project(camera)
assert(phone.y>.38&&Math.abs(phone.x)<.1)
get('endFit').onclick();pause(20)
station('deployment')
assert.equal(get('bayCode').textContent.includes('DEPLOY'),true)
const choices=find(el=>el.dataset.post===1)
choices.value='North works';choices.onchange()
const commands=get('bayBody').querySelectorAll('button')
commands[2].onclick()
assert.equal(JSON.parse(storage.getItem(crewKey('Review')))[1].post,'North works')
pause(5);get('endFit').onclick()
station('equipment')
const units=get('bayBody').querySelectorAll('button').filter(el=>el.dataset.unit!==undefined)
assert.equal(units.length,5)
assert(units[0].children.some(el=>el.textContent.includes('Striker')))
assert(units[2].children.some(el=>el.textContent.includes('Colossus')))
units[2].onclick();assert.equal(get('fitPanel').dataset.mode,'fit')
pause(1);click('Armour')
assert.equal(get('bay-colour-13').value,'#ee6600')
assert.equal(weapon(scene,'colossus01'),0)
assert.equal(JSON.parse(storage.getItem(crewKey('Review')))[1].post,'North works')
get('endFit').onclick();pause(4)
assert(weapon(scene,'colossus01')>0)
pause(10);assert.equal(weapon(scene,'colossus01'),undefined)
innerWidth=1440;innerHeight=900
station('equipment');choose('pilot')
click('‹ All Frames')
find(el=>el.dataset.unit===1).onclick()
assert.equal(get('fitPanel').dataset.mode,'walk')
run(()=>get('fitPanel').dataset.mode==='fit')
assert.equal(weapon(scene,'colossus01'),0)
assert.equal(weapon(body,'striker01'),undefined)
get('endFit').onclick();pause(12)
station('deployment')
get('bayBody').querySelectorAll('button')[3].onclick()
assert.equal(JSON.parse(storage.getItem(crewKey('Review')))[1].post,null)
get('endFit').onclick()
station('repair','Service')
find(el=>el.dataset.crew===2).onclick()
run(()=>JSON.parse(storage.getItem(crewKey('Review')))[2].condition===100);pause(36)
assert(get('fitPanel').hidden)
station('training')
run(()=>get('p').textContent.includes('laser')||get('p').textContent.includes('machine gun'),2000)
console.log(get('p').textContent)
get('endFit').onclick()
station('recruit','View starter')
assert.equal(get('list').children.length,1)
const starterButton=get('list').querySelectorAll('button')[0]
assert.equal(Number(starterButton.dataset.crew),0)
assert.equal(starterButton.textContent,'Save name')
get('closeDesk').onclick()
function walk(code,until){
 events.keydown({code,preventDefault:noop})
 run(until)
 events.keyup({code})
}
walk('KeyD',()=>body.position.x>dock.x+1.35)
walk('KeyW',()=>body.position.z< -2.32)
walk('KeyA',()=>body.position.x<dock.x-1.23)
assert(get('engage').textContent.includes('Watch the lounge'))
events.keydown({code:'KeyE'})
pause(20)
assert.equal(get('fitPanel').dataset.mode,'lounge')
assert(!body.visible)
events.keydown({key:'Escape'})
pause(10)
assert(body.visible)
get('plan').onclick();find(el=>el.dataset.zone==='lounge').onclick()
assert.equal(get('fitPanel').dataset.mode,'lounge')
get('endFit').onclick()
console.log('Hangar fitting, paint, stow, deployment, repair, practice, starter and lounge passed')
