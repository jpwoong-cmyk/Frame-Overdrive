import {bossPlate} from './framez.mjs'
import {eyeAura} from './eye-aura.mjs'
import {geometryAt} from './model-library.mjs'
import {plateIndex,applyFinish} from './plate-style.mjs'

export const vertexShader=`
 attribute float joint;uniform mat4 bones[17];attribute float finish;
 uniform vec4 optics;
 varying vec3 normalV;
 varying vec3 pos;
 varying float surface;
 varying vec3 bindPoint;
 void main(){
 bindPoint=position;
 vec3 point=position;
 if(finish==7.||finish==8.){
  float side=sign(point.x);
  float aim=optics.z,blink=optics.w;
  float dx=abs(point.x)-.218;
  float center=2.896+dx*(.18+.20*aim);
  point.y=center+(point.y-center)*(1.-.46*aim)*(1.-.89*blink)+optics.y;
  point.x+=optics.x-side*.018*aim;
  float radius=finish==7.?.573:.570;
  point.z=radius*sqrt(max(.001,1.-pow(abs(point.x)/.546,2.)))-.012;
 }
 mat4 link=bones[int(joint)]; normalV=normalMatrix*mat3(link)*normal;pos=(modelViewMatrix*link*vec4(point,1.)).xyz;
 surface=finish;gl_Position=projectionMatrix*vec4(pos,1.);
 }`
export const fragmentShader=`
 varying vec3 normalV;
 varying vec3 pos;
 varying float surface;
 varying vec3 bindPoint;
 #ifdef HQ
 uniform float visibility;
 uniform float power;
 #endif
 uniform bool blueEyes;
 uniform float zTrace;
 uniform vec4 coat;uniform float accent;uniform float ghost;uniform vec4 optics;
 float softbox(vec3 r,vec3 d,float spread){
 return pow(max(0.,dot(normalize(d),r)),spread);
 }
 void main(){
 vec3 n=normalize(normalV);
 if(!gl_FrontFacing)n=-n;
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 float edge=pow(1.-max(0.,n.z),3.);
 float key=dot(n,normalize(vec3(-.55,.85,.62)));
 float shade=.53+.18*key+.08*n.y+.12*smoothstep(-.22,-.19,key)+.07*smoothstep(.63,.66,key);
 float steel=shade+.09*smoothstep(-.2,.28,r.y)-.102*smoothstep(.38,.48,r.y);
 float reflection=.54*softbox(r,vec3(-.75,1.,-.35),10.)+.42*softbox(r,vec3(.96,.44,.1),17.)
 +.49*softbox(r,vec3(-.46,.74,.54),38.)+.19*softbox(r,vec3(.22,-.9,.09),8.)
 +.39*softbox(r,vec3(.1,.2,-1.),8.);
 float s=floor(surface+.5);
 vec3 c=vec3(.95,.986,1.045)*(.90*steel+.69*reflection+.14*edge);
 if(s==2.)c=vec3(.97,1.,1.04)*(steel*1.04+.76*reflection+.13*edge);
 if(s==3.)c=vec3(.86,.95,1.06)*(steel*.67+reflection*.77+.25*edge);
 if(s==4.||s==10.)c=vec3(.83,.94,1.08)*(.36*steel+.64*reflection+.29*edge);
 if(s==5.||s==9.)c=vec3(.83,.92,1.04)*(.245*shade+.43*reflection+.17*edge);
 if(s==6.)c=vec3(.035,.064,.103)+vec3(.24,.27,.30)*reflection+.12*edge;
 if(s==7.)c=mix(vec3(.94,1.,1.),vec3(.08,.96,1.),optics.z);
 if(s==8.)c=mix(vec3(.57,.88,1.),vec3(.05,.51,1.),optics.z);
 if(s>=17.){
   vec3 matte=s==17.?vec3(.46,.48,.51):s==18.?vec3(.57,.59,.62):s==19.?vec3(.23,.25,.28):vec3(.37,.39,.42);
   c=matte*(.47+.61*shade)+.085*reflection+.035*edge;
 }
 if(s>=21.&&s<30.){
   vec3 paint=s==21.?vec3(.56,.105,.15):s==22.?vec3(.88,.18,.14):s==23.?vec3(.88,.65,.26):s==24.?vec3(.31,.055,.09):vec3(1.,.40,.085);
   c=paint*(.34+.98*steel)+vec3(.26,.22,.18)*reflection+.10*edge;
   if(s==23.)c=paint*(.62+.75*shade)+vec3(.33,.24,.10)*reflection+.11*edge;
   if(s==25.)c=paint*(.83+.22*shade)+.10*edge;
 }
 if(s>=40.){
   vec3 paint=vec3(.5);float gloss=.4;float part=mod(s-40.,5.);
   if(s<45.){paint=part<.5?vec3(0.6745,0.1490,0.2118):part<1.5?vec3(0.9020,0.2902,0.2039):part<2.5?vec3(0.7098,0.4745,0.2824):part<3.5?vec3(0.1608,0.1686,0.2000):vec3(1.0000,0.5882,0.2471);gloss=0.420;}
   else if(s<50.){paint=part<.5?vec3(0.3451,0.4157,0.2235):part<1.5?vec3(0.5255,0.5647,0.2980):part<2.5?vec3(0.6588,0.5412,0.3216):part<3.5?vec3(0.2039,0.2353,0.1765):vec3(0.8431,0.6431,0.3216);gloss=0.270;}
   else if(s<55.){paint=part<.5?vec3(0.8471,0.8392,0.7765):part<1.5?vec3(0.2353,0.2431,0.2745):part<2.5?vec3(0.8980,0.7961,0.2118):part<3.5?vec3(0.0902,0.1059,0.1333):vec3(1.0000,0.9294,0.3294);gloss=0.400;}
   else if(s<60.){paint=part<.5?vec3(0.8588,0.8941,0.9059):part<1.5?vec3(0.2157,0.3294,0.4353):part<2.5?vec3(0.7255,0.7961,0.8235):part<3.5?vec3(0.1216,0.2039,0.2863):vec3(0.3882,0.7725,0.8588);gloss=0.630;}
   else if(s<65.){paint=part<.5?vec3(0.7569,0.6980,0.5804):part<1.5?vec3(0.9333,0.9137,0.8471):part<2.5?vec3(0.4902,0.5843,0.4627):part<3.5?vec3(0.3216,0.3529,0.3137):vec3(0.7020,0.8157,0.6353);gloss=0.320;}
   else if(s<70.){paint=part<.5?vec3(0.8157,0.7373,0.6078):part<1.5?vec3(0.9412,0.8941,0.8392):part<2.5?vec3(0.7608,0.5529,0.5020):part<3.5?vec3(0.4000,0.3569,0.3686):vec3(0.9765,0.8353,0.7412);gloss=0.680;}
   else if(s<75.){paint=part<.5?vec3(0.1412,0.1294,0.1765):part<1.5?vec3(0.3922,0.1451,0.2431):part<2.5?vec3(0.5882,0.4000,0.7608):part<3.5?vec3(0.0745,0.0863,0.1137):vec3(0.7098,0.5255,0.9608);gloss=0.200;}
   else if(s<80.){paint=part<.5?vec3(0.1882,0.2471,0.5137):part<1.5?vec3(0.3255,0.3961,0.6588):part<2.5?vec3(0.8941,0.4902,0.1961):part<3.5?vec3(0.1020,0.1608,0.2941):vec3(1.0000,0.6314,0.2314);gloss=0.540;}
   else if(s<85.){paint=part<.5?vec3(0.2510,0.2902,0.2941):part<1.5?vec3(0.3922,0.4431,0.4196):part<2.5?vec3(0.6824,0.5373,0.3216):part<3.5?vec3(0.1490,0.1765,0.1804):vec3(0.4941,0.6980,0.4706);gloss=0.220;}
   else if(s<90.){paint=part<.5?vec3(0.1216,0.4353,0.6275):part<1.5?vec3(0.1529,0.7098,0.7333):part<2.5?vec3(0.7725,0.8314,0.8745):part<3.5?vec3(0.1059,0.2314,0.3529):vec3(0.4588,0.9529,0.9137);gloss=0.530;}
   else if(s<95.){paint=part<.5?vec3(0.5451,0.4745,0.7373):part<1.5?vec3(0.2902,0.6353,0.6275):part<2.5?vec3(0.8863,0.8745,0.9294):part<3.5?vec3(0.3137,0.3098,0.4510):vec3(0.7412,0.9137,0.8549);gloss=0.580;}
   c=paint*(.40+.83*shade)+vec3(.22)*reflection*gloss+.075*edge;
   if(part>1.5&&part<2.5)c=paint*(.54+.73*shade)+paint*.30*reflection+.075*edge;
   if(part>3.5)c=paint*(.82+.24*shade)+.045*edge;
 }
 // coat.w: factory finish, player paint, or muted infantry lacquer.
 // Repaint faction lacquer too. Preserve dark joints, trim and the matte Z surface.
 if(coat.w>.5 && coat.w<1.5 && s>=17.){
   float panel=s<21.?s-17.:s<40.?s-21.:mod(s-40.,5.);
   if(s<21. && panel!=2.){
     float value=panel==0.?1.:panel==1.?1.23:.78;
     c=coat.rgb*value*(.47+.61*shade)+.085*reflection+.035*edge;
   }else if(s>=21. && panel<=1.){
     vec3 base=panel==0.?coat.rgb:mix(coat.rgb,vec3(.94),.24);
     c=base*(.40+.83*shade)+.18*reflection+.075*edge;
   }
 }
 if(coat.w>.5 && s<=3.){
   vec3 base=coat.rgb;
   if(coat.w>1.5)base=mix(base,vec3(.38,.42,.47),.42);
   if(s==2.)base=mix(base,vec3(.85,.89,.94),.22);
   if(s==3.)base*=.68;
   c=base*(.31+.95*steel)+.32*reflection+.09*edge;
 }
 if(coat.w>1.5 && s>=21.)c=mix(c,vec3(.42,.46,.51)*(.39+.87*shade),.32);
 if(s<5.||s>=17.)c=min(c,vec3(.88))+.12*(1.-exp(-max(c-.88,vec3(0.))*6.));
 // Project the circuit into bind space so limbs never slide under their markings.
 if(blueEyes){
   if(s==7.)c=vec3(.56,.92,1.);
   if(s==8.)c=vec3(.04,.44,1.);
   if(s==6.&&bindPoint.y>2.65&&bindPoint.z>.12){
     float dx=abs(bindPoint.x-optics.x)-.22;
     vec2 delta=vec2(dx*.67,bindPoint.y-2.89-.22*dx-optics.y);
     c+=vec3(.015,.32,.88)*(1.-smoothstep(.045,.18,length(delta)))*(1.-optics.w);
   }
 }
 if(zTrace>.5){
   bool chief=zTrace>6.5;
   vec3 p=vec3(abs(bindPoint.x),bindPoint.y,bindPoint.z);
   if(s==7.||s==8.){
     c=s==7.?(chief?vec3(1.,.17,.24):vec3(1.,.045,.05)):vec3(.83,.0,.025);
   }else if(s==6.&&p.y>2.65&&p.z>.12){
     vec2 q=vec2(p.x-.22,p.y-2.89-.22*(p.x-.22)-optics.y);
     float halo=length(q*vec2(.64,1.));
     if(chief){
       float flame=abs(fract(q.x*19.+q.y*7.)-.5);
       float shadow=1.-smoothstep(.134,.196,halo-.09*flame);
       c=mix(c,vec3(.002,.001,.006),shadow);
     }
     c+=vec3(.83,.004,.023)*(1.-smoothstep(.046,.16,halo))*(chief?.95:.54)*(1.-optics.w);
   }else if(s==16.||(s>=17.&&s<=20.)){
     float variant=chief?2.:zTrace-1.;
     vec3 glow=chief?vec3(.68,.19,1.):variant<.5?vec3(.06,.85,1.):
       variant<1.5?vec3(1.,.43,.045):variant<2.5?vec3(.27,1.,.51):
       variant<3.5?vec3(1.,.12,.38):variant<4.5?vec3(.31,.42,1.):vec3(.94,.91,.18);
     float side=mod(variant,3.);
     float angle=side<.5?.45:side<1.5?-.54:.85;
     // Offset the network on the outer limbs, folding the paths back over each shell.
     float x=p.x-(p.y>2.5?0.:p.x>.82?.91:p.y<1.17?.33:0.);
     float y=p.y+.29*p.z;
     float band=fract(y*1.84+variant*.136);
     float bend=abs(band-.5);
     float path=x-.13-.062*side-angle*min(bend,.32)+.13*abs(p.z);
     float branch=abs(path-.74*max(0.,band-.31))+.65*max(0.,band-.72);
     float d=min(abs(path),branch);
     if(variant>=3.||chief)d=min(d,abs(path+.066)+max(0.,bend-.32)*.24);
     if(chief)d=min(d,abs(path+.16-.5*bend)+.48*max(0.,band-.46));
     float width=chief?.017:.009;
     float aa=clamp(fwidth(path)*.56,.002,.014);
     float line=1.-smoothstep(width-aa,width+aa,d);
     float bloom=1.-smoothstep(.0,chief?.092:.054,d);
     c=mix(c*.78,c,smoothstep(.0,width*2.6,d));
     c+=glow*bloom*bloom*(chief?.65:.36);
     c=mix(c,glow+.13*line,s==16.?1.:line);
   }
 }
 if(accent<0.)c=mix(c,vec3(.065,.078,.09)*(.5+shade)+vec3(.44,.11,.025)*edge,-accent);
 else c=mix(c,vec3(1.,.34,.13),accent*(.23+.44*edge));
 float alpha=1.;
 #ifdef HQ
 if(s==7.||s==8.)c=mix(vec3(.03,.06,.072),c*vec3(.76,1.1,1.22),power);
 else c*=.68+.27*power;
 alpha=visibility;
 #endif
 gl_FragColor=vec4(mix(c,vec3(.73,.77,.81),ghost),alpha);
 }`
export function dress(part,kit,i){
 if(!i)eyeAura(part,kit)
 part.geometry=geometryAt(plateIndex(kit,i))
 if(kit.set===2&&kit.boss)part.geometry=bossPlate(part.geometry,i)
 part.visible=!Array.isArray(kit)||!i||!!kit[i-1]
 applyFinish(part,kit,i)
}
