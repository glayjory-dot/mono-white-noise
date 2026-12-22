const CACHE='mono-pwa-216'; const CORE=['./','./index.html','./manifest.webmanifest','./pwa.js','./icon-baby-192.png','./icon-baby-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE))));
self.addEventListener('message',e=>{if(e.data==='activate')self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('mono-pwa-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin===self.location.origin){e.respondWith((async()=>{const c=await caches.open(CACHE);if(r.mode==='navigate')return (await c.match('./index.html'))||fetch(r);return (await c.match(r))||fetch(r);})());}else if(u.href==='https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js'){e.respondWith((async()=>{const c=await caches.open(CACHE);const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res.ok||res.type==='opaque')await c.put(r,res.clone());return res;})());}});

