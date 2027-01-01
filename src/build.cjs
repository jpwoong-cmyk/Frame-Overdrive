const fs=require('node:fs'),read=f=>fs.readFileSync(f,'utf8')
const result=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,minify:true,legalComments:'inline',write:false,format:'iife'})
const script=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const html=read('index.html').replace('/*STYLE*/',read('style.css')+'\n'+read('arena.css')+'\n'+read('field.css')+'\n'+read('mission.css')).replace('/*SCRIPT*/',()=>script)+'\n<!--\n'+read('THREE-LICENSE.txt')+'\n-->'
if(process.argv.includes('--offline')){
 const offline=html
 const assets={}
 // Named NPC armour is archived in the source until story encounters ship.
 for(const {file} of require('./set-meta.json').slice(1,3))assets[file]=fs.readFileSync(file).toString('base64')
 assets['infantry.gz']=fs.readFileSync('infantry.gz').toString('base64')
 for(const path of require('./valley-packs.json'))assets[path]=fs.readFileSync('../'+path).toString('base64')
 fs.mkdirSync('../offline',{recursive:true})
 const packs='window.FRAME_ASSETS='+JSON.stringify(assets)+';'
 if(process.argv.includes('--single')){
  fs.writeFileSync('../offline/Frame-Overdrive-Continent-v06.html',offline.replace('<!--OFFLINE-->',()=>'<script>'+packs+'</script>'))
  return
 }
 fs.writeFileSync('../offline/armour-assets.js',packs)
 fs.writeFileSync('../offline/index.html',offline.replace('<!--OFFLINE-->','<script src="armour-assets.js"></script>'))
}else{
 const combat=html.replace('<!--OFFLINE-->','')
 fs.writeFileSync('../combat.html',combat)
 require('./entry.cjs')
 // Give a new HQ or combat bundle a fresh browser cache key.
 require('esbuild').buildSync({entryPoints:['core-worker.mjs'],bundle:true,minify:true,format:'iife',outfile:'../core-worker.js'})
 const build=require('node:crypto').createHash('sha256')
  .update(read('../login.html')).update(combat).update(read('../core-worker.js')).digest('hex').slice(0,12)
 const launcher=read('launch.html').replaceAll('__BUILD__',build)
 for(const name of ['index','garage','workshop'])fs.writeFileSync('../'+name+'.html',launcher)
}
