import {Vector3} from 'three'

// One stack per robot or hologram. Sum simultaneous impacts only for display.
// The hit ledger still records every contact independently.
export function floatingDamage(layer){
 const stacks=new Map(),point=new Vector3()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function clear(){
  stacks.clear()
  layer.replaceChildren()
 }
 function add(anchor,amount,incoming=false){
  if(!amount)return
  let stack=stacks.get(anchor)
  if(!stack){
   stack={incoming,rows:[],pending:0,side:1}
   stacks.set(anchor,stack)
  }
  stack.pending+=amount
 }
 function push(stack){
  const {pending,rows,incoming}=stack
  const label=document.createElement('span')
  label.className='damageNumber'+(incoming?' injury':'')+(pending>=75?' heavy':'')
  label.textContent=(incoming?'−':'')+pending
  label.dataset.value=label.textContent
  layer.appendChild(label)
  rows.unshift({label,age:0,x:stack.side*6,y:0})
  stack.side*=-1
  stack.pending=0
  if(rows.length>6)rows.pop().label.remove()
 }
 function update(camera,dt,w,h){
  if(!stacks.size)return
  camera.updateMatrixWorld()
  const gap=Math.min(36,Math.max(22,h*.045),w*.069)
  for(const [anchor,stack] of stacks){
   const {rows}=stack
   for(const row of rows)row.age+=dt
   // Coalesce very dense volleys into short readable beats.
   if(stack.pending&&(!rows.length||rows[0].age>=.068))push(stack)
   while(rows.length&&rows.at(-1).age>.98)rows.pop().label.remove()
   if(!rows.length){stacks.delete(anchor);continue}
   point.copy(anchor.position)
   point.y+=anchor.radius+.22
   point.project(camera)
   const visible=point.z>-1&&point.z<1&&Math.abs(point.x)<1.04&&point.y<1.03
   const x=Math.min(w-44,Math.max(44,(point.x+1)*w*.5))
   const y=(1-point.y)*h*.5
   let prior=-gap
   for(const row of rows){
    const {age,label}=row
    label.hidden=!visible
    if(!visible)continue
    const rise=reduced.matches?0:gap*2.45*(1-(1-age)**1.65)
    row.y=Math.max(rise,prior+gap)
    prior=row.y
    const dy=y-row.y-gap*.64
    const scale=reduced.matches?1:age<.07?.83+age*6:1+.25*Math.max(0,1-(age-.07)/.13)
    label.style.transform='translate3d('+(x+row.x*(1+age))+'px,'+dy+'px,0) translate(-50%,-50%) scale('+scale+')'
    label.style.opacity=Math.max(0,Math.min(1,(.98-age)/.27,(dy-12)/28))
   }
  }
 }
 return {add,update,clear}
}
