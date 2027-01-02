const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8'),main=read('main.js')
const model=main.slice(main.indexOf('const vertexShader'),main.indexOf('async function load()')).replace('uniform vec4 coat;', 'uniform float visibility;uniform float power;uniform vec4 coat;').replace(' gl_FragColor=vec4(mix(c',' if(s==7.||s==8.)c=mix(vec3(.03,.06,.072),c*vec3(.76,1.1,1.22),power);else c*=.68+.27*power; gl_FragColor=vec4(mix(c')
const code=read('bay.js').replace('/*MODEL*/',()=>model.replace(',ghost),1.);',',ghost),visibility);'))
const js=require('esbuild').buildSync({stdin:{contents:code,resolveDir:__dirname},bundle:true,write:false,minify:true,format:'iife'}).outputFiles[0].text
const page=read('entry.html').replace('/*PAINT*/',()=>read('paint.css')).replace('/*HANGAR*/',()=>read('base-ui.css')+'\n'+read('orientation.css')).replace('/*CORE*/',()=>read('core.css')).replace('/*MODULE*/',()=>js.replace(/<\/script/gi,'<\\/script'))+'<!--'+read('THREE-LICENSE.txt')+'-->'
for(const file of ['login','registerframe'])fs.writeFileSync('../'+file+'.html',page.replace('/*PACK*/',()=>process.argv.includes('--offline')?'window.FRAME_ASSETS={"steel.gz":"'+fs.readFileSync('steel.gz').toString('base64')+'"}':''))
// An independent entry point for inspecting the same core settings without WebGL.
const corePage=require('esbuild').buildSync({entryPoints:['core-preview.mjs'],bundle:true,format:'iife',minify:true,write:false}).outputFiles[0].text
fs.writeFileSync('../cores.html',read('core-preview.html').replace('/*CORE*/',()=>read('core.css')).replace('/*CORE_SCRIPT*/',()=>corePage.replace(/<\/script/gi,'<\\/script')))
