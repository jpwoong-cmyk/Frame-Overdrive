import {createCoreCache} from './core-cache.mjs'
import {MLCEngine} from '@mlc-ai/web-llm'
import {config,parseChoice,validChoices,tiers,checkCoreGPU,classifyCoreError} from './core-models.mjs'
let engine,ready=false,busy=false
self.onmessage=async({data:m})=>{
 if(m.type==='interrupt'){engine?.interruptGenerate();return}
 if(m.type==='load'&&!engine&&Object.hasOwn(tiers,m.tier)){
  try{
   const fault=await checkCoreGPU();if(fault){postMessage({type:'error',code:fault});return}
   const record=config(m.tier)
   let loading=false
   const frameCache=createCoreCache(record,p=>{
    if(!loading||p.stage==='retry')postMessage({type:'progress',...p,progress:p.total?p.done/p.total:0})
   })
   engine=new MLCEngine({appConfig:{model_list:[record],cacheBackend:'indexeddb',frameCache},initProgressCallback:p=>{
    if(p.text?.startsWith('Loading model from cache')){
     loading=true;postMessage({type:'progress',stage:'loading',progress:p.progress})
    }
   }})
   await engine.reload(record.model_id);ready=true;postMessage({type:'ready'})
  }catch(error){console.warn('FrameXZ core initialization:',error);postMessage({type:'error',code:classifyCoreError(error)})}
 }else if(m.type==='decide'&&ready&&!busy&&validChoices(m.choices)){
  busy=true
  try{
   const schema=JSON.stringify({type:'object',properties:{choice:{type:'string',enum:m.choices}},required:['choice'],additionalProperties:false})
   const response=await engine.chat.completions.create({messages:[{role:'system',content:'You choose a legal action for a fictional robot game. Respect its personality, needs, tactical observations and constraints. Return only a JSON object with choice from the provided choices.'},{role:'user',content:JSON.stringify({context:m.context,choices:m.choices}).slice(0,2400)}],max_tokens:32,temperature:.2,response_format:{type:'json_object',schema}})
   postMessage({type:'decision',id:m.id,choice:parseChoice(response.choices[0]?.message?.content||'',m.choices)})
  }catch{postMessage({type:'decision',id:m.id,choice:null})}
  finally{busy=false}
 }
}
