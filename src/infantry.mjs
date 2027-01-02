// Rigid stampings for FrameX infantry. Coordinates are in the same Y-up rest
// space as export.py. Each slot keeps its own joint, material IDs and pivot.
import {BufferGeometry,BufferAttribute,Vector2,Vector3,ShapeUtils} from 'three'

// Family order follows set-meta. The first outline is the bracer/greave,
// the second is one half of the breastplate, extending out from the core.
// Width, flare, rake and length also reshape the underlying shell.
const patterns=[
 // Sovereign • swept mantles, tapering shields
 [1.04,.10,.12,1.03, [-1,.68,0,1,1,.68,.83,-.34,0,-1,-.83,-.34],
  [0,.36,.45,.61,1,1,.88,.12,.54,-.18,0,-.62]],
 // Breaker • impact wedges with an inset step
 [1.13,-.19,-.12,1.06, [-.9,1,.52,1,1,.45,1,-.86,.25,-.86,.05,-.58,-1,-.58],
  [0,.3,.3,.94,.94,.73,1,.09,.67,.09,.83,-.27,.25,-.72,0,-.61]],
 // Bastion • broad chamfered blocks
 [1.19,.14,0,1.02, [-1,.73,-.79,1,.79,1,1,.73,1,-.69,.74,-.94,-.74,-.94,-1,-.69],
  [0,.68,.21,.92,.83,.92,1,.61,1,-.31,.66,-.67,0,-.67]],
 // Duplex • split and offset
 [.97,.04,.24,.89, [-1,.75,-.17,1,0,.6,.35,1,1,.7,1,-.52,.36,-1,0,-.57,-.35,-.88,-1,-.63],
  [0,.77,.46,.77,.57,.34,.68,.86,1,.86,1,-.21,.47,-.21,.25,-.68,0,-.68]],
 // Carapace • rounded overlapping shell
 [1.09,-.09,.03,1.05, [-1,.26,-.87,.7,-.5,.94,0,1,.5,.94,.87,.7,1,.26,.85,-.53,.51,-.79,0,-.96,-.51,-.79,-.85,-.53],
  [0,.44,.33,.9,.66,.91,.91,.68,1,.17,.95,-.23,.65,-.46,.29,-.53,0,-.33]],
 // Precision • slender long keels
 [.92,.25,.06,1.1, [-1,.46,0,1,1,.46,.39,-.46,0,-1,-.39,-.46],
  [0,.65,.53,.36,.99,.74,.73,.04,.24,-.47,0,-.98]],
 // Equinox • horizontal balances
 [1.01,.02,-.03,.88, [-1,.9,1,.9,1,.32,.72,.08,1,-.19,.64,-.73,0,-1,-.64,-.73,-1,-.19,-.72,.08,-1,.32],
  [0,.56,1,.67,.92,.31,.42,.11,1,.03,.79,-.37,.25,-.44,0,-.2]],
 // Requiem • hooked trailing edges
 [.94,-.22,.40,1.11, [-1,.26,-.3,.6,1,1,.52,.17,.9,-.92,.02,-.5,-.57,-1],
  [0,-.35,.58,.86,1,1,.67,.39,.93,.19,.38,-.16,.2,-.79]],
 // Stratos • arrowheads
 [.96,.35,.34,.96, [-1,.68,-.23,.38,1,1,.42,-.34,-.16,-1],
  [0,.14,.65,.83,1,.99,.68,.23,.88,.22,.18,-.71,0,-.65]],
 // Dominion • stepped keystone
 [1.14,.2,-.06,1.1, [-1,.69,-.45,.69,-.32,1,.32,1,.45,.69,1,.69,.69,-.59,.29,-1,-.29,-1,-.69,-.59],
  [0,.96,.41,.96,.41,.53,.9,.53,1,-.12,.65,-.27,.65,-.58,.3,-.76,0,-.72]],
 // Aether • channelled, upswept
 [.95,-.12,.32,1.04, [-1,.88,-.34,.39,.31,.36,1,.94,.78,-.2,.21,-.91,-.21,-.96,-.84,-.29],
  [0,.47,.48,.18,.76,.37,1,.92,.93,.08,.73,-.35,.37,-.56,0,-.32]],
 // Mirage • paired fins
 [.93,.16,.49,.94, [-.93,.98,-.21,.37,.96,1,.68,.07,1,-.23,.16,-.46,-.46,-1],
  [0,.59,.57,.45,1,1,.81,.07,.98,-.33,.33,-.19,0,-.61]]
]

// Cross sections of the raised helmet rails and shoulder mantles, running
// outward from the mount. Each point is [x, y, z, half-height, half-depth].
const profiles=[
 // Sovereign: upswept mane
 [[[.36,3.28,.14,.126,.15],[.56,3.36,.04,.11,.13],[.67,3.53,-.08,.073,.093],[.72,3.72,-.22,.009,.013]],
  [[.53,2.3,0,.16,.235],[.87,2.38,-.02,.18,.35],[1.1,2.47,-.09,.118,.268],[1.31,2.66,-.19,.01,.03]]],
 // Breaker: segmented scroll
 [[[.46,3.28,0,.106,.126],[.59,3.47,.03,.114,.12],[.779,3.48,.101,.097,.096],[.878,3.36,.187,.078,.087],[.847,3.22,.27,.062,.059],[.746,3.22,.341,.018,.029]],
  [[.56,2.29,0,.16,.23],[.86,2.31,0,.237,.337],[1.11,2.213,.03,.202,.317],[1.227,2.043,.046,.109,.233]]],
 // Bastion: heavy upturned horns
 [[[.41,3.255,-.018,.154,.167],[.687,3.26,-.019,.124,.126],[.907,3.34,.046,.08,.086],[1.02,3.54,.132,.012,.018]],
  [[.51,2.27,0,.17,.234],[.692,2.314,0,.246,.332],[1.134,2.308,0,.242,.338],[1.289,2.245,0,.157,.26]]],
 // Duplex: staggered twin ridges
 [[[.13,3.32,-.12,.071,.159],[.267,3.522,-.156,.074,.147],[.397,3.637,-.207,.063,.112],[.5,3.679,-.25,.027,.085]],
  [[.544,2.284,-.02,.127,.207],[.774,2.35,-.057,.138,.275],[1.053,2.371,-.095,.125,.253],[1.337,2.498,-.15,.031,.172]]],
 // Carapace: domed flanks
 [[[.35,3.363,-.056,.112,.243],[.527,3.32,-.06,.133,.236],[.669,3.216,-.069,.114,.205],[.741,3.07,-.116,.052,.13]],
  [[.53,2.285,0,.149,.239],[.762,2.339,0,.181,.314],[.973,2.31,0,.196,.342],[1.124,2.213,0,.18,.307],[1.191,2.047,0,.146,.248],[1.173,1.897,0,.054,.128]]],
 // Precision: high narrow swept vanes
 [[[.42,3.23,-.04,.09,.124],[.542,3.475,-.15,.064,.124],[.572,3.754,-.382,.006,.026]],
  [[.522,2.318,-.015,.099,.142],[.744,2.415,-.06,.119,.259],[1.019,2.46,-.16,.068,.183],[1.203,2.594,-.354,.01,.023]]],
 // Equinox: horizontal counterweights
 [[[.42,3.274,-.047,.077,.223],[.539,3.412,-.083,.056,.198],[.887,3.412,-.09,.052,.14],[.944,3.38,-.09,.026,.085]],
  [[.475,2.34,0,.102,.17],[.656,2.437,0,.094,.242],[1.292,2.437,0,.091,.241],[1.408,2.411,0,.043,.172]]],
 // Requiem: hooked blades
 [[[.391,3.289,-.14,.111,.13],[.643,3.418,-.23,.095,.126],[.757,3.599,-.255,.063,.087],[.716,3.719,-.224,.042,.063],[.602,3.759,-.178,.007,.015]],
  [[.49,2.285,-.02,.133,.157],[.778,2.372,-.089,.163,.247],[1.109,2.334,-.177,.107,.202],[1.243,2.168,-.293,.071,.113],[1.218,1.973,-.355,.008,.019]]],
 // Stratos: long swept wings
 [[[.375,3.214,.017,.088,.131],[.593,3.338,-.205,.095,.191],[.959,3.593,-.605,.006,.022]],
  [[.516,2.314,0,.123,.174],[.739,2.36,-.13,.16,.253],[1.078,2.412,-.362,.114,.158],[1.395,2.554,-.668,.013,.026]]],
 // Dominion: arching crown
 [[[.452,3.219,-.158,.123,.161],[.573,3.521,-.19,.107,.145],[.466,3.688,-.22,.089,.099],[.279,3.779,-.247,.057,.076],[.18,3.74,-.277,.018,.042]],
  [[.511,2.294,-.016,.15,.18],[.764,2.473,-.04,.172,.289],[.898,2.478,-.044,.17,.29],[1.124,2.229,-.028,.183,.284],[1.168,2.019,0,.126,.208]]],
 // Aether: double bend
 [[[.397,3.313,-.02,.084,.144],[.578,3.253,-.078,.077,.148],[.735,3.29,-.16,.061,.123],[.821,3.482,-.26,.048,.075],[.927,3.563,-.318,.008,.021]],
  [[.501,2.292,0,.141,.158],[.744,2.34,0,.193,.296],[1.041,2.247,-.081,.125,.204],[1.22,2.303,-.153,.08,.143],[1.336,2.487,-.267,.015,.031]]],
 // Mirage: webbed double fins
 [[[.394,3.241,.005,.121,.177],[.673,3.412,-.135,.129,.139],[.927,3.555,-.294,.015,.029]],
  [[.532,2.315,0,.131,.144],[.763,2.359,-.047,.18,.287],[1.082,2.26,-.136,.175,.21],[1.371,2.182,-.306,.017,.045]]]
]

// A pressed plate has a back flange, a bevel and a raised face. Build the
// indices only once per cut. Reflected parts need their winding reversed.
const cuts=new Map()
function contour(path){
 if(cuts.has(path))return cuts.get(path)
 const points=[]
 for(let i=0;i<path.length;i+=2)points.push(new Vector2(path[i],path[i+1]))
 if(ShapeUtils.isClockWise(points))points.reverse()
 const faces=ShapeUtils.triangulateShape(points,[])
 const cut={points,faces}
 cuts.set(path,cut)
 return cut
}
const strip=[-1,0,-.58,.6,1,1,.74,.15,-.53,-.48]
const ridge=[-1,.8,0,1,1,.8,.7,.16,0,-.5,-.7,.16]
const clamp=v=>Math.max(-1,Math.min(1,v))

export function bodyPlate(source,family,slot){
 const [width,flare,rake,length,face,wing]=patterns[family]
 const side=slot%2?-1:1
 const part=slot===1||slot===5?slot:slot&~1
 const base=family===0?21:40+5*(family-1)
 const dark=base+3,edge=base+2
 const {position,finish,joint}=source.attributes
 const pos=position.array.slice()
 // Taper the actual case, leaving hand, hip, ankle and sole contacts in place.
 for(let k=0;k<pos.length;k+=3){
  const x=pos[k],y=pos[k+1],z=pos[k+2]
  const f=finish.array[k/3]
  if(part===1){
   const h=Math.max(0,y-3.08)
   pos[k]=x*(1+Math.max(0,Math.abs(x)-.445)*.76+h*(width-1)*.62)
   pos[k+1]+=h*(length-1)*.65
   pos[k+2]-=Math.max(0,-z)*(.105+rake*.47)
  }else if(part===6){
   const outer=Math.max(0,side*x-.69)
   pos[k]+=side*outer*(width-1+flare*(y-2.2)+.09)
   pos[k+1]+=outer*(.35*flare-.18*rake)
   pos[k+2]=z*length-rake*outer*.52
  }else if(part===2){
   const back=Math.max(0,-z-.06)
   pos[k]=x+side*((width-1)*.16+back*flare*.35)
   pos[k+1]+=back*rake*.52
   pos[k+2]=z+back*(.06-rake*.85)
  }else if(part===4){
   const chin=clamp((2.76-y)/.26)
   pos[k]=x*(1+chin*(width-1+flare*.24))
   pos[k+1]-=chin*((length-1)*.28+.065*rake*(1-Math.abs(x)*2))
   pos[k+2]+=Math.max(0,z-.15)*(width-1+flare)*.32
  }else if(part===5){
   if(y<1.61||f>=4)continue
   const h=clamp((y-2.14)/.27)
   pos[k]=x*(1+.65*(width-1)+flare*h*.28)
   pos[k+1]+=Math.abs(x)*rake*.23
   pos[k+2]=z*(1+(width-1)*.31+flare*h*.12)
  }else if(part===8||part===10){
   const arm=part===8,h=clamp((y-(arm?1.51:.76))/(arm?.28:.3))
   const cx=side*(arm?1.12-h*.116:.474-h*.041)
   const cz=arm?.146-h*.048:.045+h*.028
   const scale=width+flare*h*.48
   pos[k]=cx+(x-cx)*scale+side*rake*.11*h
   pos[k+1]+=h*(length-1)*.2
   pos[k+2]=cz+(z-cz)*(1+(scale-1)*.46)
  }else if(part===12&&f!==5){
   const toe=clamp((z-.1)/.45)
   const raised=Math.min(1,Math.max(0,(y-.08)/.12))
   const cx=side*(.566+z*.133)
   pos[k]=cx+(x-cx)*(1+raised*(width-1-flare*toe*.48))
   pos[k+1]+=raised*((length-1)*.38-.15*rake*toe)
   pos[k+2]+=raised*toe*rake*.16
   pos[k+2]-=.30*raised*Math.max(0,z-.20)
  }
 }

 const extra=[],surfaces=[],indices=[]
 const a=new Vector3(),b=new Vector3(),n=new Vector3()
 function polygon(m,...corners){
  const first=position.count+extra.length/3
  for(const p of corners){extra.push(...p);surfaces.push(m)}
  indices.push(first,first+1,first+2)
  if(corners.length===4)indices.push(first,first+2,first+3)
 }
 function rail(s,profile,accent){
  // Bevel the leading edge and sweep the cross section normal to the path.
  const shape=[[1,.55],[.74,1],[-.65,1],[-1,.57],[-1,-.6],[-.6,-1],[.74,-1],[1,-.55]]
  let prev
  for(let i=0;i<profile.length;i++){
   const [x,y,z,h,d]=profile[i],p=profile[Math.max(0,i-1)],q=profile[Math.min(profile.length-1,i+1)]
   const angle=Math.atan2(q[1]-p[1],q[0]-p[0])
   const ring=shape.map(([u,v])=>[s*(x-h*u*Math.sin(angle)),y+h*u*Math.cos(angle),z+v*d])
   for(let j=0;j<ring.length;j++){
    const k=(j+1)%ring.length
    if(prev)polygon([accent,base,dark,dark,dark,base,accent,base+1][j],prev[j],ring[j],ring[k],prev[k])
    if(!i||i===profile.length-1)polygon(i?accent:base,[s*x,y,z],ring[j],ring[k])
   }
   prev=ring
  }
 }
 function stamp(path,material,origin,U,V,D,depth=.064){
  const {points,faces}=contour(path)
  const [x,y,z]=origin
  const det=n.crossVectors(a.fromArray(U),b.fromArray(V)).dot(new Vector3(...D))
  function point(t,scale,d){
   const u=t.x*scale,v=t.y*scale
   return [x+u*U[0]+v*V[0]+d*D[0],y+u*U[1]+v*V[1]+d*D[1],z+u*U[2]+v*V[2]+d*D[2]]
  }
  function facet(m,...corners){
   if(det<0)corners.reverse()
   polygon(m,...corners)
  }
  const back=points.map(t=>point(t,1,-depth))
  const lip=points.map(t=>point(t,1,-.012))
  const front=points.map(t=>point(t,.91,0))
  for(let i=0;i<points.length;i++){
   const j=(i+1)%points.length
   facet(dark,back[i],back[j],lip[j],lip[i])
   facet(material===base?base+1:material,lip[i],lip[j],front[j],front[i])
  }
  for(const [i,j,k] of faces){
   facet(material,front[i],front[j],front[k])
   facet(dark,back[k],back[j],back[i])
  }
 }
 const forward=[0,0,1],backward=[0,0,-1],out=[side,0,0]
 if(part===1||part===6){
  const helmet=part===1
  const profile=profiles[family][helmet?0:1]
  for(const s of helmet?[-1,1]:[side]){
   const accent=family===3&&s<0?dark:edge
   rail(s,profile,accent)
   if([0,5,8,11].includes(family)){
    const feather=profile.map(([x,y,z,h,d])=>[.4+(x-.4)*.84,y-(helmet?.161:.174),z-.05,h*.59,d*.81])
    rail(s,feather,base+1)
   }
  }
 }else if(part===2){
  // A swept side guard cups the ear bearing and follows the cheek seam.
  const h=.185*length
  stamp(wing,base,[side*.679,2.949,-.08],[side*(-.10),rake*.21,-.41*length],[0,h,0],out,.155)
  stamp(face,base,[side*(.721+(width-1)*.16),2.966,-.037],[0,.016,-.144*width],[0,.157*length,-.058*rake],out)
  stamp(face,edge,[side*(.739+(width-1)*.16),2.966,-.037],[0,0,-.074],[0,.083,0],out,.03)
 }else if(part===4){
  // One continuous chin guard below the optics. No mouth markings.
  stamp(ridge,base,[0,2.576,.56+(width-1+flare)*.105],[.125*width,0,0],[0,.12*length,.056],forward,.153)
  for(const s of [-1,1])stamp(wing,base,[s*.132,2.624,.532],[s*.269,.017,-.208],[0,.102*length,.035],forward,.112)
 }else if(part===5){
  // Keep the round power socket unobstructed and wrap the same motif onto the back.
  for(const s of [-1,1]){
   const u=.385+(width-1)*.16
   stamp(wing,base,[s*.14,2.127,.421],[s*u,.041,-.159],[0,.24*length,-.03],forward,.138)
   stamp(wing,edge,[s*.154,2.134,.438],[s*u*.89,.05,-.144],[0,.072,-.009],forward,.039)
   stamp(wing,base,[s*.162,2.111,-.394],[s*(u-.052),.049,.162],[0,.237*length,.014],backward,.123)
   stamp(wing,dark,[s*.179,2.097,-.407],[s*(u-.094),.05,.144],[0,.058,0],backward,.033)
  }
  for(const s of [-1,1]){
   stamp(wing,base,[s*.002,1.796,.345],[s*.232*width,.082,-.065],[0,.139,.009],forward,.086)
   stamp(wing,dark,[s*.167,2.141,-.438],[s*.206,.025,.065],[0,.211,.014],backward,.141)
   stamp(wing,edge,[s*.172,2.149,-.451],[s*.171,.024,.054],[0,.071,.005],backward,.032)
  }
 }else if(part===8){
  const tilt=-.1+.11*rake
  stamp(face,base,[side*1.122,1.511,.426+(width-1)*.11],[side*.226*width,.085,0],[side*tilt,.228*length,-.06],forward,.125)
  stamp(strip,edge,[side*1.108,1.559,.439+(width-1)*.11],[side*.151,.057,-.013],[side*tilt*.2,.045,-.012],forward,.035)
  stamp(wing,base,[side*1.17,1.44,-.14],[side*.168,.122,.055],[side*tilt,.179*length,-.038],backward,.089)
 }else if(part===10){
  stamp(face,base,[side*.46,.782,.439+(width-1)*.139],[side*.243*width,.013,0],[side*(-.048+rake*.104),.287*length,.044],forward,.155)
  stamp(face,dark,[side*.457,.81,.461+(width-1)*.139],[side*.149*width,.008,0],[side*(-.029+rake*.06),.172*length,.026],forward,.041)
  stamp(face,base,[side*.457,.81,.474+(width-1)*.139],[side*.122*width,.006,0],[side*(-.024+rake*.05),.142*length,.021],forward,.026)
  stamp(wing,base,[side*.35,.731,-.278],[side*.324,.034,.082],[side*(-.036+rake*.07),.205,.008],backward,.097)
 }else if(part===12){
  // Toe fairing and heel stop terminate above the untouched tread.
  stamp(face,base,[side*.614,.257,.529+rake*.119],[side*.25*width,0,-.037],[side*(-.016+rake*.134),.123*length,-.153],forward,.135)
  stamp(ridge,edge,[side*.619,.251,.555+rake*.119],[side*.155*width,0,-.023],[side*(-.006+rake*.052),.043,-.054],forward,.048)
  stamp(face,base,[side*.537,.218,-.346-rake*.10],[side*.23*width,0,.028],[side*.025,.126*length,.059],backward,.124)
 }
 // Append to a single indexed mesh, keeping one draw per slot and all
 // original bone ranges (in particular the separate belt and spine).
 const g=new BufferGeometry()
 function append(name,original,more,size){
  const array=new Float32Array(original.length+more.length)
  array.set(original);array.set(more,original.length)
  g.setAttribute(name,new BufferAttribute(array,size))
 }
 append('position',pos,extra,3)
 append('finish',finish.array,surfaces,1)
 append('joint',joint.array,new Float32Array(surfaces.length).fill(joint.getX(0)),1)
 const ids=new Uint32Array(source.index.count+indices.length)
 ids.set(source.index.array);ids.set(indices,source.index.count)
 g.setIndex(new BufferAttribute(ids,1))
 // Vertices are split at the authored hard edges. Refit the normals to the new contours.
 g.computeVertexNormals()
 g.computeBoundingBox()
 return g
}
