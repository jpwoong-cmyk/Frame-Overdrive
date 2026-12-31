// The cloud field and the vegetation share the same prevailing wind (east-northeast).
// All displacement is evaluated at the undisturbed world position. Never accumulate
// offsets in JS, so there is no drift and plants agree across terrain tile borders.
export const windUniforms=`
uniform float windPower,weatherTime;
const vec2 air=vec2(.92106,-.38942);
float gustAt(vec2 p){
 float x=dot(p,air),y=dot(p,vec2(-air.y,air.x));
 return .49+.30*sin(.252*x-1.39*weatherTime+.8*sin(.21*y))
            +.21*sin(.102*x-.076*y-.618*weatherTime);
}
`
export const bendPlants=windUniforms+`
uniform float grassPass;
vec3 bend(vec3 p,vec3 root,vec3 local,float seed,vec2 uv){
 if(grassPass>1.5){
  float amount=1.-smoothstep(7.,11.94,length(root.xz-cameraPosition.xz));
  p=mix(root,p,amount);
  if(amount<=.0)return p;
 }
 if(windPower<.001||local.y<=0.)return p;
 float size=length(instanceMatrix[0].xyz);
 float gust=gustAt(root.xz);
 float travel=weatherTime-.151*dot(root.xz,air);
 float pressure=windPower*(.25+.92*gust);
 vec2 lateral=vec2(-air.y,air.x);
 if(grassPass>.5){
  float h=clamp(local.y/.55,0.,1.36);
  float flutter=sin(5.55*travel+seed*4.+local.x*1.8)+.45*sin(8.7*travel+seed*5.);
  vec2 offset=air*(.139*pressure+windPower*.043*flutter)
      +lateral*.044*pressure*sin(travel*3.88+seed*5.5);
  offset*=h*h*size;
  if(grassPass>1.5)offset*=1.-smoothstep(7.,11.94,length(root.xz-cameraPosition.xz));
  p.xz+=offset;
  p.y-=.46*dot(offset,offset)/max(.11,local.y*size);
 }else{
  float h=clamp(local.y/11.1,0.,1.);
  float phase=travel*1.77+seed*1.67-.89*h;
  vec2 arc=air*(pressure*.415+windPower*(.213*sin(phase)+.068*sin(phase*1.88)))
          +lateral*.139*pressure*sin(1.74*travel+seed*3.);
  arc*=size*h*h*(.77+.35*seed);
  p.xz+=arc;
  p.y-=.55*dot(arc,arc)/max(1.,local.y*size);
  // Anchor each near bough at the trunk. Far silhouettes only bend at the crown.
  if(uv.y>0.&&uv.y<=.5){
   float tip=clamp(uv.y*2.,0.,1.)*min(1.,length(local.xz)*.82);
   float flutter=sin(3.61*travel+local.y*2.62+seed+local.z);
   p.y+=tip*pressure*(.127*flutter-.055);
   p.xz+=tip*pressure*(.132*air+.061*lateral*flutter);
  }
 }
 return p;
}
`
export const airLight=`
vec3 clearSky(vec3 ray){
 float h=max(0.,ray.y);
 float mu=clamp(dot(ray,sun),0.,1.);
 vec3 horizon=vec3(.805,.887,.945);
 vec3 zenith=vec3(.072,.353,.703);
 vec3 radiance=mix(horizon,zenith,pow(h,.459));
 radiance+=vec3(.134,.08,.023)*pow(1.-h,6.)*(.35+.65*mu);
 radiance+=vec3(1.,.873,.651)*(.22*pow(mu,6.)+.27*pow(mu,43.)+.54*pow(mu,265.));
 return radiance;
}
`
export const skyShader=airLight+`
uniform highp sampler3D cloudField;
uniform float cloudSteps;
void main(){
 vec3 d=normalize(wp-cameraPosition);
 vec3 blue=clearSky(d);
 float mu=max(0.,dot(sun,d));
 float y=max(.041,d.y);
 // Thin, windswept cirrus above the thicker lower layer.
 vec2 high=(d.xz/y)*.226+cameraPosition.xz/13200.-air*weatherTime*.00141;
 vec2 curl=vec2(density(high*1.7),density(high*1.17+.369))-.5;
 vec2 streak=mat2(.87,-.49,.49,.87)*(high+.018*curl);
 float veil=density(streak*vec2(.52,2.84)+.082*curl);
 float wisp=smoothstep(.46,.835,veil)*smoothstep(.17,.68,density(high*.79))*smoothstep(.04,.3,d.y);
 blue=mix(blue,vec3(.952,.973,.992),.38*wisp);
 // Integrate from the cloud base towards the sunlit crowns. R stores density,
 // G stores approximate transmittance towards the same sun as the valley.
 if(d.y>.059){
  vec2 slope=d.xz/y;
  vec2 start=(cameraPosition.xz+slope*(836.-cameraPosition.y)-air*weatherTime*9.8)/2580.+vec2(.027,.434);
  vec2 run=slope*.156;
  float inv=1./cloudSteps;
  float T=1.;
  vec3 lightSum=vec3(0.);
  float glint=pow(mu,16.);
  // A fixed per-pixel phase breaks up sampling bands without temporal shimmer.
  vec3 phase=fract(gl_FragCoord.xyx*vec3(.1031,.1030,.0973));
  phase+=dot(phase,phase.yzx+33.33);
  float offset=fract((phase.x+phase.y)*phase.z);
  float level=clamp(log2(24./(cloudSteps*y))-.51,0.,2.5);
  for(int i=0;i<40;i++){
   if(float(i)>=cloudSteps||T<.016)break;
   float t=(float(i)+.23+.54*offset)*inv;
   vec2 q=start+run*t;
   vec2 field=textureLod(cloudField,vec3(q,t),level).rg;
   if(field.r<.128)continue;
   float erosion=textureLod(surfaces,vec2(q.x+q.y*.33,q.y-q.x*.41)*9.7+vec2(.6*t,.08*t+.0032*weatherTime),.6+level).a;
   float den=smoothstep(.264,.568,field.r+(.238-.072*level)*(erosion-.5));
   float ext=1.-exp(-den*inv*10.8/max(.33,y));
   float illumination=field.g;
   vec3 ambient=mix(vec3(.534,.612,.722),vec3(.739,.8,.861),t);
   vec3 direct=vec3(1.,.92,.782)*(.58+.29*glint)*illumination;
   vec3 cloud=ambient+direct+.121*(erosion-.5);
   cloud+=vec3(.109,.079,.052)*glint*(1.-den);
   lightSum+=T*ext*cloud;
   T*=1.-ext;
  }
  float haze=smoothstep(.06,.4,d.y);
  vec3 clouds=lightSum+T*blue;
  blue=mix(blue,clouds,.38+.62*haze);
  blue+=vec3(1.,.882,.746)*T*(.53*pow(mu,1432.)+1.78*smoothstep(.99990,.99997,mu));
 }
 gl_FragColor=vec4(blue,1.);
}
`
