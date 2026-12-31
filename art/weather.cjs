// Offline, deterministic lookup tables. Axes in the volume are east, south,
// height. Both horizontal axes wrap to support continuous weather advection.
const fs=require('node:fs')
const {floor,min,max,abs,sin,cos,sqrt,exp,PI}=Math
const sat=x=>min(1,max(0,x)),ease=x=>x*x*(3-2*x)
const blend=(a,b,f)=>a+(b-a)*f
const noiseTable=new Float32Array(1<<19)
let state=238702
for(let i=0;i<noiseTable.length;i++){
 state=(Math.imul(state,1664525)+1013904223)>>>0
 noiseTable[i]=state/2147483648-1
}
function sample(x,y,z,n){
 x*=n;y*=n;z*=n
 let X=floor(x),Y=floor(y),Z=floor(z)
 let f=ease(x-X),g=ease(y-Y),h=ease(z-Z)
 X=(X+n*3)%n;Y=(Y+3*n)%n
 let a=X*401,b=((X+1)%n)*401,c=Y*10979,d=((Y+1)%n)*10979
 const mask=noiseTable.length-1
 function line(k){
  return blend(blend(noiseTable[(a+c+k)&mask],noiseTable[(b+c+k)&mask],f),
               blend(noiseTable[(a+d+k)&mask],noiseTable[(b+d+k)&mask],f),g)
 }
 return blend(line(Z*3181),line((Z+1)*3181),h)
}
const N=192,H=36,area=N*N
function clouds(){
 const v=new Float32Array(area*H),rg=Buffer.alloc(v.length*2)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const u=i/N+.117,vv=j/N+.461
  const layer=.39*sample(u,vv,.388,4)+.28*sample(u,vv,.14,9)
  const x=u+.021*sample(u,vv,.9,14),y=vv+.024*sample(u,vv,.35,13)
  for(let k=1;k<H-1;k++){
   const t=k/(H-1),z=t*.156+.719
   // Flat condensation level, billowing tops and progressively finer erosion.
   const field=layer+.22*sample(x,y,z,13)+.18*sample(x,y,z,24)+.106*sample(x,y,z,48)+.065*sample(x,y,z,83)
   const erosion=.08*abs(sample(x,y,z,35))+.041*abs(sample(x,y,z,61))
   const height=.58*t**1.46+.37*(1-sat(t*10))+.18*max(0,(t-.85)/.15)
   v[k*area+j*N+i]=sat(.388+1.72*(field-height-erosion))
  }
 }
 function at(x,y,k){
  if(k>=H)return 0
  const X=floor(x),Y=floor(y),s=x-X,t=y-Y
  const a=(X+N)%N,b=(X+N+1)%N,c=k*area+((Y+N)%N)*N,d=k*area+((Y+N+1)%N)*N
  return blend(blend(v[c+a],v[c+b],s),blend(v[d+a],v[d+b],s),t)
 }
 let covered=0
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  let od=0,any=false
  for(let k=H-1;k>=0;k--){
   const idx=k*area+j*N+i
   if(v[idx]>.315)any=true
   if(v[idx]>.025){
    let sun=0
    for(let a=1;k+a<H&&sun<8;a++){
     const r=a*N*.156/H
     sun+=sat((at(i-r*.805,j-r*.46,k+a)-.261)*4)
    }
    rg[idx*2]=Math.round(255*v[idx])
    rg[idx*2+1]=Math.round(255*sat(.81*exp(-.394*sun)+.19*exp(-.16*od)))
   }
   od+=sat((v[idx]-.27)*4)
  }
  if(any)covered++
 }
 console.log('Cloud column coverage',covered/area)
 return rg
}
function water(){
 const m=512,data=Buffer.alloc(m*m*4),wave=new Float32Array(m*m)
 for(let j=0;j<m;j++)for(let i=0;i<m;i++){
  const x=i/m,y=j/m,a=sample(x,y,.681,6),b=sample(x,y,.325,8)
  const u=x+.019*b,v=y+.027*a
  const p=2*PI*(6*u+18*v)+b*1.9
  const t=2*PI*(-10*u+31*v)+a*1.53
  const s=2*PI*(17*u+57*v)+b*2.3
  const h=sin(p)*.42+sin(t)*.26+sin(s)*.092+.21*sample(u,v,.423,37)+.095*sample(u,v,.223,93)
  wave[j*m+i]=h
  data[(j*m+i)*4+2]=255*sat(.53+.432*a+.336*b+.15*h)
  data[(j*m+i)*4+3]=255*sat(.49+.43*sample(u,v,.91,33)+.291*sample(u,v,.3,64)+.18*sample(x,y,.44,153))
 }
 for(let j=0;j<m;j++)for(let i=0;i<m;i++){
  let idx=(j*m+i)*4
  data[idx]=255*sat(.5+(wave[j*m+(i+1)%m]-wave[j*m+(i+m-1)%m])*1.31)
  data[idx+1]=255*sat(.5+(wave[(j+1)%m*m+i]-wave[(j+m-1)%m*m+i])*.90)
 }
 return data
}
fs.writeFileSync(__dirname+'/weather.bin',Buffer.concat([clouds(),water()]))
