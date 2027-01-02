const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')
const code=read('bay.js')
const js=require('esbuild').buildSync({stdin:{contents:code,resolveDir:__dirname},bundle:true,write:false,minify:true,format:'iife'}).outputFiles[0].text
const page=read('entry.html').replace('/*PAINT*/',()=>read('paint.css')).replace('/*HANGAR*/',()=>read('base-ui.css')+'\n'+read('orientation.css')).replace('/*CORE*/',()=>read('core.css')).replace('/*MODULE*/',()=>js.replace(/<\/script/gi,'<\\/script'))+'<!--'+read('THREE-LICENSE.txt')+'-->'
for(const file of ['login','registerframe'])fs.writeFileSync('../'+file+'.html',page.replace('/*PACK*/',()=>process.argv.includes('--offline')?'window.FRAME_ASSETS={"steel.gz":"'+fs.readFileSync('steel.gz').toString('base64')+'"}':''))
// An independent entry point for inspecting the same core settings without WebGL.
const corePage=require('esbuild').buildSync({entryPoints:['core-preview.mjs'],bundle:true,format:'iife',minify:true,write:false}).outputFiles[0].text
fs.writeFileSync('../cores.html',read('core-preview.html').replace('/*CORE*/',()=>read('core.css')).replace('/*CORE_SCRIPT*/',()=>corePage.replace(/<\/script/gi,'<\\/script')))
const viewer=require('esbuild').buildSync({entryPoints:['inspection.mjs'],bundle:true,format:'iife',minify:true,write:false}).outputFiles[0].text
fs.writeFileSync('../inspection.html',read('inspection.html').replace('/*VIEWER*/',()=>viewer.replace(/<\/script/gi,'<\\/script'))+'<!--'+read('THREE-LICENSE.txt')+'-->')
