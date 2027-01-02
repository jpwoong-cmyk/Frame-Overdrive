export const tiers=Object.freeze({
 compact:{label:'Compact',mb:300,model:'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',revision:'32ff081fe7e4dfe4ffb167b94c66fdf11e02b8ad',size:'0.5B',vram:945},
 enhanced:{label:'Enhanced',mb:900,model:'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',revision:'9bd564b064631febf14deadcac492efb761d60c3',size:'1.5B',vram:1630}
})
export function config(tier){
 const t=tiers[tier];if(!t)throw Error('Unsupported core')
 return {model_id:t.model,model:'https://huggingface.co/mlc-ai/'+t.model+'/resolve/'+t.revision+'/',model_lib:'https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/031aa891fe09882276f106a580f29161fc1968e2/web-llm-models/v0_2_87/base/Qwen2-'+t.size+'-Instruct-q4f16_1_cs1k-webgpu.wasm',vram_required_MB:t.vram,low_resource_required:true,required_features:['shader-f16'],overrides:{context_window_size:1024}}
}
export const validChoices=choices=>Array.isArray(choices)&&choices.length>0&&choices.length<=20&&choices.every(c=>typeof c==='string'&&/^[a-z][a-z0-9:_-]{0,31}$/.test(c))
export function parseChoice(raw,choices){
 try{const obj=JSON.parse(raw);return Object.keys(obj).length===1&&choices.includes(obj.choice)?obj.choice:null}catch{return null}
}

// Keep diagnostics bounded and free of raw model URLs in the game UI.
export const coreFaults=Object.freeze({
 GPU:'Device acceleration could not be initialised. Check browser hardware acceleration or try Standard.',
 LIMIT:'Graphics device does not meet the required limits. Try Standard on this device.',
 MEMORY:'Graphics memory ran out or the device was lost. Close other graphics-heavy tabs or try Compact.',
 STORAGE:'Local core storage could not be accessed. Free some browser storage and retry.',
 NETWORK:'Core files could not be downloaded. Check your connection or content-blocking settings and retry.',
 RUNTIME:'The core could not initialise its runtime. Retry, or choose Compact.',
 WORKER:'Core worker could not start. Refresh the game and retry.',
 TIMEOUT:'The core stopped responding. Retry or choose a smaller core.'
})
export function classifyCoreError(error){
 const message=(String(error?.name??'')+' '+String(error?.message??error??'')).toLowerCase()
 if(/networkerror|cache\.add\(|network download failed/.test(message))return 'NETWORK'
 if(/out of memory|outofmemory|device.?lost|allocat|gpu.*memory/.test(message))return 'MEMORY'
 if(/quota|indexeddb|cache.?storage|storage.*access|failed to execute .put.|database/.test(message))return 'STORAGE'
 if(/shader-f16|exceeds limit|requiredlimits|maxbuffersize|maxstoragebuff|workgroup|feature.*support/.test(message))return 'LIMIT'
 if(/webgpu.*not available|compatible gpu|requestadapter|requestdevice|gpuadapter|gpudevice/.test(message))return 'GPU'
 if(/fetch|network|cors|download|http\b|load failed|connection|404|403|502|503/.test(message))return 'NETWORK'
 return 'RUNTIME'
}
export async function checkCoreGPU(gpu=globalThis.navigator?.gpu){
 if(!gpu) return 'GPU'
 try{
  const a=await gpu.requestAdapter({powerPreference:'high-performance'})
  if(!a)return 'GPU'
  const l=a.limits
  if(!a.features.has('shader-f16')||l.maxBufferSize<268435456||l.maxStorageBufferBindingSize<134217728||l.maxComputeWorkgroupStorageSize<32768||l.maxStorageBuffersPerShaderStage<10)return 'LIMIT'
  return null
 }catch{return 'GPU'}
}
