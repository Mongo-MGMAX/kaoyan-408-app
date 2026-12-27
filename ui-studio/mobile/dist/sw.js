const version='59084e545949', prefix='study408-pocket-', cacheName=prefix+version
const files=['./','./index.html','./app.css?v='+version,'./app.js?v='+version,'./bank.json?v='+version,'./manifest.webmanifest','./touch.png','./icon-192.png','./icon-512.png']
const absolute=file=>new URL(file,self.registration.scope).href
const allowed=new Set(files.map(absolute))
// Only the app's own assets. Do not store redirects, sign-in pages or user files.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await Promise.all(files.map(async file=>{
   const url=absolute(file),r=await fetch(url,{cache:'reload',credentials:'same-origin'})
   const ct=r.headers.get('Content-Type')||''
   if(!r.ok||r.redirected||r.url!==url)throw Error('Missing app asset')
   if(file==='./'||file==='./index.html'){
     if(!(await r.clone().text()).includes('data-build="'+version+'"'))throw Error('Unexpected document')
   } else if(ct.includes('text/html'))throw Error('Unauthorized')
   if(file.startsWith('./bank.json')&&!(await r.clone().json()).data?.length)throw Error('Invalid bank')
   await cache.put(url,r)
 }))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!allowed.has(req.url))return
 event.respondWith(caches.open(cacheName).then(async c=>(await c.match(req))||fetch(req)))
})
self.addEventListener('message',event=>{ if(event.data==='build')event.ports[0]?.postMessage(version) })
