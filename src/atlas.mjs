import {crossing} from './crossing.mjs'
import {locations,climate,districts,shore,channel,routes,EDGE,regionAt} from './world.mjs'
import {noise,elevation} from './region.mjs'
const anchors=[[0,0],[-26000,-24800],[0,-31500],[24400,-26000],[-30000,0],[29600,0],[-24600,23800],[0,26300],[25200,24800]]
const width=880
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
export function installAtlas(travel,mission,posts=[]){
 const $=id=>document.getElementById(id),canvas=$('atlas'),c=canvas.getContext('2d'),sel=$('mapRegion')
 const view={x:0,z:0,r:EDGE+800},base=relief(view),hint=$('chartHint'),drop=$('landHere')
 districts.forEach((name,i)=>sel.add(new Option(name,i)))
 let pilot,hits=[],chosen=-1
 const sx=x=>440+(x-view.x)*440/view.r,sz=z=>440+(z-view.z)*440/view.r
 function line(color,weight){c.lineWidth=weight;c.strokeStyle=color;c.stroke()}
 function dot(x,z,n,color){c.beginPath();c.arc(x,z,n,0,Math.PI*2);c.fillStyle=color;c.fill()}
 function label(s,x,z,size,color){
  c.font='bold '+size+'px Arial';c.fillStyle=color;c.strokeStyle='#0b1b23';c.lineWidth=7
  c.strokeText(s,x,z);c.fillText(s,x,z)
 }
 function draw(){
  hits=[]
  c.drawImage(base,0,0,width,width)
  c.lineJoin='round';c.lineCap='round';c.textAlign='center';c.textBaseline='middle'
  c.beginPath()
  for(let i=0;i<=width;i+=2)c.lineTo(i,sz(channel(view.x+(i-440)*view.r/440)))
  line('#4caabe',Math.max(4,24*440/view.r))
  c.beginPath()
  for(const road of routes){
   c.moveTo(sx(road[0][0]),sz(road[0][1]))
   for(const [x,z] of road)c.lineTo(sx(x),sz(z))
  }
  line('#172624aa',5);line('#ffdd99',2.4)
  c.beginPath()
  for(let i=1;i<8;i++){c.moveTo(i*110,0);c.lineTo(i*110,880);c.moveTo(0,i*110);c.lineTo(880,i*110)}
  line('#d6edff30',1.5)
  for(const a of locations)dot(sx(a.x),sz(a.z),5,'#ffefba')
  for(const a of locations)if(posts.some(post=>post.post===a.name)){
   c.beginPath();c.arc(sx(a.x),sz(a.z),12,0,Math.PI*2);line('#6df2ae',5)
  }
  for(const b of mission.roads)for(const u of b.units)if(u.hp){
   dot(sx(u.x),sz(u.z),7,'#101b27')
   dot(sx(u.x),sz(u.z),4,u.side==='X'?'#72eaff':'#ff8566')
  }
  if(pilot){
   const x=sx(pilot.x),z=sz(pilot.z)
   dot(x,z,15,'#001821');dot(x,z,11,'#52ecff');dot(x,z,5,'#fff')
  }
  districts.forEach((name,i)=>{
   const [x,z]=anchors[i],u=sx(x),v=sz(z)-30,n=mission.regional(i)
   label(name,u,v,31,i===chosen?'#ffb173':'#fff')
   const w=c.measureText(name).width/2+10
   hits.push({x:u,z:v,w,h:48,i})
   label('X '+n.X,u-42,v+36,25,'#89eeff')
   label('Z '+n.Z,u+42,v+36,25,'#ff937c')
  })
  const boss=mission.boss
  if(boss?.hp)label('BOSS',sx(boss.x),sz(boss.z)-13,25,'#ff6d82')
  label('N ↑',828,42,28,'white')
  const len=10000*440/view.r
  c.beginPath();c.moveTo(32,835);c.lineTo(32,847);c.lineTo(32+len,847);c.lineTo(32+len,835);line('white',4)
  label('10 km',32+len/2,811,25,'white')
 }
 function open(i){
  chosen=i;sel.value=String(i)
  const end=mission.result
  sel.disabled=!!end;drop.hidden=!!end
  const from=pilot&&regionAt(pilot.x,pilot.z)
  const road=pilot&&i>=0&&i!==from
  const convoy=mission.escort
  const intercept=convoy?.left&&convoy.from===from&&convoy.to===i
  drop.disabled=i<0||!!(road&&!crossing(mission.roads,from,i))||!!(road&&convoy?.left&&!intercept)
  drop.textContent=i<0?'Choose a region':(intercept?'Intercept → ':road?'Take road → ':pilot?'Next patrol · ':'Land in ')+districts[i]
  if(end)hint.textContent='Final troop positions'
  else if(i<0)hint.textContent='Select a region on the map or in the list.'
  else{
   const n=mission.regional(i)
   hint.textContent=districts[i]+'  ·  '+n.X+' FrameX  /  '+n.Z+' FrameZ'
   if(mission.boss?.hp&&mission.boss.site.region===i)hint.textContent+=' · Boss active'
   else if(mission.enemy&&!n[mission.enemy])hint.textContent+='  ·  Clear'
  }
  if(!end&&road)hint.textContent=drop.disabled?(convoy?.left?'Intercept first on the road to '+convoy.name+'.':'Choose a bordering region first.'):'Follow the cyan marker for 248 m to enter '+districts[i]+'. '+(intercept?'Stop all three runners before time runs out.':'')
  if(!end&&onRoad){drop.disabled=true;drop.textContent='Crossing in progress';hint.textContent='Resume to continue to '+onRoad.name+'.'}
  draw()
 }
 let onRoad
 sel.onchange=()=>open(Number(sel.value))
 drop.onclick=()=>{if(chosen>=0&&!mission.result)travel(chosen)}
 canvas.onclick=e=>{
  if(mission.result)return
  const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*width/b.width,z=(e.clientY-b.top)*width/b.height
  const hit=hits.find(a=>Math.abs(a.x-x)<a.w&&Math.abs(a.z-z)<a.h)
  const X=(x-440)*view.r/440,Z=(z-440)*view.r/440
  if(hit||shore(X,Z)>0)open(hit?.i??regionAt(X,Z))
 }
 return {show(p,route){
  onRoad=route
  pilot=p
  $('mapPosition').textContent=p?'Current region  /  '+districts[regionAt(p.x,p.z)]:'Landing region'
  districts.forEach((name,i)=>{
   const n=mission.regional(i)
   sel.options[i+1].textContent=(mission.boss?.hp&&mission.boss.site.region===i?'BOSS · ':'')+name+'   ·   X '+n.X+'   /   Z '+n.Z
  })
  open(p&&mission.escort?.left?mission.escort.to:-1)
 }}
}
