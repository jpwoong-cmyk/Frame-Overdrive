import {shore,apron,climate,spans} from './world.mjs'
import {windUniforms,bendPlants,skyShader} from './atmosphere.mjs'
import {riverMirror,waterLevel,channelMesh,ripples,waterShader} from './river.mjs'
import {siteShadows} from './site-shadows.mjs'
import * as T from 'three'
import {solids,TILE,biome,elevation,ground,roadDist,bank,buildings,hash,river as channel,roads} from './region.mjs'
const base=windUniforms+`
varying vec3 wp,nn;
uniform sampler2D grain, surfaces, shade;
uniform float clock,mirrorPass;
uniform vec2 center;
uniform float distanceScale;
uniform vec4 climateMix;
uniform vec4 lowlands;
vec3 vegetationTint(vec3 col){
 vec3 scale=vec3(1.)+vec3(-.19,-.10,.12)*lowlands.x+vec3(.24,.04,-.19)*lowlands.y
              +vec3(-.22,-.02,.07)*lowlands.z+vec3(.12,.07,.18)*lowlands.w;
 return col*scale;
}
uniform vec2 crossing;
vec3 mineral(vec3 colour){
 vec3 dry=vec3(.69,.455,.288)*(.49+dot(colour,vec3(.5,.8,.32)));
 vec3 coal=vec3(.36,.325,.308)*(.39+dot(colour,vec3(.56,.9,.56)));
 return mix(mix(colour,dry,climateMix.y*.91),coal,climateMix.z*.91);
}
float noise(vec2 p){return texture2D(grain,p/256.).r;}
float density(vec2 p){return texture2D(surfaces,p).a;}
vec3 sun=normalize(vec3(-.62,.76,-.35));
vec3 fogColor=vec3(.718,.815,.886);
vec3 mist(vec3 rgb){
 float d=length(cameraPosition-wp);
 float h=smoothstep(45.,300.,wp.y);
 float m=1.-exp(-d*.00243);
 m=mix(m,1.,smoothstep(.66,1.23,d/distanceScale)*.83);
 return mix(rgb,fogColor+vec3(.055,.021,.012)*h,m);
}
float light(vec3 n){return .66+.49*max(0.,dot(n,sun))+.025*n.y;}
uniform sampler2D siteDepth;
uniform vec2 sunCenter;
uniform float shadeMode,backlight,shadowMode;
float compareSun(vec2 uv,float receiver){
 vec2 h=texture2D(siteDepth,uv).rg;
 float z=dot(h,vec2(63.75,.24902344))-6.;
 return smoothstep(.015,.174,z-receiver);
}
float blocked(vec3 n){
 if(shadowMode<.5)return 0.;
 vec3 hit=wp+.112*n;
 vec2 pt=hit.xz+hit.y*vec2(.805,.46)-sunCenter;
 float edge=max(abs(pt.x),abs(pt.y));
 if(edge>71.)return 0.;
 vec2 p=pt/144.+.5,s=vec2(.88/1536.,0.);
 float oc=compareSun(p,hit.y);
 if(shadowMode>1.5){
  oc+=compareSun(p+s,hit.y)+compareSun(p-s,hit.y)+compareSun(p+s.yx,hit.y)+compareSun(p-s.yx,hit.y);
  oc+=compareSun(p+s.xx,hit.y)+compareSun(p-s.xx,hit.y)+compareSun(p+vec2(s.x,-s.x),hit.y)+compareSun(p+vec2(-s.x,s.x),hit.y);
  oc/=9.;
 }
 return oc*(1.-smoothstep(54.,71.,edge));
}
float vegetation(){
 vec2 p=wp.xz-center;
 return 1.-step(.5,shadowMode)*.474*texture2D(shade,p/216.+.5).r*(1.-smoothstep(93.,107.,max(abs(p.x),abs(p.y))));
}
float occlusion(){
 return vegetation()*(1.-.455*blocked(vec3(0.,1.,0.)));
}
vec3 tintLight(vec3 n,float lit){
 float sunFacing=max(0.,dot(n,sun));
 vec3 ambient=mix(vec3(.377,.389,.401),vec3(.59,.665,.766),.5+.5*n.y);
 return ambient+lit*sunFacing*vec3(.765,.644,.469);
}
float stoneRelief(vec3 p,vec3 n){
 vec3 w=n*n;w*=w;w/=dot(w,vec3(1.));
 vec2 shift=vec2(.13,.42);
 return dot(w,vec3(texture2D(surfaces,p.zy+shift).r,texture2D(surfaces,p.xz).r,texture2D(surfaces,p.xy-shift).r));
}
vec3 scree(vec3 p,vec3 n){
 float blotch=density((p.xz+vec2(.28,.69)*p.y)*.042);
 float seam=p.y*.49-p.x*.13+p.z*.33+blotch*1.41;
 float relief=stoneRelief(p*.041,n)-.5;
 float chip=stoneRelief(p*.23,n)-.5;
 vec3 rock=mix(vec3(.281,.299,.315),vec3(.584,.555,.505),blotch);
 rock+=.696*relief+.418*chip+.022*sin(seam*6.28);
 rock-=.087*(1.-smoothstep(.01,.069,abs(fract(seam)-.5)));
 float moss=smoothstep(.57,.88,n.y*.53+blotch*.62+.37*relief);
 return mix(rock,rock*vec3(.8,.99,.55),moss);
}
vec3 pavement(vec2 p,float lateral,float along,float openRoad,float lines){
 float d=length(cameraPosition-wp);
 vec4 large=texture2D(surfaces,p*.073+vec2(.35,.23));
 vec4 grains=texture2D(surfaces,p*.42);
 vec4 resurfaced=texture2D(surfaces,mat2(.62,.78,-.78,.62)*p*.0371);
 vec4 crust=texture2D(surfaces,p*.135);
 float rock=grains.b-.5;
 float dirt=density(vec2(lateral*.043,along*.013))-.5;
 float pits=large.g*(.16+.77*resurfaced.a)+.43*resurfaced.g*smoothstep(.29,.66,large.a);
 float dust=crust.b*.28+crust.r*.21+grains.b*.51;
 float graininess=.26*rock+.157*(crust.b-.5)+.079*(grains.r-.5);
 float side=abs(lateral);
 float edge=smoothstep(4.31,6.04,side+.78*(crust.a-.5));
 vec3 tar=mix(vec3(.29,.315,.336),vec3(.42,.423,.407),resurfaced.a);
 tar+=graininess+.079*(large.a-.5)+.089*(crust.a-.5)+.072*dirt;
 float drift=sin(along*.13)*.062+dirt*.18;
 float track=abs(abs(lateral-3.+drift)-.96);
 float slip=texture2D(surfaces,vec2(lateral*.17,along*.006)).a;
 float rut=1.-smoothstep(.07,.55,track+.2*(slip-.5));
 tar-=openRoad*(.048*rut+.03*(1.-smoothstep(.05,.16,track))*slip+.041*(slip-.42));
 tar=mix(tar,tar*vec3(1.21,1.15,1.065),edge);
 if(lines>.5){
  float flake=clamp(.85+1.07*(dust-.5)+.23*(grains.a-.56),.0,1.);
  float erode=.043*(crust.b-.55)+.047*(grains.a-.66)+.026*(grains.b-.6);
  float dash=smoothstep(.154,.175,abs(fract((along+.32)/6.6)-.5)+erode);
  float aa=min(.045,.006+.5*fwidth(lateral));
  float faded=(1.-smoothstep(51.,143.,d))*openRoad*flake;
  float yellow=1.-smoothstep(.115-aa,.115+aa,side-erode);
  float white=1.-smoothstep(.095-aa,.095+aa,abs(side-5.15)-erode);
  tar=mix(tar,vec3(.939,.703,.278)+.18*rock+.235*(crust.b-.5),yellow*dash*faded);
  tar=mix(tar,vec3(.885,.86,.771)+.21*rock+.26*(crust.b-.5),white*faded);
 }
 tar*=1.-min(.78,pits*.77);
 return tar;
}
`
const groundFrag=base+`
varying vec2 survey;
void main(){
 if(mirrorPass>.5&&wp.y< -2.115)discard;
 vec2 p=wp.xz;
 vec3 n=normalize(nn);
 float m=density(p*.036),s=density(p*.184);
 vec4 grit=texture2D(surfaces,p*.275);
 float d=length(cameraPosition-wp);
 float grass=density(p*.0089)+.42*(m-.5)+.22*(s-.5);
 vec3 color=mix(vec3(.153,.248,.122),vec3(.615,.627,.314),smoothstep(.12,.81,grass));
 color+=.142*(s-.5)+.23*(grit.b-.5)+.089*(m-.5)+.236*(grit.r-.5);
 color+=.207*(texture2D(surfaces,p*.078).r-.5);
 if(n.y<.98)color=mix(color,scree(wp,n),1.-smoothstep(.56,.91,n.y+.48*(m-.5)+.24*(s-.5)));
 color=mix(vec3(.54,.5,.43)+.27*(s-.55)+.21*(grit.r-.5),color,smoothstep(-1.43,-.11,wp.y));
 color=mineral(vegetationTint(color));
 color=mix(color,color*vec3(.62,.88,.85),.81*climateMix.w);
 float ice=smoothstep(.49,.81,climateMix.x+.17*(m-.5)+.10*(s-.4))*smoothstep(.58,.93,n.y);
 color=mix(color,vec3(.775,.845,.888)+.12*(grit.r-.5)+.14*(s-.5),ice*.93);
 float xr=min(min(abs(p.x+360.),abs(p.x)),abs(p.x-520.));
 float zr=min(min(abs(p.y+570.),abs(p.y+246.)),min(abs(p.y-14.),min(abs(p.y-442.),abs(p.y-804.))));
 bool central=max(abs(p.x),abs(p.y))<1040.;
 float ed=central?min(xr,zr):survey.x;
 float apron=max(abs(p.x)-17.,abs(p.y-32.)-19.);
 if(ed<8.7){
  float along=central?(xr<zr?p.y:p.x):p.x+p.y;
  float r=ed+.8*(m-.49)+.29*(s-.5)+.25*(grit.b-.5)+.17*(grit.r-.5);
  vec3 gravel=mix(vec3(.435,.384,.323),vec3(.718,.663,.523),m)+.315*(grit.b-.5)+.37*(grit.r-.5)+.16*(s-.5);
  gravel*=1.-.13*smoothstep(6.65,7.22,r);
  color=mix(gravel,color,smoothstep(6.55,7.63,r+(s-.5)*1.86));
  vec3 tar=pavement(p,ed,along,central?smoothstep(6.8,7.3,max(xr,zr)):1.,1.);
  color=mix(tar,color,smoothstep(5.84,6.04,r));
 }
 if(ed>6.1)apron=min(apron,survey.y-28.+(m-.5)*2.);
 if(apron<.3){
  vec3 pad=vec3(.501,.516,.507)+.126*(m-.5)+.125*(s-.5)+.136*(grit.r-.5)+.13*(grit.b-.5);
  vec2 seam=abs(fract(p/5.+.5)-.5);
  pad-=.153*(1.-smoothstep(.002,.008,min(seam.x,seam.y)));
  pad*=1.-.31*texture2D(surfaces,p*.061).g;
  if(survey.y<31.){
   float stripe=abs(fract((p.x+1.)/7.)-.5);
   pad*=.85+.16*s;
   pad=mix(pad,vec3(.87,.66,.29),(1.-smoothstep(.01,.027,stripe))*smoothstep(8.,10.,ed)*clamp(grit.b+.25,.2,.86));
  }
  color=mix(pad,color,smoothstep(-.15,.15,apron));
 }
 float wet=1.-smoothstep(-2.11,-1.58,wp.y+.09*(m-.5));
 color*=mix(vec3(1.),vec3(.62,.69,.68),wet);
 float shadeBySky=1.-blocked(n);
 vec3 direct=tintLight(n,shadeBySky);
 vec3 litSurface=color*mix(vec3(light(n))*(.54+.46*shadeBySky),direct,shadeMode)*vegetation();
 float door=exp(-.13*(wp.y*wp.y+(wp.z-21.)*(wp.z-21.)))*step(abs(wp.x),7.6);
 litSurface+=vec3(.028,.056,.077)*door*backlight;
 gl_FragColor=vec4(mist(litSurface),1.);
}
`
const objectFrag=base+`
varying vec3 paint,loc;
varying vec2 card;
// A worn stencil on the inward-facing side of each cylindrical tank.
float rectInk(vec2 p,vec2 h){
 vec2 d=abs(p)-h;
 return 1.-smoothstep(-.017,.019,max(d.x,d.y));
}
float tankNumber(vec2 p,float id){
 vec2 q=p+vec2(.535,0.);
 float a=rectInk(q,vec2(.424,.716))-rectInk(q,vec2(.181,.484));
 q=p-vec2(.535,0.);
 if(id<1.5){
  a+=rectInk(q,vec2(.139,.716))+rectInk(q-vec2(-.191,.607),vec2(.173,.109));
 }else{
  a+=rectInk(q,vec2(.415,.716))-
    rectInk(q-vec2(-.139,.303),vec2(.325,.203))-
    rectInk(q-vec2(id<2.5?.139:-.139,-.303),vec2(.325,.203));
 }
 return clamp(a,0.,1.)*smoothstep(.021,.042,abs(p.y-.295));
}
void main(){
 if(mirrorPass>.5&&wp.y< -2.115)discard;
 vec3 n=normalize(nn);if(!gl_FrontFacing)n=-n;
 #ifdef GROVE
 vec3 c=scree(wp,n)*light(n)*(.65+.73*paint);
 c=mineral(c);
 c=mix(c,vec3(.83,.87,.91)*light(n),climateMix.x*smoothstep(.42,.89,n.y));
 c*=mix(.46,1.,smoothstep(-2.12,-1.52,wp.y));
 c+=vec3(.12,.169,.19)*(1.-smoothstep(-2.12,-1.64,wp.y))*pow(max(0.,dot(normalize(cameraPosition-wp),reflect(-sun,n))),18.);
 #else
 float k=floor(card.x*8.+.5);
 bool metal=k==1.,glass=k==2.,emitter=k==3.,cement=k==4.,enamel=k==5.,safety=k==6.;
 float contact=mix(1.,clamp(card.y,.28,1.),.83);
 vec3 eye=normalize(cameraPosition-wp);
 float ndv=clamp(dot(eye,n),.0,1.);
 vec2 proj=vec2(wp.x+wp.z*.85,wp.y+(wp.z*.71-wp.x*.18)*abs(n.y));
 float lit=1.-blocked(n);
 float rangeToEye=length(cameraPosition-wp);
 vec3 baseColor=paint;
 float rough=cement?.92:(glass?.14:metal?.39:enamel?.56:.71);
 float dirt=0.;
 float variation=.5;
 if(shadeMode>.5&&rangeToEye<136.){
  vec4 fleck=texture2D(surfaces,proj*.331);
  float scale=density(proj*vec2(.19,.018));
  float run=density(proj*vec2(.88,.044));
  float rust=smoothstep(.622,.94,run*.56+scale*.44+.38*(fleck.r-.5)+.23*(1.-contact));
  variation=fleck.r*.6+.4*fleck.b;
  float chip=smoothstep(.746,.87,fleck.b*.41+fleck.r*.49+scale*.23);
  float grunge=cement?.32:glass?.038:.095;
  dirt=clamp(rust*(cement?.23:glass?.035:.5)+chip*(cement?.16:glass?.02:.19),0.,1.);
  baseColor=mix(baseColor,vec3(.342,.216,.136),dirt);
  baseColor+=grunge*(variation-.5)+grunge*.68*(scale-.5);
  rough=clamp(rough+.16*dirt+.27*(variation-.5),.1,.98);
  if(k==7.){
   float rib=abs(fract((wp.x+wp.z)*2.32)-.5);
   baseColor*=.84+.16*smoothstep(.04,.14,rib);
  }
  if(cement){
   baseColor-=.049*smoothstep(.58,.82,run)*smoothstep(.28,.75,scale);
   baseColor+=.055*(density(proj*.083)-.45);
  }
 }
 if(enamel&&abs(length(loc.xz)-4.)<.09&&loc.y>1.&&loc.y<14.){
  vec2 axis=vec2(-.869,.495);
  vec2 stamp=vec2(dot(loc.xz,vec2(.495,.869)),loc.y-8.94);
  float id=1.+mod(floor((abs(wp.z-loc.z)+11.5)*.1),3.);
  if(dot(loc.xz,axis)>3.3){
   float mask=tankNumber(stamp,id);
   mask+=rectInk(stamp+vec2(.0,1.03),vec2(1.02,.061));
   baseColor=mix(baseColor,vec3(.144,.158,.152),clamp(mask*(.83+.2*variation-dirt),.0,1.));
  }
  float panelSeam=abs(fract(loc.y/1.49+.35)-.5);
  baseColor-=.047*(1.-smoothstep(.0,.022,panelSeam));
 }
 float inside=step(-14.6,wp.x)*step(wp.x,14.6)*step(22.,wp.z)*step(wp.z,45.7)*step(wp.y,10.7);
 float enclosed=inside*smoothstep(21.9,27.6,wp.z);
 // Sky illumination, direct insolation and ground bounce.
 vec3 irradiance=tintLight(n,lit)*mix(1.,.55,enclosed);
 irradiance+=vec3(.098,.073,.044)*max(0.,-n.y);
 float farSide=pow(1.-ndv,3.);
 vec3 c=baseColor*irradiance*mix(.36+.64*contact,contact,shadeMode);
 c*=mix(.71,1.,smoothstep(.0,1.21,wp.y));
 if(inside>.5&&wp.y<.04&&cement){
  vec4 floorGrain=texture2D(surfaces,wp.xz*.16);
  float shopLight=exp(-.19*abs(abs(wp.x)-5.4)-.44*abs(mod(wp.z,4.)-2.));
  float tracks=1.-smoothstep(.24,.89,abs(abs(wp.x)-2.6)+.2*(floorGrain.a-.5));
  c+=vec3(.066,.073,.079)+backlight*shopLight*vec3(.08,.121,.146);
  c+=.097*(floorGrain.r-.5)+.081*(floorGrain.b-.5)-.038*tracks;
 }
 if(shadeMode>.5){
  vec3 halfway=normalize(eye+sun);
  float gloss=pow(max(0.,dot(n,halfway)),mix(124.,7.,rough));
  float glint=(1.-rough)*(.49+(metal?.32:.06))*(.41+.97*variation);
  c+=vec3(1.,.911,.727)*gloss*glint*lit;
  vec3 sky=reflect(-eye,n);
  float haze=smoothstep(-.31,.28,sky.y);
  if(glass){
   vec3 env=mix(vec3(.106,.173,.189),vec3(.572,.749,.884),haze);
   float blinds=smoothstep(.885,.936,fract(wp.y*5.34));
   c=mix(c,env,.337+.48*farSide)+.048*blinds+.05*variation;
   c*=.81+.19*lit;
  }else{
   c+=vec3(.773,.885,.999)*farSide*(.074+.18*glint)*haze*contact;
  }
 }
 if(backlight>.0){
  float rim=pow(1.-ndv,2.63)*(.09+.195*max(0.,dot(n,sun)));
  c+=backlight*vec3(.994,.864,.608)*rim*lit*(.32+.67*(1.-rough));
  // Strip lights in the service bay, plus warm spill from the entrance.
  if(abs(wp.x)<16.5&&wp.z>15.9&&wp.z<46.&&wp.y<12.){
   vec3 roof=vec3(abs(wp.x)-5.61,wp.y-10.21,mod(wp.z-32.,4.)-2.);
   vec2 door=vec2(abs(wp.x)-7.64,wp.z-21.39);
   float strip=exp(-.16*dot(roof,roof))*.38;
   float wash=exp(-.49*dot(door,door))*.288*smoothstep(.4,4.,wp.y)*(1.-smoothstep(7.9,10.1,wp.y));
   float floorLights=exp(-.115*pow(abs(abs(wp.x)-5.6),2.))*smoothstep(20.,25.,wp.z)*max(n.y,0.);
   float rear=exp(-.54*abs(wp.z-44.))*exp(-.51*abs(wp.y-7.2));
   c+=vec3(.526,.754,1.)*backlight*(strip+wash+.168*floorLights+.31*rear+.113*enclosed)*contact;
  }
 }
 if(emitter)c=mix(paint*.5,paint*1.04+vec3(.058,.052,.012),min(1.,backlight));
 // The elevated bridge deck shares the same stone chips and shade as the road.
 if(abs(wp.z-crossing.y)<=22.01&&abs(wp.x-crossing.x)<7.6&&abs(wp.y)<.003&&n.y>.99){
  float x=abs(wp.x-crossing.x);
  c=pavement(wp.xz,x,wp.z,1.,0.)*tintLight(n,lit);
 }
 #endif
 gl_FragColor=vec4(mist(c),1.);
}
`
const needleFrag=base+`
varying vec3 paint,loc;
varying vec2 card;
varying float variation;
uniform sampler2D sprigs;
void main(){
 if(mirrorPass>.5&&wp.y< -2.115)discard;
 vec2 at=card;
 bool trunk=at.x==0.&&at.y==0.;
 bool farTree=at.y>=.5;
 bool grass=at.x>=.5&&!farTree;
 if(farTree)at.x+=floor(variation*4.)*.25;
 // Cutout details use a sharper mip level. Reject samples bleeding
 // across atlas boundaries at grazing angles.
 float coverage=texture2D(sprigs,at,farTree?-.35:(grass?-1.62:-1.36)).r;
 vec2 border=abs(fract(card*vec2(farTree?4.:2.,2.))-.5);
 if(!trunk&&max(border.x,border.y)>(grass?.47:.488))discard;
 float d=length(wp-cameraPosition);
 vec3 c;
 if(trunk){
  float bark=texture2D(surfaces,vec2(loc.x+loc.z*.8,loc.y*.13)).r;
  c=paint*light(normalize(nn))*(.65+.65*bark)*.86;
 }else{
  float threshold=grass?.145:farTree?.202:.218;
  if(coverage<threshold)discard;
  float z=clamp(loc.y*.092,0.,1.);
  float sunlit=dot(normalize(vec3(loc.x,.8,loc.z)),sun);
  float tint=(variation-.5)*.081;
  if(grass){
   c=mix(vec3(.268,.34,.126),vec3(.748,.755,.393),clamp(coverage*.34+loc.y*1.56,0.,1.));
   c*=.877+.239*variation;
   c*=1.+windPower*(gustAt(wp.xz)-.51)*.21*smoothstep(.03,.29,loc.y);
  }else if(farTree){
   float edge=fract(card.x*4.);
   float alt=coverage*.9+.32*z+.115*(1.-edge);
   c=mix(vec3(.064,.139,.118),vec3(.351,.459,.241),alt);
  }else{
   float radius=clamp(length(loc.xz)/max(.35,2.48-2.1*z),0.,1.);
   float alt=.29*coverage+.19*z+.43*radius+.21*sunlit+.145;
   alt+=.081*sin(loc.y*13.+variation*12.);
   c=mix(vec3(.048,.096,.062),paint*1.19,alt*alt);
  }
  c+=vec3(tint,tint*.8,-tint*.31);
 }
 if(!trunk){
  c=mineral(vegetationTint(c));
  c=mix(c,vec3(.67,.76,.82)*(.53+coverage*.57),climateMix.x*(grass?.76:.43));
  float through=pow(max(0.,dot(normalize(wp-cameraPosition),sun)),3.);
  c+=vec3(.26,.18,.039)*backlight*through*coverage;
 }
 c*=mix(vegetation(),1.,smoothstep(0.,grass?.42:3.6,loc.y));
 if(d<67.)c*=1.-.29*blocked(vec3(0.,1.,0.));
 gl_FragColor=vec4(mist(c),1.);
}`
const skyFrag=base+skyShader
const waterFrag=base+waterShader
function tile(i,j,step){
 const pos=[],idx=[],ns=[],n=TILE/step+1
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){
  const a=i*TILE+x*step,b=j*TILE+z*step
  const h=elevation(a,b)
  pos.push(a,h,b)
  ns.push(elevation(a-1,b)-elevation(a+1,b),2,elevation(a,b-1)-elevation(a,b+1))
  let k=x+z*n
  if(x<n-1&&z<n-1)idx.push(k,k+n,k+1,k+1,k+n,k+n+1)
 }
 // Skirts hide the joins between different mesh resolutions.
 for(const [s,d] of [[0,1],[0,n],[n-1,n],[n*(n-1),1]]){
  for(let k=0;k<n;k++){
   let q=s+k*d,l=pos.length/3
   pos.push(pos[q*3],pos[q*3+1]-14,pos[q*3+2]);ns.push(0,1,0)
   if(k)idx.push(q-d,q,l,l,l-1,q-d)
  }
 }
 const b=new T.BufferGeometry()
 b.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 b.setAttribute('normal',new T.Float32BufferAttribute(ns,3))
 const info=[]
 for(let i=0;i<pos.length;i+=3)info.push(roadDist(pos[i],pos[i+2]),apron(pos[i],pos[i+2]))
 b.setAttribute('corridor',new T.Float32BufferAttribute(info,2))
 b.setIndex(idx)
 return b
}
export function landscape(scene,lib){
 const g=new Uint8Array(65536)
 for(let i=0;i<g.length;i++)g[i]=255*hash(i&255,i>>8)
 const grain=new T.DataTexture(g,256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.minFilter=grain.magFilter=T.LinearFilter;grain.needsUpdate=true
 const c=document.createElement('canvas');c.width=c.height=1024
 const ctx=c.getContext('2d'),shade=new T.CanvasTexture(c)
 shade.flipY=false;shade.generateMipmaps=false;shade.minFilter=T.LinearFilter
 function texture(data,format){
  const t=new T.DataTexture(data,1024,1024,format)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
  t.anisotropy=format===T.RedFormat?1:4;t.needsUpdate=true
  return {value:t}
 }
 const fixtures=[]
 for(const b of buildings){
  const name=(b.name.startsWith('Cargo')?'Cargo':b.name)+'Kit'
  if(lib[name])fixtures.push({...b,name})
 }
 const sunMap=siteShadows(lib,[...buildings,...fixtures])
 const vapor=new T.Data3DTexture(lib.clouds,192,192,36)
 vapor.format=T.RGFormat;vapor.type=T.UnsignedByteType
 vapor.generateMipmaps=true;vapor.minFilter=T.LinearMipmapLinearFilter;vapor.magFilter=T.LinearFilter
 vapor.wrapS=vapor.wrapT=T.RepeatWrapping;vapor.wrapR=T.ClampToEdgeWrapping
 vapor.unpackAlignment=1;vapor.needsUpdate=true
 const detail=new T.DataTexture(lib.waves,512,512,T.RGBAFormat)
 detail.minFilter=T.LinearMipmapLinearFilter;detail.magFilter=T.LinearFilter
 detail.generateMipmaps=true;detail.wrapS=detail.wrapT=T.RepeatWrapping;detail.needsUpdate=true
 const u={lowlands:{value:new T.Vector4()},climateMix:{value:new T.Vector4(0,0,0,0)},crossing:{value:new T.Vector2(0,-68)},cloudField:{value:vapor},riverDetail:{value:detail},cloudSteps:{value:26},
  mirrorPass:{value:0},reflectionVP:{value:new T.Matrix4()},reflectionMap:{value:null},reflectionStrength:{value:0},
  windPower:{value:1},weatherTime:{value:0},siteDepth:{value:sunMap.depth},sunCenter:{value:sunMap.center},
  backlight:{value:1},shadeMode:{value:1},shadowMode:{value:2},sprigs:texture(lib.sprigs,T.RedFormat),surfaces:texture(lib.surfaces,T.RGBAFormat),grain:{value:grain},shade:{value:shade},center:{value:new T.Vector2(10000,10000)},clock:{value:0},distanceScale:{value:430}}
 const mat=(frag,inst=false,grove=false,grass=0)=>new T.ShaderMaterial({
  uniforms:{...u,grassPass:{value:grass}},defines:grove?{GROVE:1}:{},side:T.DoubleSide,fragmentShader:frag,
  vertexShader:`varying vec3 wp,nn;
  ${frag===groundFrag?'attribute vec2 corridor;varying vec2 survey;':''}
  ${frag===needleFrag?bendPlants:frag===waterFrag?'uniform float clock,windPower;'+ripples:''}
  ${inst?'attribute vec4 color; varying vec3 paint,loc; varying vec2 card; varying float variation;':''}
  void main(){
   ${frag===groundFrag?'survey=corridor;':''}
   mat4 m=modelMatrix; ${inst?'m*=instanceMatrix; loc=position; card=vec2(uv.x,1.-uv.y); variation=fract(m[3].x*.717+m[3].z*.131); paint=pow(max(color.rgb,vec3(0.)),vec3(.454545));':''}
   wp=(m*vec4(position,1.)).xyz; nn=mat3(m)*normal;
   ${frag===needleFrag?'wp=bend(wp,m[3].xyz,position,variation,card);':frag===waterFrag?'wp=wavePosition(wp);':''}
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   ${frag===skyFrag?'gl_Position.z=gl_Position.w;':''}
  }`
 })
 const needles=mat(needleFrag,true),grass=mat(needleFrag,true,false,1),rock=mat(objectFrag,true,true),concrete=mat(objectFrag,true),land=mat(groundFrag)
 const sky=new T.Mesh(new T.SphereGeometry(1500,40,18),mat(skyFrag));sky.frustumCulled=false
 sky.material.depthWrite=false;sky.renderOrder=23;sky.name='ValleySky';scene.add(sky)
 const river=new T.Mesh(channelMesh(),mat(waterFrag))
 river.position.y=waterLevel;river.name='KestrelRiver';river.renderOrder=15;scene.add(river)
 let waterCell=''
 function smoothCoast(p){return Math.max(0,1-Math.abs(shore(p.x,p.z))/800)}
 function waterAt(x,z){
  river.visible=shore(x,z)<1950||Math.abs(z-channel(x))<1920
  if(!river.visible)return
  const cx=128*Math.round(x/128),cz=128*Math.round(z/128)
  if(waterCell===cx+','+cz)return
  waterCell=cx+','+cz
  river.position.set(cx,waterLevel,cz)
  const {position,streamAxis}=river.geometry.attributes
  for(let i=0;i<position.count;i++)streamAxis.setX(i,channel(cx+position.getX(i)))
  streamAxis.needsUpdate=true
 }
 const mirror=riverMirror(river,sky,u)
 let wind=1,renderQuality=1,reflections=1,airSeconds=0,previous=0
 const tiles=new Map(),dummy=new T.Object3D()
 function batch(list,material,group){
  const sets={}
  for(const item of list)(sets[item.name]??=[]).push(item)
  for(const [name,b] of Object.entries(sets)){
   const m=new T.InstancedMesh(lib[name],name==='Tuft'?grass:name.startsWith('Fir')?needles:material,b.length)
   b.forEach(({x,y,z,yaw,scale},i)=>{
    dummy.position.set(x,y,z);dummy.rotation.y=yaw;dummy.scale.setScalar(scale)
    dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
   })
   m.name=name;group.add(m)
  }
 }
 // Keep nearby facilities detailed without drawing the bolts on every remote outpost.
 const structures=new T.Group(),trim=new T.Group()
 scene.add(structures,trim)
 let lastSector='',mesh=1
 function structuresAt(x,z){
  const X=Math.round(x/32)*32,Z=Math.round(z/32)*32
  const id=X+'_'+Z+'_'+mesh+'_'+quality
  if(lastSector===id)return
  lastSector=id
  const within=radius=>o=>Math.hypot(o.x-X,o.z-Z)<radius
  for(const group of [structures,trim]){
   for(const draw of group.children)draw.dispose()
   group.clear()
  }
  batch(buildings.filter(within([255,375,468][quality])),concrete,structures)
  if(mesh)batch(fixtures.filter(within(144)),concrete,trim)
 }
 function sign(txt,x,y,z,yaw,w,h){
  const a=document.createElement('canvas');a.width=768;a.height=96
  const t=a.getContext('2d');t.fillStyle='#23323a';t.fillRect(0,0,768,96)
  t.font='900 64px Arial';t.fillStyle='#ecefe4';t.textAlign='center';t.fillText(txt,384,72,727)
  const obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(a)}))
  obj.position.set(x,y,z);obj.rotation.y=yaw;scene.add(obj)
 }
 sign('01    /    FRAME OVERDRIVE',0,10.72,20.946,Math.PI,13,1.66)
 sign('NORTH    /    04',0,8.8,-45.71,0,7,.9)
 sign('HANGAR    /    01',0,8.8,-90.29,Math.PI,7,.9)
 // A continuous mountain profile. The same periodic ridge field supplies
 // the crest and the angled buttresses falling away from it.
 const p=[],idx=[],levels=42,steps=2048
 const tau=Math.PI*2
 function line(a,k,start){
  const t=a*k+start,i=Math.floor(t),u=t-i
  const x=(i%k+k)%k
  return hash(x,k)*(1-u)+hash((x+1)%k,k)*u
 }
 function ranges(a,t){
  const drift=(t-1)*(.019+line(a,13,6)*.048)
  let f=a+drift+.0026*line(a,63,3)*t+.001*line(a,283,7*t)
  let h=0,weight=1
  for(let i=0,k=17;i<7;i++,k*=2){
   const seam=line(f,k,.23+i*7.2+t*(i*.74+.6))
   const spike=1-Math.abs(2*seam-1)
   h+=weight*spike
   weight*=.561
  }
  return h
 }
 for(let j=0;j<=levels;j++)for(let i=0;i<=steps;i++){
  const a=i/steps,theta=a*tau,t=j/levels
  const x=Math.sin(theta),z=Math.cos(theta)
  const r=328+421*t
  const wave=line(a,12,.42)+.43*line(a,7,3.2)
  const backbone=115+wave*111+89*(1-Math.min(1,Math.abs(x+.29)*3))*(z<0?1:0)
  const spine=ranges(a,.18*t+.82*t*t)
  const y=-45+Math.pow(t,1.1)*backbone+(spine-1.02)*74*t+8*line(a,211,t*13)
  p.push(x*r,y,z*r)
  const k=j*(steps+1)+i
  if(i<steps&&j<levels)idx.push(k,k+steps+1,k+1,k+1,k+steps+1,k+steps+2)
 }
 const rim=new T.BufferGeometry();rim.setAttribute('position',new T.Float32BufferAttribute(p,3));rim.setIndex(idx);rim.computeVertexNormals()
 const peaks=new T.Mesh(rim,mat(base+`
 void main(){
  vec3 local=wp-vec3(cameraPosition.x,0.,cameraPosition.z);
  vec3 n=normalize(nn);
  float lit=dot(n,sun);
  float crag=stoneRelief(local*.009,n);
  float small=stoneRelief(local*.032,n);
  float field=density((local.xz+local.y*vec2(.75,-.28))*.008);
  float h=wp.y+(field-.5)*45.+(crag-.5)*41.+(small-.5)*24.;
  float snow=smoothstep(124.,145.,h+(n.y-.74)*69.)*smoothstep(.18,.63,n.y+.5*(small-.5));
  vec3 rock=mix(vec3(.178,.235,.315),vec3(.57,.55,.522),smoothstep(-.4,1.,lit));
  rock+=.343*(crag-.5)+.246*(small-.5)+.127*(field-.5);
  vec3 ice=mix(vec3(.463,.564,.706),vec3(1.,.991,.942),smoothstep(-.48,.98,lit))+.136*(small-.5);
  vec3 c=mix(rock,ice,snow);
  c=mix(c,mineral(rock),max(climateMix.y,climateMix.z));
 float haze=.215+.62*(1.-smoothstep(15.,164.,wp.y));
  gl_FragColor=vec4(mix(c,fogColor,haze),1.);
 }`));peaks.renderOrder=21;peaks.material.depthWrite=true;scene.add(peaks)
 function build(i,j,l,own){
  const mesh=new T.Mesh(tile(i,j,l===0?2:l===1?4:8),land)
  const objects=l>2?[]:biome(i,j)
  // Even on Near, keep full branches on the trees beside the player.
  for(const o of objects)if(!o.rock){
   if(l>0||(quality===0&&!own&&o.scale<.86)){o.name='Fir3';o.y-=.58}
  }
  let plants=objects.filter(o=>l<2||!o.rock||o.scale>3)
  const [ice,dry,ash]=climate(i*TILE,j*TILE)
  if(l===0){
   // Small stones and rushes follow the meandering bank, below the walkable verge.
   if(bank(i*TILE,j*TILE)<320){
    for(let k=0;k<255;k++){
     const x=(i+hash(i*279+k,115))*TILE
     if(roadDist(x,channel(x))<8)continue
     const z=channel(x)+(k%2===1?1:-1)*(15.12+4.8*hash(k*11,i+3))
     if(Math.floor(z/TILE)!==j)continue
     const y=ground(x,z),w=hash(i-32,k)
     if(y<-.75||w<.22)plants.push({name:'Stone1',x,y:y-.13,z,yaw:k*.4,scale:.23+.81*w**3})
     else plants.push({name:'Tuft',x,y:y-.13,z,yaw:k*.81,scale:1.05+1.34*w})
    }
   }
   for(let k=0;k<(quality===0?1570:3030)*(1-.83*dry-.7*ash-.6*ice);k++){
    const x=(i+hash(j*947+k,i+5))*TILE,z=(j+hash(i*611+k,j+61))*TILE
    if(apron(x,z)<28||shore(x,z)<19||roadDist(x,z)<6.47+.65*hash(i+233,k)||bank(x,z)<18||Math.abs(x)<17&&z>12&&z<50)continue
    const y=ground(x,z)
    if(y<40)plants.push({name:'Tuft',x,z,y:y-.035,yaw:k*31,scale:.48+1.04*hash(i+79,k)})
   }
  }
  if(l<=1){
   const fittings=[]
   for(const lane of roads)for(const side of [-1,1]){
    const x=lane+side*5.43
    if(Math.floor(x/TILE)!==i||Math.abs(j*TILE)>1120)continue
    for(let z=j*TILE+1;z<(j+1)*TILE;z+=5){
     if(Math.abs(z)>1040||bank(x,z)<22||Math.abs(z-14)<7||(lane===0&&z>=13&&z<=51))continue
     fittings.push({name:'Stud',x,y:0,z,yaw:0,scale:1})
     if(z%20===1||z%20===-19)fittings.push({name:'Drain',x:x+.15*side,y:0,z:z-1.65,yaw:0,scale:1})
    }
   }
   batch(fittings,concrete,mesh)
  }
  batch(plants,rock,mesh);scene.add(mesh)
  return {mesh,l,objects,sparse:quality===0,own}
 }
 function release(o){
  scene.remove(o.mesh);o.mesh.geometry.dispose()
  for(const m of o.mesh.children)m.dispose()
 }
 let plan=[],stamp='',quality=1
 // Keep the short, dense meadow layer local. World-space placement and a
 // vertex fade let adjacent 12 m cells trade places without grass popping.
 const meadow=new Map(),shortGrass=mat(needleFrag,true,false,2)
 let grassCell=''
 function groundCover(x,z){
  const X=Math.floor(x/12),Z=Math.floor(z/12),sparse=quality===0||renderQuality===0
  const key=X+','+Z+','+sparse
  if(key===grassCell)return
  grassCell=key
  const need=new Set()
  for(let j=Z-1;j<=Z+1;j++)for(let i=X-1;i<=X+1;i++){
   const id=i+','+j+','+sparse
   need.add(id)
   if(meadow.has(id))continue
   const obstacles=solids.filter(o=>Math.abs(i*12+6-o.x)<o.w+7&&Math.abs(j*12+6-o.z)<o.d+7)
   const places=[]
   const [ice,dry,ash]=climate(x,z)
   for(let k=0;k<(sparse?214:696)*(1-.83*dry-.7*ash-.6*ice);k++){
    const seed=i*1947+j*935+k
    const px=12*(i+hash(seed,j-447)),pz=12*(j+hash(seed,i+31))
    if(apron(px,pz)<28||shore(px,pz)<19||roadDist(px,pz)<6.37||bank(px,pz)<17.55||Math.abs(px)<17&&pz>12&&pz<50)continue
    if(obstacles.some(o=>Math.abs(px-o.x)<o.w+.28&&Math.abs(pz-o.z)<o.d+.28))continue
    const y=ground(px,pz)
    if(y>40)continue
    const patch=.59+.2*Math.sin(px*1.64+pz*.61)+.21*Math.cos(pz*1.93-px*.7)
    places.push([px,y-.031,pz,(.34+.56*hash(seed,213))*(.43+.69*patch)])
   }
   if(!places.length){meadow.set(id,null);continue}
   const draw=new T.InstancedMesh(lib.Tuft,shortGrass,places.length)
   draw.name='Meadow'
   places.forEach(([a,b,c,s],k)=>{
    dummy.position.set(a,b,c);dummy.rotation.y=k*2.4;dummy.scale.setScalar(s)
    dummy.updateMatrix();draw.setMatrixAt(k,dummy.matrix)
   })
   scene.add(draw);meadow.set(id,draw)
  }
  for(const [id,draw] of meadow)if(!need.has(id)){
   if(draw){scene.remove(draw);draw.dispose()}
   meadow.delete(id)
  }
 }
 function stream(x,z){
  const X=Math.floor(x/TILE),Z=Math.floor(z/TILE)
  const tag=X+'_'+Z+'_'+quality
  // Assemble the far bank before the first visible frame and after fast travel.
  // Routine motion only needs the newly visible strip of tiles.
  const jump=!tiles.has(X+','+Z)
  if(stamp!==tag){
   stamp=tag
   const radius=[4,6,7][quality],needed=new Set()
   u.distanceScale.value=radius*TILE*.94
   plan=[]
   for(let j=Z-radius;j<=Z+radius;j++)for(let i=X-radius;i<=X+radius;i++){
    const d=Math.max(Math.abs(i-X),Math.abs(j-Z)),l=d<=1?0:d<=2?1:d<=(quality===0?2:4)?2:3
    const key=i+','+j;needed.add(key)
    const old=tiles.get(key)
    const sparseChanged=l===0&&old&&(old.sparse!==(quality===0)||(old.sparse&&old.own!==(d===0)))
    if(old?.l!==l||sparseChanged)plan.push({i,j,key,l,d})
   }
   plan.sort((a,b)=>a.d-b.d)
   for(const [key,o] of tiles)if(!needed.has(key)){release(o);tiles.delete(key)}
  }
  for(let k=0;plan.length&&(jump||k<4||plan[0].d<=1);k++){
   const {key,l,i,j}=plan.shift(),o=tiles.get(key)
   if(o)release(o)
   tiles.set(key,build(i,j,l,i===X&&j===Z))
  }
 }
 function shadows(x,z){
  const pt=u.center.value
  if(Math.hypot(x-pt.x,z-pt.y)<18)return
  x=Math.round(x);z=Math.round(z);pt.set(x,z)
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,1024,1024)
  const s=1024/216
  ctx.setTransform(s,0,0,s,512-x*s,512-z*s)
  ctx.fillStyle='#999'
  for(const tile of tiles.values())for(const o of tile.objects){
   if(Math.abs(x-o.x)>115||Math.abs(z-o.z)>115)continue
   const k=o.scale
   ctx.beginPath()
   if(o.rock){
    ctx.ellipse(o.x+.56*k,o.z+.23*k,k*1.13,k*.87,.5,0,7)
    ctx.fill()
   }else{
    const outline=(a,b)=>[o.x+k*(a*.805-b*.5),o.z+k*(a*.46+b*.87)]
    ctx.moveTo(...outline(-.36,0))
    for(const side of [-1,1])for(let l=0;l<11;l++){
     const j=side<0?l:10-l
     const ht=j+.48,reach=side*(2.35-j*.184)*(.64+hash(o.x*27+j,o.z*9)*.45)
     ctx.lineTo(...outline(ht,reach*.46))
     ctx.lineTo(...outline(ht+.16,reach))
    }
    ctx.fill()
    ctx.fillStyle='#b8b8b8'
    ctx.beginPath();ctx.ellipse(o.x+.16*k,o.z+.1*k,1.27*k,k*.87,.5,0,7);ctx.fill()
    ctx.fillStyle='#999'
   }
  }
  shade.needsUpdate=true
 }
 return {setLevel(q){quality=q},configure(options){
  quality=options.distance;mesh=options.mesh
  wind=options.wind??1;renderQuality=options.render??1;reflections=options.reflections??1
  u.windPower.value=wind
  u.cloudSteps.value=[14,26,40][renderQuality]
  u.shadeMode.value=options.shading;u.shadowMode.value=options.shadows;u.backlight.value=options.backlight
 },get count(){return tiles.size},
 reflect(renderer,camera,time){mirror.update(renderer,scene,camera,time,reflections,renderQuality)},
 update(pos,camera,time){
  waterAt(pos.x,pos.z)
  const c=climate(pos.x,pos.z)
  u.climateMix.value.fromArray(c);u.lowlands.value.fromArray(c,4)
  const bridge=spans.reduce((a,b)=>Math.abs(a-pos.x)<Math.abs(b-pos.x)?a:b)
  u.crossing.value.set(bridge,channel(bridge))
  peaks.scale.y=1+c[0]*.28-c[1]*.41-c[3]*.29+.21*c[4]-.23*c[5]-.31*c[6]-.13*c[7]-.37*smoothCoast(pos)
  sky.position.copy(camera.position);peaks.position.set(camera.position.x,0,camera.position.z)
  airSeconds+=Math.max(0,time-previous)*(wind>0?.74+.26*wind:0)
  previous=time
  u.weatherTime.value=airSeconds;u.clock.value=time;structuresAt(pos.x,pos.z);stream(pos.x,pos.z)
  groundCover(camera.position.x,camera.position.z)
  if(u.shadowMode.value>0){shadows(pos.x,pos.z);sunMap.update(pos,mesh)}
 }}
}
