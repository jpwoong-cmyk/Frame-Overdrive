// This development reset isolates pilot saves, including old tabs still writing
// v1. Keep this generation stable across builds. Device settings and model
// storage intentionally live outside it.
const generation='v2'
const key=name=>name+'.'+generation
const perPilot=name=>id=>key(name)+'.'+encodeURIComponent(id)
export const saves={
 pilot:key('frame.hq.pilot'),
 active:key('frame.hq.active'),
 paint:key('frame-overdrive.player-paint'),
 gear:key('frame-overdrive.equipment'),
 crew:perPilot('frame.hq.crew'),
 colours:perPilot('frame.hq.paint'),
 fittings:perPilot('frame.hq.fittings'),
 needs:perPilot('frame.core.needs'),
 hunt:perPilot('frame.hunt'),
 salvage:key('valley.salvage'),
 wallet:id=>key('frame.hq.od')+'.'+(id?'pilot.'+id:'guest')
}
export function activePilot(storage=localStorage,session=sessionStorage){
 const id=session.getItem(saves.active)
 if(!id)return null
 const account=JSON.parse(storage.getItem(saves.pilot)||'null')
 return account?.id===id?id:null
}

// GitHub Pages projects share an origin. Only remove pre-reset Frame Overdrive
// pilot data. Repeat on load because a still-open v0.8 tab can write it again.
const oldKeys=new Set([
 'frame.hq.pilot.v1','frame.hq.active.v1','frame.hq.previous-paint',
 'frame-overdrive.equipment.v1','frame-overdrive.player-paint.v1',
 'frame-overdrive.signature-preview.v1','valley.salvage.v1'
])
const oldPrefixes=[
 'frame.hq.crew.v1.','frame.hq.paint.v1.','frame.hq.fittings.v1.',
 'frame.hq.od.v1.','frame.core.needs.v1.','frame.hunt.v1.'
]
export function eraseOldPilots(storage=localStorage,session=sessionStorage){
 const hadPilot=storage.getItem('frame.hq.pilot.v1')!==null
 for(const area of [storage,session]){
  const keys=Array.from({length:area.length},(_,i)=>area.key(i))
  for(const k of keys){
   if(k&&(oldKeys.has(k)||oldPrefixes.some(prefix=>k.startsWith(prefix))))area.removeItem(k)
  }
 }
 return hadPilot
}
