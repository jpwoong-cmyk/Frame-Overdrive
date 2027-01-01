// Keep the release key when crossing documents without carrying over a
// practice, registration or mission request to the next screen.
export function page(path,from=location.href){
 const url=new URL(path,from)
 const build=new URL(from).searchParams.get('build')
 if(build)url.searchParams.set('build',build)
 return url
}
export function returnToHangar(armoury=false){
 if(globalThis.FRAME_ASSETS){location.reload();return}
 location.replace(page(armoury===true?'login.html#armoury':'login.html#hangar').href)
}
