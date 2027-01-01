const fs=require('node:fs'),read=f=>fs.readFileSync(f,'utf8')
const result=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,minify:true,legalComments:'inline',write:false,format:'iife'})
const script=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const html=read('index.html').replace('/*STYLE*/',read('style.css')+'\n'+read('arena.css')+'\n'+read('field.css')+'\n'+read('mission.css')).replace('/*SCRIPT*/',()=>script)+'\n<!--\n'+read('THREE-LICENSE.txt')+'\n-->'
if(process.argv.includes('--offline')){
 const offline=html.replace('<script src="hangar-return.js"></script>','')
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
 fs.writeFileSync('../garage.html',html.replace('<!--OFFLINE-->',''))
 require('./entry.cjs')
 fs.copyFileSync('launch.html','../index.html')
}
