// Bundle the shared save format with the function. Deno resolves pinned npm imports.
const {buildSync}=require('esbuild')
const result=buildSync({entryPoints:['../supabase/functions/frameoverdrive/index.mjs'],bundle:true,write:false,platform:'neutral',format:'esm',external:['npm:*']})
process.stdout.write(result.outputFiles[0].text)
