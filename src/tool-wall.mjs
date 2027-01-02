import * as T from 'three'
import {catalogue,item} from './equipment.mjs'

const types=catalogue.flatMap(([,title,...entries])=>entries)
export const wallStock=counts=>types.filter(([id])=>counts?.[id]>0)

// A service panel faces into the hangar from the west wall. Local +Z faces east.
export function toolWall({root,box,cyl,mesh,lit,tex,text,stage,steel,black,iron,ink,light,orange,amber,white}){
 const place=stage()
 box(0,2.67,0,12.48,5.38,.54,black)
 box(0,2.49,.29,12.12,4.16,.22,iron)
 box(0,5.05,.31,12.48,.81,.53,ink)
 box(0,4.6,.57,12.22,.069,.18,white)
 text('01    /    ARMOURY',0,5.04,.59,6.74,.57,'#ffe3b9')
 for(const x of [-6.08,-2.88,6.08])box(x,2.46,.55,.14,4.19,.42,steel)
 for(let i=0;i<20;i++)box(0,.6+i*.2,.43,12.03,.046,.08,ink)
 box(0,.21,.22,12.5,.42,.99,steel)
 box(0,.4,.68,12.31,.048,.15,amber)
 // Pegboard with open-ended spanners, driver handles and a coiled service lead.
 for(let i=0;i<4;i++){
  const x=-5.7+i*.35,h=.98-i*.11
  box(x,2.2-h/2,.59,.085,h,.075,light)
  for(const end of [2.2,2.2-h]){
   const o=mesh(new T.TorusGeometry(.115,.046,6,17,4.91),steel,x,end,.59)
   o.rotation.z=end===2.2?.9:-2.25
  }
 }
 for(let i=0;i<3;i++){
  box(-5.6+.4*i,3,.61,.065,.78,.06,light)
  cyl(-5.6+.4*i,3.51,.61,.109,.53,i===1?orange:black,10)
  cyl(-5.6+.4*i,3.63,.61,.114,.082,steel,10)
 }
 box(-5.19,3.18,.68,1.36,.084,.21,steel)
 for(let i=0;i<4;i++)mesh(new T.TorusGeometry(.52-i*.054,.027,6,42),black,-3.67,1.65,.625+i*.023)
 box(-3.67,2.08,.66,.15,.46,.29,orange)
 box(-4.5,.82,.83,2.85,.1,1.02,steel)
 box(-3.82,3.48,.58,1.64,1.14,.23,black)
 const screen=tex(512,320,()=>{})
 mesh(new T.PlaneGeometry(1.5,.975),new T.MeshBasicMaterial({map:screen}),-3.82,3.48,.71)
 const ready=lit(0x7bf3db),empty=lit(0x4c606b),clamps=[]
 for(let row=0;row<4;row++)for(let col=0;col<7;col++){
  const x=-2.2+col*1.267,y=4.02-row*.99
  for(const side of [-1,1]){
   box(x+side*.31,y,.56,.092,.32,.25,black)
   box(x+side*.31,y-.13,.715,.13,.12,.26,steel)
   box(x+side*.31,y-.085,.84,.125,.19,.07,iron)
  }
  box(x,y-.39,.56,1.17,.044,.26,steel)
  clamps.push({x,y})
 }
 place(-20.93,8.65,Math.PI/2)
 const display=new T.Group()
 display.position.set(-20.93,0,8.65);display.rotation.y=Math.PI/2;root.add(display)
 const led=new T.BoxGeometry(.24,.05,.03)
 let previous
 return counts=>{
  const list=wallStock(counts),signature=list.map(([id])=>id).join(',')
  if(previous===signature)return
  previous=signature
  for(const o of display.children)if(o.name)o.material.dispose()
  display.clear()
  for(const [i,{x,y}] of clamps.entries()){
   const indicator=new T.Mesh(led,list[i]?ready:empty)
   indicator.position.set(x,y-.39,.709);display.add(indicator)
   if(!list[i])continue
   const [id]=list[i],gun=item(id)
   gun.name=id;gun.rotation.y=1.07;gun.rotation.z=.23
   const bounds=new T.Box3().setFromObject(gun),size=bounds.getSize(new T.Vector3())
   const scale=Math.min(1.13/size.x,.72/size.y,.83/size.z)
   gun.scale.setScalar(scale)
   gun.position.set(x,y+.075,.97).sub(bounds.getCenter(new T.Vector3()).multiplyScalar(scale))
   display.add(gun)
  }
  const c=screen.image.getContext('2d')
  c.fillStyle='#051920';c.fillRect(0,0,512,320)
  c.fillStyle='#71e9f8';c.font='bold 39px monospace';c.fillText('MOUNT DIAGNOSTICS',23,58)
  c.fillStyle='#eefbff';c.font='bold 68px Arial';c.fillText(list.length+(list.length===1?' TYPE':' TYPES'),23,153)
  c.fillStyle='#6cebb6';c.font='bold 31px monospace';c.fillText(list.length===1?list[0][1].toUpperCase():list.length?'LINK ACTIVE':'STANDBY',24,285,461)
  for(let i=0;i<clamps.length;i++){c.fillStyle=i<list.length?'#78e5c9':'#254553';c.fillRect(24+i*16.5,187,12,38)}
  screen.needsUpdate=true
 }
}
