// Tileable surface library. R is eroded stone relief, G asphalt fissures,
// B mineral aggregate and A turbulent density. Generation only runs at build time.
const fs=require('node:fs')
const {floor,min,max,hypot,cos,sin,abs,PI}=Math
const N=1024
function surfaces(){
 const raw=Buffer.alloc(N*N*4)
 let seed=314456
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const random=Float32Array.from({length:N*N},()=>rand()*2-1)
 function field(x,y,n){
  const X=x*n,Y=y*n,i=floor(X),j=floor(Y),m=n-1
  let u=X-i,v=Y-j
  u=u*u*(3-2*u);v=v*v*(3-2*v)
  const a=i&m,b=(i+1)&m,c=(j&m)*N,d=((j+1)&m)*N
  return (random[a+c]*(1-u)+random[b+c]*u)*(1-v)+(random[a+d]*(1-u)+random[b+d]*u)*v
 }
 function octave(x,y,f,k=6,h=.57){
  let u=0,a=1
  for(let t=0;t<k;t++){u+=field(x,y,f)*a;f*=2;a*=h}
  return u
 }
 const byte=x=>min(255,max(0,x))
 const height=new Float32Array(N*N)
 for(let i=0;i<N*N;i++){
  const x=(i%N)/N,y=floor(i/N)/N
  const u=x+.028*octave(x+.32,y,8),v=y+.031*octave(y,x,8)
  let mass=0,h=.61,w=1
  for(let f=8;f<=512;f*=2){
   const ridge=1-abs(field(u,v,f))
   mass+=w*h*ridge*ridge
   w=min(1,.43+ridge);h*=.6
  }
  height[i]=mass+.12*field(u+v,v,32)+.077*field(u,v,256)
  raw[i*4+2]=byte(125+67*random[i]+47*field(x+.31,y,512)+41*field(y,x,256)+25*field(y,x,128)+42*(rand()-.5))&252
  raw[i*4+3]=byte(127+75*octave(u,v,4,8,.59))&252
 }
 for(let i=0;i<N*N;i++){
  const x=i%N,y=floor(i/N)
  const H=(a,b)=>height[((x+a)&1023)+((y+b)&1023)*N]
  const relief=(H(1,1)-H(-1,-1))*182+(H(4,3)-H(-4,-3))*62+(H(9,7)-H(-9,-7))*35
  raw[i*4]=byte(89+height[i]*56+relief+20*random[i])&252
 }
 function scar(x,y,angle,len,width,depth){
  const start=angle
  let target=start
  for(let k=0;k<len;k++){
   if(rand()<.1)target=start+(rand()-.5)*1.67
   angle=angle*.79+target*.21
   const a=angle+(rand()-.5)*1.85
   x+=cos(a);y+=sin(a)
   const rad=width*(.57+.7*rand())*(1-.61*k/len)
   for(let q=floor(x-3);q<x+4;q++)for(let t=floor(y-3);t<y+4;t++){
    const d=hypot(q-x,t-y)
    if(d>rad+1.4)continue
    const p=((q&1023)+(t&1023)*N)*4+1
    raw[p]=max(raw[p],byte((.85+rad-d)*245),byte((rad+1.4-d)*45))
   }
   if(depth&&rand()<.024)scar(x,y,angle+(rand()<.5?1:-1)*(.68+rand()),len*(.14+rand()*.19),width*.57,depth-1)
  }
 }
 for(let i=0;i<13;i++)scar(rand()*N,rand()*N,rand()*PI*2,120+rand()*510,.36+rand()*1.11,2)
 return raw
}
if(require.main===module){
 const {foliage}=require('./foliage.cjs')
 fs.writeFileSync(__dirname+'/surfaces.bin',Buffer.concat([foliage(),surfaces()]))
}
// A lossless, single-channel copy for Blender's material preview.
if(require.main===module){
 const {crc32,deflateSync}=require('node:zlib')
 const word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
 function chunk(kind,b){
  const block=Buffer.concat([Buffer.from(kind),b])
  return Buffer.concat([word(b.length),block,word(crc32(block))])
 }
 const mask=fs.readFileSync(__dirname+'/surfaces.bin')
 const rows=Buffer.alloc(N*(N+1))
 for(let y=0;y<N;y++)mask.copy(rows,1+(N-y-1)*(N+1),N*y,N*(y+1))
 fs.writeFileSync(__dirname+'/sprigs.png',Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([word(N),word(N),Buffer.from([8,0,0,0,0])])),
  chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]))
}
