// Reproducible single-channel coverage and lighting for spruce boughs, grasses and distant crowns.
// 1024 square. The two lower UV cells hold one bough and a grass clump. Upper row holds four tree species.
const {sin,cos,sqrt,abs,max,min,PI,pow}=Math
function generator(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
function foliage(){
 const random=generator(173063)
 const data=Buffer.alloc(1024*1024)
 let X0,Y0,X1,Y1
 function region(x,y,w,h){X0=x+2;Y0=y+2;X1=x+w-3;Y1=y+h-3}
 function line(x,y,u,v,r,col){
  let dx=u-x,dy=v-y
  const n=Math.ceil(max(abs(dx),abs(dy))*1.4)+1
  dx/=n;dy/=n
  for(let i=0;i<=n;i++,x+=dx,y+=dy){
   const R=r*(1-.49*i/n)+.54
   for(let b=max(Y0,Math.ceil(y-R));b<=min(Y1,y+R);b++){
    for(let a=max(X0,Math.ceil(x-R));a<=min(X1,x+R);a++){
     const d=sqrt((x-a)**2+(y-b)**2),aa=min(1,max(0,1.55*(R-d)))
     const k=a+1024*b
     data[k]=data[k]*(1-aa)+col*aa
    }
   }
  }
 }
 function needle(x,y,angle,length,tone,weight){
  const A=cos(angle),B=sin(angle),L=length
  line(x,y,x+A*L,y+B*L,weight,tone*.56)
  for(let i=0;i<14;i++){
   const q=i*.067,side=i%2?1:-1,a=angle+side*(.23+.92*random())
   const l=L*(.19+.54*random())*(1-q*.65),X=x+q*A*L,Y=y+q*B*L
   line(X,Y,X+l*cos(a),Y+l*sin(a),weight*.75,min(255,tone*(.74+random()*.64)))
  }
 }
 region(0,0,512,512)
 line(256,0,252,498,7,85)
 for(let j=0;j<35;j++){
  const q=j/35,S=j%2?-1:1,y=25+q*454,x=256+6*sin(y*.033)
  const w=S*(112+76*sin(q*3.47))*(.51+.63*random())*sqrt(1-q)
  const h=(.28+.35*random())*abs(w)+9
  const L=abs(w),C=100+random()*95+q*38
  for(let k=0;k<14;k++){
   const t=k/14
   const X=x+t*w,Y=y+h*(.6*t+.4*t*t)
   line(X,Y,X+w/14,Y+h*(.6+t*.8)/14,2.24*(1-.72*t),78)
   const l=(.165+.25*random())*(L+27)*(1-.54*t)
   const a=PI/2-S*(.38+(k%2?.6:0)+random()*.29)
   needle(X,Y,a,l,C*(.75+.3*t),1.72)
   needle(X,Y,a+S*1.03,l*.74,C,1.18)
  }
 }
 for(let i=0;i<90;i++)needle(254+5*sin(i*.19),i*5.15+2,PI/2+(random()-.5)*1.63,20+39*random(),78+111*random(),1.6)
 // A mix of fine grasses and seed stalks, rooted at the base of the UV cell.
 region(512,0,512,512)
 for(let j=0;j<171;j++){
  const x=678+180*random(),len=55+325*random()**1.43
  const lean=(x-768)*.87+102*(random()-.5),bend=90*(random()-.5)
  const C=75+158*random(),w=1.1+random()*3.1
  const fx=t=>x+lean*t+bend*t*t
  const fy=t=>1+len*(t-.183*t*t)
  for(let i=0;i<8;i++)line(fx(i/8),fy(i/8),fx((i+1)/8),fy((i+1)/8),w*(1-i*.115),C*(.56+.058*i))
  if(j%13===0)needle(fx(1),fy(1),1.57-lean/340,32,218,1.36)
 }
 for(let k=0;k<4;k++){
  const x=128+256*k,base=512,top=1014,n=155+23*k
  region(k*256,512,256,512)
  const bare=[.088,.195,.059,.263][k]
  const tipX=x+random()*9-5
  const trunk=t=>x+(tipX-x)*t+1.1*sin(t*8)
  for(let j=0;j<12;j++){
   const b=j/12
   line(trunk(b),base+498*b,trunk(b+1/12),base+498*(b+1/12),5-4.5*b,68)
  }
  for(let i=0;i<n;i++){
   const q=i/n,t=bare+(1-bare)*q,S=i%2===0?1:-1
   const X=trunk(t),Y=base+498*t
   const L=([96,87,91,75][k]*pow(1-q,.77)+3)*(.28+.82*random())*(.93+.095*sin(t*72))
   const droop=.15*L+.5*random()*L
   const C=(85+random()*115+32*q)*(S===1?.83:1)
   let lastX=X,lastY=Y
   for(let j=0;j<=15;j++){
    const r=j/15,dx=r*L,px=X+S*dx,py=Y-droop*r*(1.64-.71*r)+r*r*11
    line(lastX,lastY,px,py,1.76-r,72);lastX=px;lastY=py
    const ang=(j%3?-.17:-1.2)+r*.76+(random()-.6)*1.2
    const l=(4+L*.22)*(.42+random()*.88)
    needle(px,py,S===1?ang:PI-ang,l,C*(.61+.48*r),.94)
   }
  }
 }
 return data
}
module.exports={foliage,generator}
