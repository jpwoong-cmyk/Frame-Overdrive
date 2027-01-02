import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {inSession} from './base.mjs'
import {page,returnToHangar} from './pages.mjs'
const root='https://example.org/Frame-Overdrive/'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
function route(path){
 const html=read(path.split('?')[0])
 const code=html.match(/<script>([\s\S]+?)<\/script>/)[1]
 let result
 runInNewContext(code,{URL,location:{href:root+path,replace:href=>result=new URL(href)}})
 assert.equal(result.origin+result.pathname.split('/').slice(0,-1).join('/')+'/',root)
 assert.match(result.searchParams.get('build'),/^[0-9a-f]{12}$/)
 return result
}
const start=route('index.html?boot=replay')
assert.equal(start.pathname,'/Frame-Overdrive/login.html')
assert.equal(start.searchParams.get('boot'),'replay')
const garage=route('garage.html')
assert.equal(garage.pathname,start.pathname)
assert.equal(garage.hash,'#hangar')
assert.equal(garage.search,start.search.replace('boot=replay&',''))
let current=null,back=null
globalThis.location={href:garage.href,hash:garage.hash,replace:url=>back=url}
globalThis.sessionStorage={getItem:key=>key==='frame.hq.active.v1'?current:null}
assert(!inSession({id:'Pilot'}))
current='Pilot'
assert(inSession({id:'Pilot'}))
assert(!inSession({id:'SomeoneElse'}))
for(const link of ['index.html?mode=valley','garage.html?mode=valley','garage.html?via=hangar&test=1','workshop.html?test=1','workshop.html?mode=valley']){
 const url=route(link)
 assert.equal(url.pathname,'/Frame-Overdrive/combat.html')
 assert.equal(url.searchParams.get('build'),garage.searchParams.get('build'))
 location.href=url.href
 returnToHangar()
 assert.equal(back,garage.href)
}
assert.equal(page('login.html',start.href).search,garage.search)
assert.equal(read('registerframe.html'),read('login.html'))
for(const link of ['garage.html?via=hangar&equipment=1','workshop.html']){
 const url=route(link)
 assert.equal(url.pathname,start.pathname)
 location.hash=url.hash
 assert.equal(url.hash,'#armoury')
 assert(inSession({id:'Pilot'}))
 returnToHangar(true)
 assert.equal(back,garage.href.replace('#hangar','#armoury'))
}
const combat=read('combat.html')
for(const id of ['arena','field','view','resupply','pause'])assert(combat.includes('id="'+id+'"'))
for(const file of ['garage.html','workshop.html','login.html','combat.html']){
 assert.doesNotMatch(read(file),/Open full workshop|Storage shelf|id="launchField"|id="showMotion"/)
}
console.log('HQ launcher, legacy bookmarks, pilot session, World, Practice and Armoury routes passed')

const {build}=JSON.parse(read('release.json'))
assert.equal(start.searchParams.get('build'),build)
for(const file of ['login','registerframe','cores','combat']){
 assert(read(file+'.html').includes(`<meta name="frame-build" content="${build}">`))
}
const launcher=read('index.html').match(/<script>([\s\S]+?)<\/script>/)[1]
async function launch(fetch){
 let next,redirects=0
 const context={URL,AbortController,fetch,setTimeout,clearTimeout,location:{
  href:root+'?build=old&boot=replay#armoury',
  replace:href=>{redirects++;next=new URL(href)}
 }}
 await runInNewContext(launcher,context)
 assert.equal(redirects,1)
 assert.equal(next.hash,'#armoury')
 assert.equal(next.searchParams.get('boot'),'replay')
 return next.searchParams.get('build')
}
const future='0123456789ab'
let request
assert.equal(await launch((url,options)=>{
 request={url,options}
 return Response.json({build:future})
}),future)
assert.equal(request.url.pathname,'/Frame-Overdrive/release.json')
assert.equal(request.options.cache,'no-store')
assert.equal(await launch(()=>Response.json({build:'../broken'})),build)
assert.equal(await launch(()=>new Response('missing',{status:404})),build)
assert.equal(await launch(()=>{throw Error('offline')}),build)
globalThis.document={querySelector:key=>key==='meta[name="frame-build"]'?{content:build}:null}
assert.equal(page('core-worker.js',root+'login.html?build=old&mode=valley').href,root+'core-worker.js?build='+build)
assert.equal(page('core-worker.js',root+'cores.html').searchParams.get('build'),build)
console.log('Stale launcher upgrades, fallback and consistent worker keys passed')
