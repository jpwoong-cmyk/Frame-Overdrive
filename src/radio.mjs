// Short, non-musical formant bursts. Unlock from a user gesture and disconnect on hang-up.
export function radio({pitch,tempo},sound){
 let ctx,bus
 function stop(){
  if(bus){bus.disconnect();bus=null}
 }
 function unlock(){
  if(sound.muted||!globalThis.AudioContext)return
  try{
   ctx??=new AudioContext()
   if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }catch{}
 }
 function speak(text){
  stop()
  if(!ctx||sound.muted)return
  bus=ctx.createGain();bus.gain.value=.075;bus.connect(ctx.destination)
  let at=ctx.currentTime+.024
  for(const word of text.split(/\s+/).slice(0,22)){
   const seed=word.codePointAt(0)||87
   const length=(.06+Math.min(word.length,9)*.012)/tempo
   const amp=ctx.createGain(),filter=ctx.createBiquadFilter()
   filter.type='bandpass';filter.Q.value=3
   filter.frequency.setValueAtTime(pitch*(530+seed%8*87),at)
   filter.frequency.exponentialRampToValueAtTime(410+word.length*44,at+length)
   amp.gain.setValueAtTime(.001,at);amp.gain.linearRampToValueAtTime(.8,at+.014)
   amp.gain.exponentialRampToValueAtTime(.001,at+length)
   filter.connect(amp);amp.connect(bus)
   for(const f of [106+seed%39,239+word.length*9]){
    const o=ctx.createOscillator();o.type='sawtooth'
    o.frequency.setValueAtTime(pitch*f*1.25,at);o.frequency.exponentialRampToValueAtTime(pitch*f*.74,at+length)
    o.connect(filter);o.start(at);o.stop(at+length+.01)
   }
   at+=length+(/[.!?,]$/.test(word)?.106:.018)
  }
 }
 return {unlock,speak,stop,toggle(){
  sound.muted=!sound.muted
  if(sound.muted)stop();else unlock()
  return sound.muted
 },dispose(){stop();ctx?.close().catch(()=>{});ctx=null}}
}
