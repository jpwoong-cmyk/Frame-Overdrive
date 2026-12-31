// Field-only renderer settings. They never write to the workshop or the model.
export const settingsKey='valley.graphics.v04'
const choices={
 fps:[30,60],render:[0,1,2],distance:[0,1,2],mesh:[0,1],backlight:[0,.5,1,1.35],
 shading:[0,1],shadows:[0,1,2],smooth:[0,1],wind:[0,1,1.75],reflections:[0,1]
}
export function preferences(touch,value={}){
 const out={fps:touch?30:60,render:1,distance:touch?0:1,mesh:1,backlight:1,shading:1,shadows:touch?1:2,smooth:1,
  wind:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:1,reflections:touch?0:1}
 for(const [name,values] of Object.entries(choices)){
  if(values.includes(value?.[name]))out[name]=value[name]
 }
 return out
}
// Keep the HUD at its CSS resolution. Only the 3D drawing buffer changes.
export function pixelRatio(options,dpr,scale,w,h){
 const base=Math.min(dpr,1.32)*[.76,1,1.32][options.render]
 const maxPixels=[1650000,2800000,4800000][options.render]
 return Math.min(base,Math.sqrt(maxPixels/(w*h)),4096/w,4096/h)*scale
}
// Anchor each deadline to the previous target to handle 90, 120 and 144 Hz
// panels. A missed frame is never followed by a burst of catch-up renders.
export function governor(){
 let next=null,previous=null,begin=0,samples=0,good=0,slow=0,scale=1,rate=0
 return {
  get scale(){return scale},get rate(){return rate},
  restart(restore=false){
   previous=next=null;samples=good=slow=0
   if(restore){scale=1;rate=0}
  },
  tick(now,options){
   const period=1000/options.fps
   if(next!==null&&now<next-.7)return null
   const first=previous===null
   if(first){next=now;begin=now}
   const dt=first?1/options.fps:Math.min(.1,Math.max(.0001,(now-previous)*.001))
   previous=now
   if(now-next>period*1.5)next=now+period
   else next+=period*Math.max(1,Math.floor((now-next+.7)/period)+1)
   if(!first)samples++
   if(now-begin>=1100){
    const achieved=1000*samples/(now-begin)
    rate=Math.round(achieved);begin=now;samples=0
    if(options.smooth){
     slow=achieved<options.fps*.88?slow+1:0
     good=achieved>options.fps*.968?good+1:0
     // Reduce on persistent misses. Recover more slowly to avoid oscillation.
     if(slow>=2){scale=Math.max(.7,Math.round((scale-.10)*100)/100);slow=good=0}
     if(good>=5){scale=Math.min(1,Math.round((scale+.05)*100)/100);slow=good=0}
    }
   }
   return dt
  }
 }
}
export function fieldDisplay(touch,lite,onChange){
 const el=id=>document.getElementById(id)
 let raw
 try{raw=JSON.parse(localStorage.getItem(settingsKey))}catch{}
 const options=preferences(touch,raw)
 const panel=el('graphicsPanel'),button=el('graphicsTab')
 const controls=Array.from(panel.querySelectorAll('select[data-option]'))
 function reflect(){
  for(const c of controls)c.value=String(options[c.dataset.option])
  el('smoothHelp').textContent=options.smooth?
   'Smart smoothing can lower 3D resolution by up to 30% when frames run late. It restores detail gradually.':
   'Resolution stays fixed at your chosen quality. Frame rate can drop in demanding areas.'
 }
 function apply(){
  reflect()
  try{localStorage.setItem(settingsKey,JSON.stringify(options))}catch{}
  onChange()
 }
 for(const c of controls){
  c.onchange=()=>{
   const key=c.dataset.option,v=Number(c.value)
   if(choices[key]?.includes(v)){options[key]=v;apply()}
  }
 }
 function show(open){
  panel.hidden=!open;el('mapLayout').hidden=open
  button.textContent=open?'Map':'Graphics'
  button.setAttribute('aria-expanded',String(open))
  el('mapTitle').textContent=open?'Field graphics':'Kestrel Valley'
  el('pause').scrollTop=0
 }
 button.hidden=lite;button.onclick=()=>show(panel.hidden)
 el('restoreGraphics').onclick=()=>{Object.assign(options,preferences(touch));apply()}
 reflect()
 return {options,show}
}
