const fs=require('node:fs'),read=f=>fs.readFileSync(f,'utf8')
const result=require('esbuild').buildSync({entryPoints:['main.js'],bundle:true,minify:true,legalComments:'inline',write:false,format:'iife'})
const script=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const html=read('index.html').replace('/*STYLE*/',read('style.css')+'\n'+read('arena.css')+'\n'+read('field.css')+'\n'+read('mission.css')+'\n'+read('orientation.css')).replace('/*SCRIPT*/',()=>script)+'\n<!--\n'+read('THREE-LICENSE.txt')+'\n-->'
if(process.argv.includes('--offline')){
 const offline=html
 const assets={}
 // Include all possible FrameX commander packs in a standalone World build.
 for(const {file} of require('./set-meta.json').slice(1))assets[file]=fs.readFileSync(file).toString('base64')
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
 // Stamp each document after bundling to avoid a circular build hash.
 require('./bundle-core.cjs')().then(()=>{
  const documents=['login','registerframe','combat','cores','inspection']
  const hash=require('node:crypto').createHash('sha256')
  for(const name of documents)hash.update(read('../'+name+'.html'))
  const build=hash.update(read('../core-worker.js')).update(read('../jDeaMouse-boot/boot.js'))
   .update(read('launch.html')).digest('hex').slice(0,12)
  for(const name of documents){
   const file='../'+name+'.html'
   const stamped=read(file).replace('<title>',`<meta name="frame-build" content="${build}"><title>`)
    .replace('src="jDeaMouse-boot/boot.js"',`src="jDeaMouse-boot/boot.js?build=${build}"`)
   fs.writeFileSync(file,stamped)
  }
  const launcher=read('launch.html').replaceAll('__BUILD__',build)
  for(const name of ['index','garage','workshop'])fs.writeFileSync('../'+name+'.html',launcher)
  fs.writeFileSync('../release.json',JSON.stringify({build})+'\n')
 }).catch(error=>{console.error(error);process.exitCode=1})
}
