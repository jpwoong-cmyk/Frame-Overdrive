// Hosted builds fetch only the packs the current mode needs. An offline build
// supplies the same compressed bytes through its adjacent script instead.
export async function readPack(path,key=path){
 let bytes
 if(window.FRAME_ASSETS){
  const raw=atob(window.FRAME_ASSETS[key])
  bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
 }else{
  const response=await fetch(new URL(path,document.baseURI))
  if(!response.ok)throw new Error(path+' HTTP '+response.status)
  bytes=new Uint8Array(await response.arrayBuffer())
 }
 // Some hosts apply Content-Encoding and the browser has already inflated it.
 if(bytes[0]!==31||bytes[1]!==139)return bytes.buffer
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
