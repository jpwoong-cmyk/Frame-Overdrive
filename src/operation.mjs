export const duration=600
export function clock(seconds){
 const n=Math.max(0,Math.ceil(seconds))
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
// Camera-relative bearing. World north is -Z.
export const bearing=(p,t,yaw)=>Math.atan2(t.x-p.x,p.z-t.z)-yaw
export function scan(p,mission,yaw){
 const sectors=Array(8).fill(0)
 if(mission.enemy)for(const block of mission.blocks)for(const u of block.units){
  if(u.hp&&u.side===mission.enemy&&Math.hypot(p.x-u.x,p.z-u.z)<=180){
   const i=Math.round(bearing(p,u,yaw)*4/Math.PI)
   sectors[(i%8+8)%8]++
  }
 }
 return sectors
}
export function arrows(c,sectors,x,y,r){
 sectors.forEach((n,i)=>{
  if(!n)return
  c.save();c.translate(x,y);c.rotate(i*Math.PI/4)
  c.fillStyle=n>=8?'#ff1726':n>=4?'#ff5748':'#ffb5ae'
  c.lineWidth=2;c.strokeStyle='#200e12'
  c.beginPath();c.moveTo(0,-r-11);c.lineTo(11,-r);c.lineTo(0,-r-4);c.lineTo(-11,-r);c.closePath();c.stroke();c.fill()
  c.translate(0,-r-20);c.rotate(-i*Math.PI/4)
  c.font='bold 12px monospace';c.textAlign='center';c.strokeText(n,0,4);c.fillText(n,0,4);c.restore()
 })
}
