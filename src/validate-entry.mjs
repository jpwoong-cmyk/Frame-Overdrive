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
for(const link of ['index.html?mode=valley','garage.html?mode=valley','garage.html?via=hangar&test=1','garage.html?via=hangar&equipment=1']){
 const url=route(link)
 assert.equal(url.pathname,'/Frame-Overdrive/workshop.html')
 assert.equal(url.searchParams.get('build'),garage.searchParams.get('build'))
 location.href=url.href
 returnToHangar()
 assert.equal(back,garage.href)
}
assert.equal(page('login.html',start.href).search,garage.search)
assert.equal(read('registerframe.html'),read('login.html'))
assert(read('workshop.html').includes('id="launchField"'))
assert(!read('garage.html').includes('id="studio"'))
console.log('HQ launcher, legacy bookmarks, pilot session, World, Practice and workshop routes passed')
