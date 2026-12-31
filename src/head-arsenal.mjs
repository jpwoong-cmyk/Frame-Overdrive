// Grade 01 original head equipment. Values are prototype balance, per emitter.
export const headGrade01={
 rattler01:{name:"Rattler",type:"Rotary Gatling",period:.105,speed:72,kick:.13,kind:"tracer",range:24,damage:9,charge:.16,heat:5,cooling:20,barrels:6},
 ironfang01:{name:"Ironfang",type:"Heavy Gatling",period:.18,speed:79,kick:.24,kind:"tracer",range:33,damage:17,charge:.30,heat:8,cooling:17,barrels:4},
 spark01:{name:"Spark",type:"Twin Plasma Cannon",period:.41,speed:34,kick:.19,kind:"orb",size:.13,range:25,damage:25,charge:.12,heat:12,cooling:23},
 ember01:{name:"Ember",type:"Twin Heavy Plasma",period:.78,speed:25,kick:.45,kind:"orb",size:.24,range:23,damage:52,charge:.38,heat:27,cooling:19},
 pulse01:{name:"Pulse",type:"Twin Precision Plasma",period:.98,speed:55,kick:.28,kind:"orb",size:.15,range:42,damage:45,charge:.54,heat:22,cooling:22}
};
// A single crown slot accepts either a central Gatling or these mirrored two-emitter sets.
export const crownPair=id=>Boolean(headGrade01[id]&&!headGrade01[id].barrels)
export const crownSpacing=.366

// Follow the dome with a small roll around the barrel axis. Rotate about
// the lower saddle contact so the base stays seated on the curved crown.
export const crownTilt=Math.PI/12
export const crownSaddle=.158
export function crownPlacement(side){
 const sign=side==='R'?-1:1
 return {x:sign*(crownSpacing+crownSaddle*Math.sin(crownTilt)),
         y:crownSaddle*(Math.cos(crownTilt)-1),
         roll:-sign*crownTilt, sign}
}
