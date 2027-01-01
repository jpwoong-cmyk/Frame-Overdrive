export const tiers=Object.freeze({
 compact:{label:'Compact',mb:300,model:'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',revision:'32ff081fe7e4dfe4ffb167b94c66fdf11e02b8ad',size:'0.5B',vram:945},
 enhanced:{label:'Enhanced',mb:900,model:'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',revision:'9bd564b064631febf14deadcac492efb761d60c3',size:'1.5B',vram:1630}
})
export function config(tier){
 const t=tiers[tier];if(!t)throw Error('Unsupported core')
 return {model_id:t.model,model:'https://huggingface.co/mlc-ai/'+t.model+'/resolve/'+t.revision+'/',model_lib:'https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/031aa891fe09882276f106a580f29161fc1968e2/web-llm-models/v0_2_87/base/Qwen2-'+t.size+'-Instruct-q4f16_1_cs1k-webgpu.wasm',vram_required_MB:t.vram,low_resource_required:tier==='compact',overrides:{context_window_size:1024}}
}
export const validChoices=choices=>Array.isArray(choices)&&choices.length>0&&choices.length<=20&&choices.every(c=>typeof c==='string'&&/^[a-z][a-z0-9:_-]{0,31}$/.test(c))
export function parseChoice(raw,choices){
 try{const obj=JSON.parse(raw);return Object.keys(obj).length===1&&choices.includes(obj.choice)?obj.choice:null}catch{return null}
}
