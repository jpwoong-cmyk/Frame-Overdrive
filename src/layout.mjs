import {navigation} from './navigation.mjs'
export const zones=[
 {id:'recruit',label:'Crew terminal',action:'Recruit companions',x:-5.95,z:1.92,color:'#7fe9ff'},
 {id:'equipment',label:'Armoury',action:'Open armoury',x:-9.47,z:-2.63,color:'#ffb36c'},
 {id:'world',label:'World',action:'Enter world',x:.1,z:-7.05,color:'#7dd6ff'},
 {id:'repair',label:'Repairs',action:'Service crew',x:-13.58,z:2.4,color:'#72f6c0'},
 {id:'lounge',label:'Common room',action:'View crew',x:-11.2,z:12.9,color:'#ffd893'},
 {id:'deployment',label:'Deploy',action:'Assign companions',x:4.42,z:10.4,color:'#ff935a'},
 {id:'training',label:'Practice',action:'Open practice',x:-1.25,z:14.12,color:'#aaaaff'}
]
// Local deck coordinates, including clearance for arms and the active tools.
export const floor=navigation([-20,5.74,-8.18,15.17],[
 [-7.34,-4.35,-1.5,.79],[-23,-19,-9,6.8],[-22,-16,7.65,10.26],[-16,-13.15,7.65,10.26],
 [-17.7,-14,10.9,13.37],[-10.5,-7.54,7.55,9.57],
 [-5.45,-4.1,-12,-6.05],[4.35,7.8,-11,-5.93],
 [-19.88,-14.66,-.3,3.45],[-10.91,-8.25,-5.64,-3.76],[-1.65,-.11,8.13,11.68],
 [4.89,7.61,7.03,8.13],[4.89,7.61,12.81,14.02]
])
export const berths=[
 ['dance',-7.74,4.96,.04],['dance',1.69,7.4,-.38],
 ['slack',-18.11,10.34,.12],['slack',-14.97,10.34,-.07],
 ['read',-11.45,9.18,.27],['read',-12.32,5.96,.41],
 ['study',-8.98,10.52,-.28],['study',-17.25,-4.48,.26],
 ['inspect',-11.28,-6.73,2.76],['inspect',-3.43,-5.69,2.97],
 ['watch',1.53,-3.75,-1.8],['watch',-9.52,-.35,.23],
 ['watch',-.15,12.33,-1.04],['watch',-6.13,13.58,2.87],
 ['watch',-15,-1.55,2.49],['repair',-17,4.05,0],
 ['train',-5.98,9.65,Math.PI/2],['fit',-14.18,-5.09,0]
].map(([kind,x,z,yaw],index)=>({kind,x,z,yaw,index}))

export const platform=berths.find(b=>b.kind==='fit')
export const liftAt=p=>.18*Math.max(0,Math.min(1,(2.63-Math.hypot(p.x-platform.x,p.z-platform.z))/.56))
