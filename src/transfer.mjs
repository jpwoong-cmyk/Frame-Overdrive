import {Vector3,Quaternion} from 'three'
import {solve,names,rest,modes} from './kinematics.mjs'

// Punch out the live panel in cells. Real text, button outlines and focus rings
// share one mask, even when a long pilot name has wrapped.
export function dissolve(panel){
 const bounds=panel.getBoundingClientRect()
 const grid=document.createElement('canvas'),dust=document.createElement('canvas')
 const side=Math.max(5,Math.round(bounds.width/43))
 grid.width=Math.ceil(bounds.width);grid.height=Math.ceil(bounds.height)
 dust.width=grid.width+112;dust.height=grid.height+100
 Object.assign(dust.style,{position:'fixed',width:dust.width+'px',height:dust.height+'px',right:'auto',bottom:'auto',left:(bounds.x-104)+'px',top:(bounds.y-55)+'px',pointerEvents:'none',zIndex:6})
 document.body.append(dust)
 const g=grid.getContext('2d'),d=dust.getContext('2d')
 const bits=[]
 for(const el of panel.querySelectorAll('b,h2,p,button')){
  const box=el.getBoundingClientRect()
  if(!box.width||!box.height)continue
  const x=box.x-bounds.x,y=box.y-bounds.y
  const isKey=el.classList.contains('primary')
  if(isKey){d.fillStyle=getComputedStyle(el).backgroundColor;d.fillRect(104+x,55+y,box.width,box.height)}
  const style=getComputedStyle(el)
  d.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;d.fillStyle=style.color
  d.textBaseline='middle';d.textAlign=isKey?'center':'left'
  d.fillText(isKey?el.textContent.toUpperCase():el.textContent,104+x+(isKey?box.width/2:0),55+y+box.height/2,box.width)
 }
 const pixels=d.getImageData(104,55,grid.width,grid.height).data
 for(let y=0;y<grid.height;y+=side)for(let x=0;x<grid.width;x+=side){
  const time=.47*(1-x/grid.width)+.08*y/grid.height+.17*Math.random()
  let color=''
  for(let j=y;j<Math.min(y+side,grid.height)&&!color;j+=2)for(let i=x;i<Math.min(x+side,grid.width);i+=2){
   const k=(j*grid.width+i)*4
   if(pixels[k+3]>120){color='rgb('+pixels[k]+','+pixels[k+1]+','+pixels[k+2]+')';break}
  }
  bits.push({x,y,time,color,dx:12+86*Math.random(),dy:68*Math.random()-40,size:side*(.33+.61*Math.random())})
 }
 d.clearRect(0,0,dust.width,dust.height)
 let finished=false
 return progress=>{
  if(finished)return
  if(progress>=1){
   panel.hidden=true;panel.style.maskImage='';dust.remove();finished=true;return
  }
  g.clearRect(0,0,grid.width,grid.height);d.clearRect(0,0,dust.width,dust.height)
  for(const b of bits){
   const u=(progress-b.time)/.28
   if(u<0)g.fillRect(b.x,b.y,side,side)
   else if(u<1&&b.color){
    d.fillStyle=b.color;d.globalAlpha=1-u*u
    const size=b.size*(1-.65*u)
    d.fillRect(Math.round(104+b.x-u*b.dx),Math.round(55+b.y+u*b.dy),size,size)
   }
  }
  panel.style.maskImage='url('+grid.toDataURL()+')'
 }
}
// HQ idle stands 0.55 units ahead of the skeleton's origin. Recenter first,
// then mix joint pivots and rotations separately so armour never shears.
export function stride(bones,eyes,phase,weight,clock,turn=0,look=0){
 for(const matrix of bones)matrix.elements[14]-=.55
 if(weight<=0)return
 const {matrices}=solve('walk',phase,{}, {runWeight:1,sprintBlend:0,turn,look,time:clock})
 const a=new Vector3(),b=new Vector3(),q=new Quaternion(),r=new Quaternion(),one=new Vector3(1,1,1)
 for(const [i,name] of names.entries()){
  const bone=bones[i],walk=matrices[name]
  if(weight>=1){bone.copy(walk);continue}
  a.copy(rest[name]).applyMatrix4(bone)
  b.copy(rest[name]).applyMatrix4(walk)
  q.setFromRotationMatrix(bone).slerp(r.setFromRotationMatrix(walk),weight)
  a.lerp(b,weight).sub(b.copy(rest[name]).applyQuaternion(q))
  bone.compose(a,q,one)
 }
 eyes.x+=(.038*look-eyes.x)*weight;eyes.y*=1-weight;eyes.z*=1-weight
}
export const cycleLength=modes.walk.stride
