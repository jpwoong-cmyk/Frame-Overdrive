// Standalone local test copy. Keep the hosted game and save origin separate.
const fs=require('node:fs'),read=p=>fs.readFileSync(p,'utf8'),b64=p=>fs.readFileSync(p).toString('base64')
const assets={}
for(const id of ['standard','compact','enhanced'])assets[id+'.webp']=b64('../art/cores/'+id+'.webp')
for(const f of ['steel.gz','framez.gz','infantry.gz'])assets[f]=b64(f)
for(const f of require('./valley-packs.json'))assets[f]=b64('../'+f)
for(const f of ['landscape.mp4','portrait.mp4'])assets[f]=b64('../jDeaMouse-boot/'+f)
const boot=read('../jDeaMouse-boot/boot.js').replace('new URL(file,script.src).href',"'data:video/mp4;base64,'+window.FRAME_ASSETS[file]")
const hq=read('../login.html').replace(/<script src="jDeaMouse-boot[^>]*><\/script>/,()=>'<script data-game="frame-overdrive">'+boot+'</script>')
const literal=v=>JSON.stringify(v).replace(/</g,'\\u003c')
fs.writeFileSync(process.argv[2],`<!doctype html><meta charset="utf-8"><script>
window.FRAME_ASSETS=${literal(assets)};
window.FRAME_PLAYTEST=mode=>{history.replaceState(null,'','#'+mode);location.reload()};
document.write(['#world','#practice'].includes(location.hash)?${literal(read('../combat.html'))}:${literal(hq)});
</script>`)
