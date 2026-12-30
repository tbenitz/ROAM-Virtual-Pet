// The scoped cache contains only the public game assets. All world data stays separate.
const prefix='roam-'+self.registration.scope+'-', cacheName=prefix+'71ad128a3ed6d5'
const files=["index.html","style.css","app.js","icon.svg","icon-192.png","icon-512.png","manifest.webmanifest","fonts/nunito.woff2","fonts/fredoka.woff2"]
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,base=self.registration.scope
 if(req.method!=='GET'||!req.url.startsWith(base))return
 const path=req.url.slice(base.length).split('?')[0]||'index.html'
 if(files.includes(path))event.respondWith(caches.open(cacheName).then(async c=>(await c.match(path))||fetch(req)))
})
