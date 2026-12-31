import * as T from 'three'
// Fixed sun. Store the highest world-space point along each ray, projected
// onto y=0. Only static structures go in this cache. Units keep their moving
// joint shadows and vegetation uses the cheaper terrain mask.
export function siteShadows(lib,items){
 const size=1536,span=144,scale=size/span
 const pixels=new Uint8Array(size*size*2)
 const depth=new T.DataTexture(pixels,size,size,T.RGFormat)
 depth.generateMipmaps=false;depth.minFilter=depth.magFilter=T.NearestFilter
 const center=new T.Vector2(1e5,1e5)
 let detail=-1
 const transformed=new Map()
 function geometry(b){
  if(transformed.has(b))return transformed.get(b)
  const g=lib[b.name],p=g.attributes.position,ids=g.index.array
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  const v=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const h=b.y+p.getY(i)
   v[i*3]=(b.x+p.getX(i)*c+p.getZ(i)*s+h*.805)*scale
   v[i*3+1]=(b.z+p.getZ(i)*c-p.getX(i)*s+h*.46)*scale
   v[i*3+2]=(h+6)*1024
  }
  const item={v,ids}
  transformed.set(b,item)
  return item
 }
 function project({v,ids},left,top){
  for(let k=0;k<ids.length;k+=3){
   const a=ids[k]*3,b=ids[k+1]*3,c=ids[k+2]*3
   const x=v[a]-left,y=v[a+1]-top,z=v[a+2]
   const bx=v[b]-left,by=v[b+1]-top,cx=v[c]-left,cy=v[c+1]-top
   const x0=Math.max(0,Math.ceil(Math.min(x,bx,cx))),x1=Math.min(size-1,Math.floor(Math.max(x,bx,cx)))
   const y0=Math.max(0,Math.ceil(Math.min(y,by,cy))),y1=Math.min(size-1,Math.floor(Math.max(y,by,cy)))
   if(x0>x1||y0>y1)continue
   const u=bx-x,t=by-y,w=cx-x,r=cy-y,det=u*r-w*t
   if(Math.abs(det)<.0001)continue
   const db=v[b+2]-z,dc=v[c+2]-z
   for(let j=y0;j<=y1;j++){
    let f=((x0-x)*r-(j-y)*w)/det,g=((j-y)*u-(x0-x)*t)/det
    for(let i=x0;i<=x1;i++,f+=r/det,g-=t/det){
     if(f<-.00001||g<-.00001||f+g>1.00001)continue
     const q=(i+j*size)*2,h=Math.min(65535,z+db*f+dc*g)
     if(h>(pixels[q]<<8)+pixels[q+1]){pixels[q]=h>>8;pixels[q+1]=h&255}
    }
   }
  }
 }
 function update(pos,mesh){
  if(detail===mesh&&Math.max(Math.abs(pos.x-center.x),Math.abs(pos.z-center.y))<19)return
  detail=mesh
  center.set(Math.round(pos.x/3)*3,Math.round(pos.z/3)*3)
  pixels.fill(0)
  const left=center.x*scale-size/2+.5,top=center.y*scale-size/2+.5
  for(const b of items){
   if((!mesh&&b.name.endsWith('Kit'))||Math.abs(b.x-center.x)>107||Math.abs(b.z-center.y)>104)continue
   project(geometry(b),left,top)
  }
  depth.needsUpdate=true
 }
 return {update,depth,center}
}
