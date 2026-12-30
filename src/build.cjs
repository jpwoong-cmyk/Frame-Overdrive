const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8')
const result=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,minify:true,legalComments:'inline',write:false,format:'iife'})
const script=result.outputFiles[0].text.replace('STEELDATA',require('zlib').gzipSync(Buffer.concat(['steel.gz','extra.gz'].map(f=>require('zlib').gunzipSync(fs.readFileSync(f))))).toString('base64')).replace(/<\/script/gi,'<\\/script')
fs.writeFileSync('../index.html',read('index.html').replace('/*STYLE*/',read('style.css')+'\n'+read('arena.css')).replace('/*SCRIPT*/',()=>script)+'\n<!--\n'+read('THREE-LICENSE.txt')+'\n-->')
