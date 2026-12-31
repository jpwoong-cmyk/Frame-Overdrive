import * as T from 'three'
import {fitOpponent} from './equipment.mjs'
import {solve,rest} from './kinematics.mjs'
// The fallback and the unit tests use exactly the same socket matrices and animated hit zones.
export function lightRig(load){
 const model=new T.Group(),gear=fitOpponent(model,load,Array(13).fill(1),rest)
 return {model,gear,pose(mode,t,effects,live){
  const {matrices,p,recoil,air}=solve(mode,t,effects,live)
  gear.update(matrices,0,recoil,air,mode==='run'?.7:0,live.flashes,live.utilities)
  live.joints=p
  return p.Hips.y
 }}
}
export const npcGear=['striker01','nova01','nova01','striker01'].map(armR=>({armR}))
