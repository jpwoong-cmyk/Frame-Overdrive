// Fixed survey in metres. X increases east, Z south. One copy for every pilot.
export const EDGE=50000
export const districts=['Kestrel Valley','Ironvale','Frostpeak','Meridian','Verdant Reach','Ashfall','Redstone Basin','Hollowlands','Tidebreak']
export const regionAt=(x,z)=>z< -13300?(x< -13500?1:x>13000?3:2):z>13600?(x< -13500?6:x>13000?8:7):x< -13500?4:x>13000?5:0
const {min,max,abs,floor,sin,cos,sqrt}=Math
export function smooth(a,b,x){const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
// The coastline uses low frequency warping, with four inland basins.
export const lakes=[[-22200,-19900,3700,1850],[18600,-7200,2100,3150],[-5400,23900,2480,4300],[26000,27300,3200,1750]]
export function shore(x,z){
 const a=x+2980*sin(z*.00018)+1250*sin(.00036*z+.7)+320*sin(z*.0017)
 const b=z+2500*sin(.00021*x+.3)+1700*cos(x*.00045)+490*cos(x*.0011+z*.0006)
 let d=min(49600-max(abs(x),abs(z)),46000-sqrt(a*a+b*b)+1750*sin((x+z)*.00047)+740*sin(x*.00126-z*.00131)+108*sin(z*.005+x*.002))
 for(let i=0;i<lakes.length;i++){
  const l=lakes[i],u=x-l[0],v=z-l[1]
  if(abs(u)>l[2]+2500||abs(v)>l[3]+2500)continue
  const h=u/l[2],k=v/l[3]
  d=min(d,(sqrt(h*h+k*k)-1)*min(l[2],l[3])+90*sin(x*.003+z*.002)+42*cos(z*.006))
 }
 return d
}
export const spans=[-28000,-12700,-360,0,520,14200,29500]
export function flow(x){
 if(abs(x)<1200)return -68+(1-smooth(1000,1200,abs(x)))*19*sin(x*.009)*sin((x+360)*.007)*sin((x-520)*.008)
 return -68+smooth(1200,7000,abs(x))*(2130*sin(x*.000237)+717*sin(x*.00065)+187*sin(x*.00165))
}
// Keep the crossing beds perpendicular to their trusses.
export function channel(x){
 if(abs(x)<1200)return flow(x)
 for(const a of [-28000,-12700,14200,29500])if(abs(x-a)<170)return flow(a)+(flow(x)-flow(a))*smooth(30,170,abs(x-a))
 return flow(x)
}
const nodes=[
 ['Bridgehead',0,-27,0,'bridge'],['North works',0,-246,0,'fuel'],['West relay',-360,14,0,'relay'],['East depot',520,-246,0,'freight'],['South yard',0,442,0,'yard'],['High pass',-360,-570,0,'pass'],['Far station',520,804,0,'station'],
 ['Iron gate',-28300,-26500,1,'yard'],['Foundry',-19600,-30700,1,'fuel'],['Salt pier',-22200,-22000,1,'freight'],['Fox ridge',-34400,-19300,1,'pass'],
 ['Frostline',-7700,-37200,2,'relay'],['White pass',3400,-28300,2,'pass'],['Glacier post',9100,-38500,2,'station'],['Icefall',-5200,-16400,2,'fuel'],
 ['Meridian',23500,-30200,3,'yard'],['East exchange',31400,-20400,3,'freight'],['Long signal',18600,-17700,3,'relay'],['Old terminal',27200,-24500,3,'station'],
 ['Cedar ford',-28000,channel(-28000)+88,4,'bridge'],['Timberline',-37200,-9200,4,'freight'],['Moss station',-18000,7200,4,'station'],['Raven crest',-31900,10300,4,'relay'],
 ['Cinder ford',29500,channel(29500)+90,5,'bridge'],['Smelter',37800,-7300,5,'fuel'],['Caldera',23100,8400,5,'pass'],['Blackwater',16300,-7200,5,'relay'],
 ['Red quarry',-27800,19300,6,'yard'],['Copper run',-17700,28600,6,'freight'],['Dust beacon',-27600,26700,6,'relay'],['Mesa gate',-20700,18700,6,'pass'],
 ['Hollow dam',-5400,19300,7,'fuel'],['South signal',-4200,37500,7,'relay'],['Lowland',8800,32300,7,'station'],['Oxide',6700,17300,7,'yard'],
 ['Tidebreak',25900,24900,8,'freight'],['South pier',27400,29500,8,'station'],['Windward',18400,31800,8,'relay'],['Cape watch',34400,17000,8,'pass']
]
export const locations=nodes.map(([name,x,z,region,kind])=>({name,x,z,region,kind}))
export const routes=[]
const cells=new Map(),size=320
const key=(x,z)=>floor(x/size)+floor(z/size)*512
function path(pts){
 routes.push(pts)
 for(let i=1;i<pts.length;i++){
  const [x,z]=pts[i-1],[a,b]=pts[i],u=a-x,v=b-z
  if(!u&&!v)continue
  const segment={x,z,u,v,q:1/(u*u+v*v)}
  for(let j=floor((min(z,b)-115)/size);j<=floor((max(z,b)+115)/size);j++)
   for(let k=floor((min(x,a)-115)/size);k<=floor((max(x,a)+115)/size);k++){
    const id=k+j*512
    if(!cells.has(id))cells.set(id,[])
    cells.get(id).push(segment)
   }
 }
}
export function roadDistance(x,z){
 const list=cells.get(key(x,z))
 if(!list)return 128
 let d=16384
 for(let i=0;i<list.length;i++){
  const a=list[i],u=x-a.x,v=z-a.z,t=min(1,max(0,(u*a.u+v*a.v)*a.q)),dx=u-t*a.u,dz=v-t*a.v
  d=min(d,dx*dx+dz*dz)
 }
 return sqrt(d)
}
for(const x of [-360,0,520])path([[x,-1050],[x,1050]])
for(const z of [-570,-246,14,442,804])path([[-1050,z],[1050,z]])
// Each settlement has a through lane, a flat apron and an open approach for arrival.
for(const s of locations.slice(7)){
 path([[s.x,s.z-47],[s.x,s.z+47]])
 path([[s.x-43,s.z],[s.x+43,s.z]])
}
function route(...ids){
 for(let i=1;i<ids.length;i++){
  const [a,b]=ids.slice(i-1,i+1).map(n=>Array.isArray(n)?n:[locations[n].x,locations[n].z])
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)
  const count=Math.ceil(length/170),line=[]
  for(let j=0;j<=count;j++){
   const t=j/count
   const offset=length<600?0:min(740,length*.055)*sin(Math.PI*t)**2*(sin(7*t+a[0]*.007)+.36*cos(18*t+b[1]))
   line.push([a[0]+t*dx-offset*dz/length,a[1]+t*dz+offset*dx/length])
  }
  path(line)
 }
}
route([0,-1050],14,12,11,8,7,10,20,[-28000,channel(-28000)-145],19,22,27,29,28,32,33,37,36,[30200,29600],38,23)
route(11,13,15,18,16,24,[29500,channel(29500)-120],23,25,35,38)
route(7,9,[-17100,-22100],14,17,18)
route(17,26,[14200,channel(14200)-130],[14200,channel(14200)+130],25,34,33)
route(12,15)
route(10,[-26700,-13000],[-12700,channel(-12700)-130],[-12700,channel(-12700)+130],21,30,28)
route(19,[-28000,2400],21,[-7000,5400],[-1050,804])
route(22,21)
route(27,30,31,34,[0,1050])
route(31,[-9000,19200],[-9300,25600],32)
route(34,35,[21600,25300],37)
route([1050,-570],[6400,-5300],26)
route([-1050,-570],[-7100,-4600],[-12700,channel(-12700)-130])
route([1050,804],[6900,4300],[14200,3400],[14200,channel(14200)+130])
// Climate weights are continuous across region borders.
export function climate(x,z){
 const north=1-smooth(-30000,-12000,z),east=smooth(11500,23100,x),west=1-smooth(-24000,-11500,x),south=smooth(12000,22000,z)
 return [north*(1-east)*(1-west),west*south,east*(1-south)*(1-north),west*(1-south)*(1-north),
  north*west,north*east,south*(1-west)*(1-east),south*east]
}
// Only nearby terrain queries need to know about an installation.
const lots=new Map()
for(const p of locations){
 if(p.region===0)continue
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
  const id=key(p.x+a*size,p.z+b*size)
  if(!lots.has(id))lots.set(id,[])
  lots.get(id).push(p)
 }
}
export function apron(x,z){
 const arr=lots.get(key(x,z))
 let d=512
 if(arr)for(const p of arr)d=min(d,max(abs(x-p.x),abs(z-p.z)))
 return d
}
