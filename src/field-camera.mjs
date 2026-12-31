import * as T from 'three'
import {obstructed,ground} from './region.mjs'
const V=T.Vector3,clamp=T.MathUtils.clamp
export function follow(camera){
 let angle=0,slope=.149,locked=false
 return {
  reset(){angle=0;slope=.149;locked=false},
  get angle(){return angle},get slope(){return slope},
  get locked(){return locked},toggle(){locked=!locked},
  turn(x,y){if(!locked){angle+=x;slope=clamp(slope+y,-.49,.99)}},
  face(p,t){if(!t)locked=false;if(locked)angle=Math.atan2(t.x-p.x,p.z-t.z)},
  track(p,t,height,aspect,near){
   const pivot=new V(p.x,p.y+3.78+Math.max(0,height-1.39)*.69,p.z)
   const dist=aspect<.86?10.9:8.82,side=aspect<.86?1.2:2.04
   const eye=new V(Math.cos(angle)*side-Math.sin(angle)*dist*Math.cos(slope),
    dist*Math.sin(slope),Math.sin(angle)*side+Math.cos(angle)*dist*Math.cos(slope)).add(pivot)
   const ratio=obstructed(pivot,eye,near)
   if(ratio<1)eye.lerpVectors(pivot,eye,Math.max(.08,ratio-.04))
   eye.y=Math.max(eye.y,ground(eye.x,eye.z)+.63)
   camera.position.copy(eye)
   camera.rotation.set(-slope,-angle,0,'YXZ')
   if(locked&&t)camera.lookAt(t)
   camera.updateMatrixWorld()
  }
 }
}
