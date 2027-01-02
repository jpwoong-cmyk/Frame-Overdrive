// Keep the release key when crossing documents without carrying over a
// practice, registration or mission request to the next screen.
export function releaseKey(from=location.href){
 // Direct and bookmarked pages may carry no key or a previous release's key.
 return globalThis.document?.querySelector?.('meta[name="frame-build"]')?.content || new URL(from).searchParams.get('build')
}
export function page(path,from=location.href){
 const url=new URL(path,from)
 const build=releaseKey(from)
 if(build)url.searchParams.set('build',build)
 return url
}
export function returnToHangar(armoury=false){
 if(globalThis.FRAME_PLAYTEST)return globalThis.FRAME_PLAYTEST(armoury===true?"armoury":"hangar")
 if(globalThis.FRAME_ASSETS){location.reload();return}
 location.replace(page(armoury===true?'login.html#armoury':'login.html#hangar').href)
}
