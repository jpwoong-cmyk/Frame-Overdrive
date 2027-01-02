import {navigation} from './navigation.mjs'
// Deck coordinates, looking towards the World gate from the floor plan.
export const zones=[
 {id:'recruit',label:'Recruit',action:'View starter companion',x:-2.12,z:7.97,color:'#ff9746'},
 {id:'equipment',label:'Armoury',action:'Open armoury',x:-15.32,z:5.63,color:'#ffb36c'},
 {id:'world',label:'World',action:'Enter world',x:-17,z:-5.72,color:'#7dd6ff'},
 {id:'repair',label:'Repairs',action:'Service crew',x:-14.1,z:.48,color:'#72f6c0'},
 {id:'lounge',label:'Off duty',action:'Watch the lounge',x:-1.5,z:-2.45,color:'#ffd893'},
 {id:'deployment',label:'Deploy',action:'Assign companions',x:4.42,z:10.4,color:'#ff935a'},
 {id:'training',label:'Training',action:'Open training',x:-9,z:-3.25,color:'#ffdb79'}
]
export const floor=navigation([-20,5.74,-8.18,15.17],[
 [-22,-19.9,-10,-5.98],[-14.2,-13.02,-10,-5.98],[-19.99,-14.4,-10,-7.22],
 [-7.62,-5.52,-8.5,-4.78],[-4.85,3.38,-10,-6.04],[4.03,8,-10,-2.63],
 [.81,3.87,-4.97,-3.14],[-21,-14.98,-3.65,.77],
 [-23,-19,2.25,15.6],[-18.95,-16.1,3.04,5.21],
 [-4.23,.01,3.62,6.39],[4.89,7.61,7.03,8.13],[4.89,7.61,12.81,14.02]
])
export const berths=[
 ['dance',-12.69,11.74,.04],['dance',1.69,11.4,-.38],
 ['slack',-2.61,-5.87,0],['slack',.53,-5.87,0],
 ['read',3.15,-5.72,1.48],['read',-4.47,-4.52,.41],
 ['study',3.36,-2.24,-.28],['study',-13.83,7.6,.26],
 ['inspect',-18.1,13.15,4.7],['inspect',-12.8,-4.91,2.97],
 ['watch',2.9,1.03,-1.8],['watch',-11.84,1.5,.23],
 ['watch',-.15,12.33,-1.04],['watch',-6.13,13.58,2.87],
 ['watch',-15.92,-4.77,2.49],['repair',-17.8,1.25,0],
 ['train',-11.55,-6.42,Math.PI/2],['fit',-16.45,9.72,0]
].map(([kind,x,z,yaw],index)=>({kind,x,z,yaw,index,seat:kind==='slack'}))
export const platform=berths.find(b=>b.kind==='fit')
export const liftAt=p=>.18*Math.max(0,Math.min(1,(2.63-Math.hypot(p.x-platform.x,p.z-platform.z))/.56))
