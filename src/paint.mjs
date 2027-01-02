// Positions match the Steel mesh and the garage's player-paint save format.
import {paints,colour,isHex} from './roster.mjs'
const groups=[
 ['Head',[['Helmet cap',1],['Temples',2,3],['Jaw',4]]],
 ['Upper body',[['Torso',5],['Shoulders',6,7],['Forearms',8,9]]],
 ['Lower body',[['Knees',10,11],['Feet',12,13]]]
]
function add(parent,tag,cls='',text=''){
 const node=document.createElement(tag)
 node.className=cls;node.textContent=text;parent.append(node)
 return node
}
export function paintEditor(root,draft,draw,{prefix='',allowBare=false,commit,original,donors=[]}={}){
 const entries=[],undoStack=[]
 const chip=(id,value)=>value===-1?donors[id-1]||'#747982':colour(value)
 let before=null,frame=0
 const refresh=()=>{
  const same=draft[0]!==-1&&draft.every(v=>v===draft[0])
  for(const {id,menu,input} of entries){
   const value=id?draft[id-1]:same?draft[0]:null
   menu.value=value===null?'mixed':isHex(value)?'custom':String(value)
   if(value!==null)input.value=chip(id,value)
   input.title=input.getAttribute('aria-label')+' · '+input.value.toUpperCase()
  }
  undo.disabled=!undoStack.length
  if(draw&&!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})
 }
 function save(){
  undoStack.push(draft.slice())
  if(undoStack.length>50)undoStack.shift()
 }
 function changed(){
  commit?.(draft)
  refresh()
 }
 function set(id,value){
  if(id)draft[id-1]=value
  else draft.fill(value)
  changed()
 }
 function control(parent,id,label,side){
  const wrap=add(parent,'div','finish')
  if(side)add(wrap,'span','side',side)
  const input=add(wrap,'input','chip')
  input.type='color';input.value=chip(id,draft[id?id-1:0]);input.id=prefix+'colour-'+id;input.setAttribute('aria-label','Custom colour for '+label)
  const menu=add(wrap,'select');menu.id=prefix+'finish-'+id;menu.setAttribute('aria-label',label)
  if(!id){menu.add(new Option('Mixed paint','mixed'));menu.options[0].disabled=true}
  if(donors[id-1])menu.add(new Option('Donor','-1'))
  for(let i=1;i<paints.length;i++)menu.add(new Option(paints[i],String(i)))
  menu.add(new Option('Custom','custom'))
  if(allowBare)menu.add(new Option('Bare','0'))
  entries.push({id,input,menu})
  menu.onchange=()=>{
   before=null
   if(menu.value==='custom'){refresh();input.click();return}
   save();set(id,Number(menu.value))
  }
  input.onclick=()=>{before=null}
  const pick=()=>{
   if(before!==id){save();before=id}
   set(id,input.value)
  }
  input.oninput=pick
  input.onchange=()=>{pick();before=null}
  if(!id){
   const custom=add(wrap,'button','custom','Custom')
   custom.type='button';custom.onclick=()=>input.click()
  }
 }
 const top=add(root,'div','paintTop')
 const title=add(top,'label','','Full frame paint');title.htmlFor=prefix+'finish-0'
 if(original){
  const reset=add(top,'button','undo','Original')
  reset.type='button'
  reset.onclick=()=>{before=null;save();draft.splice(0,13,...original);changed()}
 }
 const undo=add(top,'button','undo','Undo')
 undo.onclick=()=>{before=null;const last=undoStack.pop();if(last){draft.splice(0,13,...last);changed()}}
 control(root,0,'Full frame paint')
 const list=add(root,'div','parts')
 for(const [name,parts] of groups){
  const block=add(list,'fieldset')
  add(block,'legend','',name)
  for(const [label,l,r] of parts){
   const row=add(block,'div','partRow')
   add(row,'span','partLabel',label)
   if(r){
    control(row,l,'Left '+label.toLowerCase(),'L')
    control(row,r,'Right '+label.toLowerCase(),'R')
   }else control(row,l,label)
  }
 }
 refresh()
}
