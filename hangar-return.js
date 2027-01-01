// Rescue users with an older workshop document still cached.
if(document.getElementById('launchField')){
 const url=new URL(location.href)
 url.pathname=url.pathname.replace(/[^/]*$/, 'workshop.html')
 url.searchParams.set('migrate','armoury')
 location.replace(url.href)
}
