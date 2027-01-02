// A flat illuminated inlay. Text follows the floor perspective in both camera modes.
export function deckRecord({art,ring,lit},x,z,id,{wins,losses,streak}){
 const blue=lit(0x58dfff),white=lit(0xdafaff)
 ring(x,z,.019,3.84,.044,blue)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  ring(x,z,.021,3.7,.086,i%3?blue:white,.46,a+.032)
  ring(x,z,.022,3.91,.19,white,.016,a)
 }
 art(x,.017,z,9.2,9.2,(c,w,h)=>{
  c.translate(w/2,h/2)
  const r=w*.409,glow=c.createRadialGradient(0,0,0,0,0,r*1.2)
  for(const [t,col] of [[0,'#052d45e0'],[.67,'#074161d9'],[.8,'#0985b6cb'],[.84,'#1ecdf5bc'],[.85,'#16c7ff4a'],[1,'#16c7ff00']])glow.addColorStop(t,col)
  c.fillStyle=glow;c.fillRect(-w/2,-h/2,w,h)
  c.fillStyle='#85f5ff17'
  for(let y=-390;y<=390;y+=8){
   const dx=Math.sqrt(r*r-y*y)
   c.fillRect(-dx,y,dx*2,2)
  }
  c.textAlign='center';c.textBaseline='middle'
  function label(s,u,v,size,color,max){
   c.fillStyle=color;c.font='bold '+size+'px Arial';c.fillText(String(s),u,v,max)
  }
  label('F R A M E   I D',0,-202,36,'#89eaff',510)
  label(id,0,-95,107,'#f4ffff',680)
  c.fillStyle='#63ddff';c.fillRect(-324,-12,648,3)
  for(const [i,[title,n]] of [['WINS',wins],['LOSSES',losses],['STREAK',streak]].entries()){
   const u=(i-1)*208
   label(title,u,57,34,'#9deaff',186)
   label(n,u,147,89,'#ffffff',189)
  }
 },0,true)
}
