// WebLLM 0.2.89's TVM cache factory accepts artifactCache, but getCacheOptions
// omits it. Forward the adapter only in this build, without editing node_modules.
const fs=require('node:fs')
module.exports=async function bundleCore(){
 const lib=require.resolve('@mlc-ai/web-llm')
 const source=fs.readFileSync(lib,'utf8')
 const marker='cacheType: getCacheBackend(appConfig),'
 if(source.split(marker).length!==2||!source.includes('return options.artifactCache;'))
  throw Error('Review WebLLM cache interface before upgrading')
 const contents=source.replace(marker,marker+'\n        artifactCache: appConfig.frameCache,')
 const result=await require('esbuild').build({
  entryPoints:['core-worker.mjs'],bundle:true,minify:true,format:'iife',write:false,
  plugins:[{name:'frame-core-cache',setup(build){
   build.onLoad({filter:/index\.js$/},args=>args.path===lib?{contents,loader:'js',resolveDir:require('node:path').dirname(lib)}:undefined)
  }}]
 })
 const worker=result.outputFiles[0].text
 if(!worker.includes('artifactCache:')||!worker.includes('.frameCache'))throw Error('Missing core adapter')
 fs.writeFileSync('../core-worker.js',worker)
}
