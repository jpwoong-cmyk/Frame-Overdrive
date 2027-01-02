import {routes,shore,spans,channel} from './world.mjs'
import {buildings,river,biome,hash,ground} from './region.mjs'
const pi=Math.PI,tau=2*pi
const blue='#57e8ff',red='#ff674e',gold='#ffc752'
function circle(c,x,z,r,col){
 c.fillStyle=col;c.beginPath();c.arc(x,z,r,0,tau);c.fill()
}
function line(c,x,z,a,b,t,col){
 c.lineWidth=t;c.strokeStyle=col;c.beginPath();c.moveTo(x,z);c.lineTo(a,b);c.stroke()
}
function roadsOn(c,scale,x,z,w,detail){
 c.fillStyle=detail?'#526749':'#152a2a'
 c.fillRect(x-w,z-w,w*2,w*2)
 const size=detail?4:Math.max(6,Math.floor(w/44))
 for(let i=Math.floor((x-w)/size);i<=(x+w)/size;i++)for(let j=Math.floor((z-w)/size);j<=(z+w)/size;j++){
  let X=i*size,Z=j*size
  if(shore(X,Z)<0){c.fillStyle=detail?"#367688":"#287187";c.fillRect(X,Z,size+.1,size+.1);continue}
  const h=ground(X,Z)
  if(detail){
   c.fillStyle='rgba(179,185,118,'+(hash(i,j)*.094+Math.min(.22,h/243))+')'
   c.fillRect(X,Z,size+.1,size+.1)
  }else{
   c.fillStyle='rgba(159,199,177,'+(Math.max(0,Math.floor(h/14)*.033))+')';c.fillRect(X,Z,size,size)
  }
 }
 c.lineWidth=detail?24:Math.max(24,3/scale);c.strokeStyle=detail?'#367688':'#287187';c.beginPath()
 for(let i=x-w;i<x+w+7;i+=6)c.lineTo(i,river(i))
 c.stroke()
 const tw=detail?11:Math.max(11,1.3/scale)
 c.beginPath()
 for(const route of routes)for(let k=1;k<route.length;k++){
  const [a,b]=route[k-1],[u,v]=route[k]
  if(Math.min(a,u)>x+w+9||Math.max(a,u)<x-w-9||Math.min(b,v)>z+w+9||Math.max(b,v)<z-w-9)continue
  c.moveTo(a,b);c.lineTo(u,v)
 }
 c.lineCap='round'
 for(const s of detail?[13,11]:[tw]){
  c.strokeStyle=detail?s===13?'#938671':'#545c5e':'#7c9993'
  c.lineWidth=s;c.stroke()
 }
 if(detail){
  c.setLineDash([2,2]);c.lineWidth=.12;c.strokeStyle='#d1ac64';c.stroke();c.setLineDash([])
  for(const X of spans)for(let s of [-1,1]){
   const h=channel(X)
   line(c,X+s*7,h-22,X+s*7,h+22,.64,'#be4f24')
  }
  c.fillStyle='#7c8580';c.fillRect(-17,13,34,35)
  for(const b of buildings){
   if(Math.abs(b.x-x)>w+12||Math.abs(b.z-z)>w+12||b.name==='Hangar'||b.name==='Truss')continue
   c.save();c.translate(b.x,b.z);c.rotate(-b.yaw)
   const [a,d,color]=b.name.includes('Cargo')?[6,2.6,['#aa5339','#437881','#b78b43'][+b.name.slice(-1)]]:b.name==='Barrier'?[4.6,1,'#ccc7ac']:b.name==='Control'?[8,7,'#8a999b']:b.name==='Relay'?[3,3,'#ac5541']:[.75,.75,'#393e44']
   if(b.name==='Tank'){
    for(const [r,h] of [[4.4,'#263234'],[4,'#a3aaa5'],[3.3,'#646e6c'],[3,'#9da298']])circle(c,0,0,r,h)
   }else{
    c.fillStyle='#15232166';c.fillRect(-a/2+1,-d/2+.84,a,d)
    c.fillStyle=color;c.fillRect(-a/2,-d/2,a,d);c.strokeStyle='#202c2d';c.lineWidth=.16;c.strokeRect(-a/2,-d/2,a,d)
    for(let s=0;s<a-1;s+=.6)line(c,-a/2+.5+s,-d/2+.16,-a/2+.5+s,d/2-.16,.14,'#ffffff48')
   }
   c.restore()
  }
  for(const s of [-1,1]){
   line(c,s*15,22,s*15,46,1.6,'#24333d');line(c,s*15,22,s*8,22,1,'#d46536')
   line(c,s*5,23,s*5,44,.17,'#ffae37')
  }
  line(c,-15,46,15,46,1.4,'#26323a')
  c.font='bold 2px Arial';c.fillStyle='#fff';c.textAlign='center';c.fillText('HQ   /   01',0,40)
  for(let i=Math.floor((x-w)/80);i<=(x+w)/80;i++)for(let j=Math.floor((z-w)/80);j<=(z+w)/80;j++){
   for(const o of biome(i,j)){
    const r=(o.rock?.87:1.65)*o.scale
    circle(c,o.x+.87*r,o.z+.42*r,r,'#0c242948')
    circle(c,o.x,o.z,r,o.rock?'#79796b':'#213f37')
    circle(c,o.x-r*.21,o.z-r*.22,r*.68,o.rock?'#969687':'#386044')
    if(!o.rock)circle(c,o.x-r*.31,o.z-r*.39,r*.36,'#53774c')
   }
  }
 }else{
  const spacing=w>300?200:20
  for(let offset=-w;offset<w;offset+=spacing){
   const i=Math.floor((x+offset)/spacing)*spacing,j=Math.floor((z+offset)/spacing)*spacing
   line(c,i,z-w,i,z+w,.66/scale,'#abf2f522')
   line(c,x-w,j,x+w,j,.66/scale,'#abf2f522')
  }
 }
}
export function chart(el,sim,angle){
 const c=el.getContext('2d'),u=el.width/2
 const p=sim.me.position,scale=u/73
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,u*2,u*2)
 c.save();c.translate(u,u)
 {c.rotate(-angle);c.beginPath();c.arc(0,0,u,0,tau);c.clip()}
 c.scale(scale,scale)
 c.translate(-p.x,-p.z)
 roadsOn(c,scale,p.x,p.z,112,false)
 c.restore()
 function point(v){
  const a=-angle,x=scale*(v.x-p.x),z=scale*(v.z-p.z)
  return [u+x*Math.cos(a)-z*Math.sin(a),u+z*Math.cos(a)+x*Math.sin(a)]
 }
 {
  for(let n=1;n<=2;n++){c.beginPath();c.arc(u,u,n*u*.485,0,tau);c.strokeStyle='#c3eced55';c.lineWidth=1.4;c.stroke()}
  c.fillStyle='#8fdfec1f';c.beginPath();c.moveTo(u,u);c.lineTo(18,14);c.lineTo(302,14);c.fill()
  c.fillStyle='#fff';c.font='bold 21px Arial';c.textAlign='center';c.fillText('N',u-130*Math.sin(angle),u-130*Math.cos(angle)+7)
  for(const b of sim.troops)if(b.hp){
   const [x,z]=point(b.position)
   circle(c,x,z,11,'#0a1619');circle(c,x,z,8,b.guard?'#7ef0ae':b.side==='X'?blue:red)
  }
  for(const a of sim.wildlife?.active||[])if(a.root.visible)circle(c,...point(a.position),4,'#ffdc89')
  const boss=sim.mission?.boss
  if(sim.route){
   const escort=sim.troops.find(t=>t.hp&&t.unit?.escort)
   const [x,y]=point(escort?.position||sim.route.gate)
   const k=Math.min(1,(u-23)/Math.max(1,Math.hypot(x-u,y-u)))
   c.fillStyle=escort?'#ffd588':'#7dfffc';c.font='bold 34px Arial'
   c.fillText(escort?'!':'◆',u+(x-u)*k,u+(y-u)*k+11)
  }else if(boss?.hp){
   const [x,y]=point(boss),k=Math.min(1,(u-22)/Math.max(1,Math.hypot(x-u,y-u)))
   c.fillStyle='#ff3858';c.fillText('B',u+(x-u)*k,u+(y-u)*k+7)
  }
  for(const t of sim.loot)circle(c,...point(t.position),t.kind==='armour'?9:6,t.kind==='armour'?'#57f5ff':gold)
  const [x,z]=point({x:0,z:34});c.fillStyle='#fff';c.font='bold 24px Arial';c.fillText('H',x,z+8)
 }
 const [x,z]=point(p)
 const v=sim.me.velocity
 if(v&&Math.hypot(v.x,v.z)>.25){
  c.save();c.translate(x,z);c.rotate(Math.atan2(v.x,-v.z)-angle)
  line(c,0,-18,0,-61,4,blue);line(c,0,-61,-9,-51,4,blue);line(c,0,-61,9,-51,4,blue);c.restore()
 }
 c.save();c.translate(x,z);
 c.beginPath();c.moveTo(0,-17);c.lineTo(12,13);c.lineTo(0,8);c.lineTo(-12,13);c.closePath()
 c.fillStyle='#fff';c.strokeStyle='#162733';c.lineWidth=3;c.stroke();c.fill();c.restore()
}
// Canvas-only tactical view for browsers without GPU access.
export function planView(canvas){
 const c=canvas.getContext('2d'),tile=document.createElement('canvas')
 let ox=1e4,oz=1e4,old=0
 return (sim,w,h)=>{
  const p=sim.me.position,s=Math.min(w/52,h/77),size=Math.ceil(Math.max(w,h)*1.35)
  if(old!==size||Math.hypot(p.x-ox,p.z-oz)*s>.14*size){
   old=size;ox=p.x;oz=p.z;tile.width=tile.height=size
   const f=tile.getContext('2d');f.setTransform(s,0,0,s,size/2-p.x*s,size/2-p.z*s)
   roadsOn(f,s,p.x,p.z,size/s/2,true)
  }
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#547149';c.fillRect(0,0,w,h)
  c.drawImage(tile,(ox-p.x)*s+w/2-size/2,(oz-p.z)*s+h*.64-size/2)
  c.setTransform(s,0,0,s,w/2-p.x*s,h*.64-p.z*s)
  for(const b of [sim.me,...sim.troops]){
   if(!b.hp)continue
   const a=b.position,k=b.isMe?1.48:1.12
   const color=b.isMe?'#eff4f0':b.guard?'#7ef0ae':b.side==='X'?blue:red
   circle(c,a.x+.5,a.z+.42,1.71*k,'#10212785')
   c.save();c.translate(a.x,a.z);c.rotate(Math.PI-b.facing);c.scale(k,k)
   circle(c,0,0,1.53,'#15252b')
   for(const t of [-1,1]){
    c.fillStyle='#1f303a';c.fillRect(t*1.18-.62,-.74,1.24,1.68)
    c.fillStyle=color;c.fillRect(t*1.18-.45,-.68,.9,1.26)
    c.fillStyle='#445767';c.fillRect(t*1.18-.3,.28,.6,.22)
   }
   c.fillStyle='#1b2427';c.fillRect(.92,-2.87,.44,2.27);c.fillStyle='#acb8b3';c.fillRect(1,-2.62,.27,1.7)
   circle(c,0,0,.96,color);circle(c,0,-.12,.66,'#2d414a');c.fillStyle='#a5efff';c.fillRect(-.44,-.55,.88,.3)
   if(b.flash>.2)circle(c,0,0,1.4,'#ffffff99')
   c.restore()
  }
  for(const t of sim.loot){circle(c,t.position.x,t.position.z,1.15,'#12232d');circle(c,t.position.x,t.position.z,.89,t.kind==='armour'?'#57f5ff':gold)}
  for(const t of sim.visibleRounds){
   const a=t.from.clone().lerp(t.point,.67)
   line(c,a.x,a.z,t.point.x,t.point.z,.19,t.shooter.side==='X'?blue:'#ffad63')
   circle(c,t.point.x,t.point.z,.34,'#fff8ba')
  }
  return a=>[w/2+(a.x-p.x)*s,h*.64+(a.z-p.z)*s]
 }
}

