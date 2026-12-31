const fs=require('node:fs'),path=require('node:path'),{gzipSync}=require('node:zlib')
for(const file of require('../src/valley-packs.json')){
 const dest=path.resolve(__dirname,'..',file)
 const src=dest.slice(0,-3)
 fs.writeFileSync(dest,gzipSync(fs.readFileSync(src),{level:9}))
}
