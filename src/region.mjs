// Y-up. The centreline of every road and bridge is shared by terrain, routing and radar.
export const EDGE=1000, TILE=80
export const roads=[-360,0,520],crossings=[-570,-246,14,442,804]
export const sites=[
 {name:'Bridgehead',x:0,z:-27}, {name:'North works',x:0,z:-246},
 {name:'West relay',x:-360,z:14},{name:'East depot',x:520,z:-246},
 {name:'South yard',x:0,z:442},{name:'High pass',x:-360,z:-570},
 {name:'Far station',x:520,z:804}
]
export const river=x=>-68+19*Math.sin(x*.009)*Math.sin((x+360)*.007)*Math.sin((x-520)*.008)
const {abs,min,max,sin,cos,hypot,imul,floor}=Math
export function hash(x,z){
 let n=imul(x,19349663)^imul(z,73856093)
 n=imul(n^(n>>>16),0x45d9f3b)
 return ((n^(n>>>16))>>>0)/4294967296
}
function smooth(t){return t*t*(3-2*t)}
export function fade(a,b,x){return smooth(min(1,max(0,(x-a)/(b-a))))}
function noise(x,z){
 const i=floor(x),j=floor(z),u=smooth(x-i),v=smooth(z-j)
 return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v
}
export const xroad=x=>min(abs(x+360),abs(x),abs(x-520))
export const zroad=z=>min(abs(z+570),abs(z+246),abs(z-14),abs(z-442),abs(z-804))
export const roadDist=(x,z)=>min(xroad(x),zroad(z))
export const bank=(x,z)=>abs(z-river(x))
export const onBridge=(x,z)=>xroad(x)<7.25&&bank(x,z)<22
export const safe=(x,z)=>abs(x)<19&&z>=7&&z<=55
export function elevation(x,z){
 const edge=bank(x,z)
 if(edge<20)return -4.6*(1-fade(11,20,edge))
 const d=roadDist(x,z)
 const s=max(abs(x)-33,abs(z-4)-53)
 if(s<=0||d<8)return 0
 const w=fade(7,86,d),knolls=noise(x/56+13,z/56+2)
 const ridge=1-abs(noise(x*.0063,z*.0063+22)*2-1)
 let y=1.5+3*noise(x/19,z/19)+7*knolls+
      w*(13+58*ridge**3+25*noise(x/33,z/33)+8*noise(x/11,z/11))
 const rise=fade(0,31,s)*fade(8,53,d)*fade(20,55,edge)
 return rise*y+fade(0,16,s)*fade(7,15,d)*fade(20,32,edge)*(.55*sin(x*.24+z*.17)+.36*cos(z*.4))
}
// Triangular interpolation matches the rendered two-metre heightfield even on steep banks.
export function ground(x,z){
 if(onBridge(x,z))return 0
 const i=floor(x/2)*2,j=floor(z/2)*2,u=(x-i)/2,v=(z-j)/2
 const b=elevation(i+2,j),c=elevation(i,j+2)
 return u+v<=1?elevation(i,j)*(1-u-v)+u*b+v*c:elevation(i+2,j+2)*(u+v-1)+(1-v)*b+(1-u)*c
}
export const buildings=[],solids=[]
function block(x,z,w,d,h,y=0){solids.push({x,z,w:w*.5,d:d*.5,h:h+y,y})}
function place(name,x,z,yaw=0,w=0,d=0,h=0){
 const y=ground(x,z)
 buildings.push({name,x,z,y,yaw,scale:1})
 if(w)block(x,z,w,d,h,y)
}
place('Hangar',0,34)
block(0,45.5,31,1.3,12)
for(const s of [-1,1]){
 block(s*15,34,1.7,24,12);block(s*12,22.5,8.5,1.7,10)
 block(s*12,38,5,6,4);block(s*7,-68,1.1,44,1.5)
 for(let i=0;i<4;i++)place('Barrier',s*9,10-i*5,Math.PI/2,1,4.6,1.3)
 place('Lamp',s*8,19,s==1?0:Math.PI,.62,.62,10)
 place('Lamp',s*11.9,-12,s==1?Math.PI:0,.62,.62,10)
}
place('Control',-19,-18,Math.PI*.78,7,7,16)
place('Relay',-28,-33,0,3.6,3.6,34)
place('Cargo1',-14,-8,.14,6,3.1,3)
place('Cargo0',15,-12,.16,6,3.1,3)
place('Cargo2',20,-8,Math.PI/2,2.5,6,3)
place('Cargo1',17,-39,0,6,2.6,3)
for(let k=0;k<3;k++)place('Tank',27,-19-10*k,0,8,8,15)
for(const x of roads){
 place('Truss',x,-68)
 if(x!==0)for(const s of [-1,1])block(x+s*7,-68,1.1,44,1.5)
 for(let z=-950;z<=960;z+=100)if(abs(z+2)>65)place('Lamp',x-8,z,0,.5,.5,10)
}
for(const p of sites.slice(1)){
 place('Control',p.x-24,p.z+9,Math.PI,7,7,16)
 place('Relay',p.x-29,p.z-6,0,3,3,36)
 for(let i=0;i<3;i++){
  place('Tank',p.x+27,p.z+i*10-10,0,8,8,15)
  place('Cargo'+i,p.x+12,p.z+13+i*4,0,6,2.6,3)
  place('Barrier',p.x-11,p.z-12-5*i,Math.PI/2,1,4.6,1.3)
 }
}
export function biome(i,j){
 let id=0
 const next=()=>hash(i*531+id++*341,j*2567+53)
 const things=[]
 for(let n=0;n<186;n++){
  const x=(i+next())*TILE,z=(j+next())*TILE
  if(roadDist(x,z)<9||onBridge(x,z)||bank(x,z)<16||
     (abs(x)<34&&abs(z-4)<53)||sites.some(s=>abs(s.x-x)<33&&abs(s.z-z)<32))continue
  const y=ground(x,z),r=next(),rock=r<.23||y>64
  const scale=rock?.6+next()**3*(y>26?10:4):.49+next()*.95
  if(!rock&&noise(x/36+8,z/36)>.7)continue
  things.push({name:(rock?'Stone':'Fir')+floor(next()*3),x,y:y-(rock?.13*scale:.29),z,yaw:r*37,scale,rock})
 }
 // Small riverbank stands outside the combat lanes.
 for(const [x,z,scale] of [[-16.8,-44,.98],[-19.4,-46.2,1.34],[-13.9,-47.2,.69],[-23.7,-44.8,.78],[-31.5,-40,1.42],[-28.4,-42,.85],[13.3,-45.7,.9],[17.1,-44,1.34],[21.4,-45.2,.76],[23.4,-42,1.16],[32,-38,1.02]]){
  if(floor(x/TILE)===i&&floor(z/TILE)===j)
   things.push({name:'Fir'+floor(hash(x,z)*3),x,y:ground(x,z)-.15,z,yaw:x,scale,rock:false})
 }
 return things
}
export function pushOut(pos,boxes,extra=.94){
 for(const b of boxes){
  let dx=pos.x-b.x,dz=pos.z-b.z
  const ox=b.w+extra-abs(dx),oz=b.d+extra-abs(dz)
  if(ox<=0||oz<=0||pos.y>b.h+.2)continue
  if(ox<oz)pos.x+=dx<0?-ox:ox
  else pos.z+=dz<0?-oz:oz
 }
}
export function moveOnLand(pos,old,near,lift){
 pos.y=old.y+lift
 pushOut(pos,solids);pushOut(pos,near,.63)
 const y=ground(pos.x,pos.z)
 if(y< -1.65||y-old.y>max(.53,1.24*hypot(pos.x-old.x,pos.z-old.z))){
  pos.copy(old);return
 }
 pos.y=y
}
export function obstructed(a,b,near=[]){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
 let t=1
 for(const list of [solids,near])for(const o of list){
  if(o.x+o.w<min(a.x,b.x)||o.x-o.w>max(a.x,b.x)||o.z+o.d<min(a.z,b.z)||o.z-o.d>max(a.z,b.z))continue
  const x1=(o.x-o.w-a.x)/(dx||1e-8),x2=(o.x+o.w-a.x)/(dx||1e-8)
  const z1=(o.z-o.d-a.z)/(dz||1e-8),z2=(o.z+o.d-a.z)/(dz||1e-8)
  const y1=(o.y-a.y)/(dy||1e-8),y2=(o.h-a.y)/(dy||1e-8)
  const start=max(0,min(x1,x2),min(z1,z2),min(y1,y2))
  if(start<min(t,max(x1,x2),max(z1,z2),max(y1,y2)))t=start
 }
 const steps=Math.ceil(hypot(dx,dz)/1.6)
 for(let i=1;i/steps<t;i++)if(ground(a.x+dx*i/steps,a.z+dz*i/steps)>a.y+dy*i/steps){t=i/steps;break}
 return t
}
