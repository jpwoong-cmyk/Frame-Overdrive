const fs=require('node:fs'),read=f=>fs.readFileSync(f,'utf8')
const result=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,minify:true,legalComments:'inline',write:false,format:'iife'})
const script=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const html=read('index.html').replace('/*STYLE*/',read('style.css')+'\n'+read('arena.css')+'\n'+read('field.css')).replace('/*SCRIPT*/',()=>script)+'\n<!--\n'+read('THREE-LICENSE.txt')+'\n-->'
if(process.argv.includes('--offline')){
 const assets={}
 for(const {file} of require('./set-meta.json').slice(1))assets[file]=fs.readFileSync(file).toString('base64')
 for(const path of require('./valley-packs.json'))assets[path]=fs.readFileSync('../'+path).toString('base64')
 fs.mkdirSync('../offline',{recursive:true})
 fs.writeFileSync('../offline/armour-assets.js','window.FRAME_ASSETS='+JSON.stringify(assets)+';')
 fs.writeFileSync('../offline/index.html',html.replace('<!--OFFLINE-->','<script src="armour-assets.js"></script>'))
}else fs.writeFileSync('../index.html',html.replace('<!--OFFLINE-->',''))
