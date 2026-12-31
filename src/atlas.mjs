import {locations,climate,districts,shore,channel,routes,EDGE,regionAt} from './world.mjs'
import {noise,elevation} from './region.mjs'
import {landing} from './landing.mjs'
const anchors=[[0,0],[-26000,-24800],[0,-31500],[24400,-26000],[-30000,0],[29600,0],[-24600,23800],[0,26300],[25200,24800]]
const width=880
const km=n=>(n/1000).toFixed(1)
const coords=p=>km(Math.abs(p.x))+(p.x<0?' W':' E')+'  ·  '+km(Math.abs(p.z))+(p.z<0?' N':' S')+' km'
function viewport(id){
 if(id<0)return {x:0,z:0,r:EDGE+800}
 if(id===0)return {x:40,z:117,r:900}
 const pts=locations.filter(p=>p.region===id)
 const mid=k=>{const v=pts.map(p=>p[k]);return (Math.max(...v)+Math.min(...v))/2}
 const x=mid('x'),z=mid('z')
 return {x,z,r:Math.max(...pts.map(p=>Math.max(Math.abs(p.x-x),Math.abs(p.z-z))))+3500}
}
// Sample a coarse relief once per view. Roads, water, sites and the pilot use world coordinates.
function relief({x,z,r}){
 const n=440,layer=document.createElement('canvas')
 layer.width=layer.height=n
 const c=layer.getContext('2d'),im=c.createImageData(n,n),data=im.data,h=new Float32Array(n)
 const step=r*2/n
 for(let j=0;j<n;j++){
  let last=0
  for(let i=0;i<n;i++){
   const X=x-r+(i+.5)*step,Z=z-r+(j+.5)*step,d=shore(X,Z)
   const k=4*(i+j*n)
   if(d<0){
    const t=Math.exp(d/Math.min(r*.085,1950))
    data[k]=12+22*t;data[k+1]=37+61*t;data[k+2]=55+69*t
   }else{
    const [ice,sand,ash,wood,iron,gold,marsh,coastal]=climate(X,Z)
    const y=r<2000?elevation(X,Z)*.36:noise(X/3300,Z/3300)*51+noise(X/940,Z/940)*24+noise(X/360,Z/360)*11+noise(X/130,Z/130)*6
    const l=Math.max(-36,Math.min(43,((i?y-last:0)+(j?y-h[i]:0))*Math.min(4,750/step)))+y*.63-20+Math.max(0,1-d/(step*2))*30
    last=h[i]=y
    data[k]=76+ice*93+sand*84+ash*40-wood*32-iron*6+gold*53-marsh*19+coastal*13+l
    data[k+1]=107+ice*80+sand*6-ash*25+wood*3+gold*5-iron*12+l
    data[k+2]=79+ice*119-sand*12-ash*11+wood*3+iron*13-gold*16+marsh*10+coastal*19+l
   }
   data[k+3]=255
  }
 }
 c.putImageData(im,0,0)
 return layer
}
export function installAtlas(travel){
 const $=id=>document.getElementById(id),canvas=$('atlas'),c=canvas.getContext('2d'),list=$('travel'),sel=$('mapRegion')
 const cache=new Map(),hint=$('chartHint'),drop=$('landHere')
 districts.forEach((name,i)=>sel.add(new Option(name,i)))
 let id=-1,pilot,hits=[],view,chosen
 const sx=x=>440+(x-view.x)*440/view.r,sz=z=>440+(z-view.z)*440/view.r
 function line(color,weight){c.lineWidth=weight;c.strokeStyle=color;c.stroke()}
 function dot(x,z,n,color){c.beginPath();c.arc(x,z,n,0,Math.PI*2);c.fillStyle=color;c.fill()}
 function label(s,x,z,size,color){
  c.font='bold '+size+'px Arial';c.fillStyle=color;c.strokeStyle='#0b1b23';c.lineWidth=7
  c.strokeText(s,x,z);c.fillText(s,x,z)
 }
 function draw(){
  hits=[]
  if(!cache.has(id))cache.set(id,relief(view))
  c.drawImage(cache.get(id),0,0,width,width)
  c.lineJoin='round';c.lineCap='round';c.textAlign='center';c.textBaseline='middle'
  c.beginPath()
  for(let i=0;i<=width;i+=2)c.lineTo(i,sz(channel(view.x+(i-440)*view.r/440)))
  line('#4caabe',Math.max(4,24*440/view.r))
  c.beginPath()
  for(const road of routes){
   c.moveTo(sx(road[0][0]),sz(road[0][1]))
   for(const [x,z] of road)c.lineTo(sx(x),sz(z))
  }
  line('#172624aa',id===0?9:5);line('#ffdd99',id===0?5:2.4)
  c.beginPath()
  for(let i=1;i<8;i++){c.moveTo(i*110,0);c.lineTo(i*110,880);c.moveTo(0,i*110);c.lineTo(880,i*110)}
  line('#d6edff30',1.5)
  for(const a of locations)dot(sx(a.x),sz(a.z),5,'#ffefba')
  if(id===-1)districts.forEach((name,i)=>{
   const [x,z]=anchors[i],u=sx(x),v=sz(z)-30
   label(name,u,v,31,'#fff')
   hits.push({x:u,z:v,w:c.measureText(name).width/2+9,h:55,act:()=>open(i)})
  })
  else{
   let n=0
   locations.forEach((a,i)=>{
    if(a.region!==id)return
    const x=sx(a.x),z=sz(a.z)
    dot(x,z,30,'#11222c');dot(x,z,25,'#ffcc6a')
    c.font='bold 32px Arial';c.fillStyle='#0d1b23';c.fillText(++n,x,z+2)
    hits.push({x,z,w:40,h:40,act:()=>travel(i)})
   })
  }
  if(id<0)for(const a of locations)hits.push({x:sx(a.x),z:sz(a.z),w:15,h:15,act:()=>open(a.region)})
  const px=sx(pilot.x),pz=sz(pilot.z)
  dot(px,pz,15,'#001821');dot(px,pz,11,'#52ecff');dot(px,pz,5,'#fff')
  if(chosen){
   const x=sx(chosen.x),z=sz(chosen.z)
   dot(x,z,14,'#ff7447');line('#fff',4)
  }
  label('N ↑',828,42,28,'white')
  const dist=id<0?10000:id===0?200:3000,len=dist*440/view.r
  c.beginPath();c.moveTo(32,835);c.lineTo(32,847);c.lineTo(32+len,847);c.lineTo(32+len,835);line('white',4)
  label(dist>=1000?dist/1000+' km':dist+' m',32+len/2,811,25,'white')
 }
 function open(i){
  id=i;view=viewport(i);sel.value=String(i);chosen=null;drop.hidden=true;list.replaceChildren()
  $('overview').disabled=i===-1
  hint.textContent=(i<0?'Choose a region to see its outposts.':'Choose a numbered outpost to fast travel.')+' Tap open land to scout a landing.'
  if(i>=0)locations.forEach((p,k)=>{
   if(p.region!==i)return
   const btn=document.createElement('button')
   btn.textContent=(list.children.length+1)+'  '+p.name;btn.onclick=()=>travel(k);list.append(btn)
  })
  draw()
 }
 sel.onchange=()=>open(Number(sel.value));$('overview').onclick=()=>open(-1)
 drop.onclick=()=>{if(chosen)travel(chosen)}
 canvas.onclick=e=>{
  const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*width/b.width,z=(e.clientY-b.top)*width/b.height
  const hit=hits.find(a=>Math.abs(a.x-x)<a.w&&Math.abs(a.z-z)<a.h)
  if(hit)return hit.act()
  chosen=landing(view.x+(x-440)*view.r/440,view.z+(z-440)*view.r/440)
  drop.hidden=!chosen
  hint.textContent=chosen?districts[regionAt(chosen.x,chosen.z)]+'  /  '+coords(chosen):'No clear landing here. Try flatter ground inland.'
  draw()
 }
 return {show(p){pilot=p;$('mapPosition').textContent=districts[regionAt(p.x,p.z)]+'  ·  '+coords(p);open(-1)}}
}
