const BUILD='2.1.7', CACHE='mono-pwa-217';
const CORE=['index.html','manifest.webmanifest','pwa.js','icon-baby-192.png','icon-baby-512.png'];
const LAME='https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js';
const scopeURL=path=>new URL(path,self.registration.scope);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try{
    // Fetch a cache-busted release and validate the actual files before making it available.
    for(const path of CORE){
      const key=scopeURL(path),fresh=new URL(key);
      fresh.searchParams.set('mono-build',BUILD);
      const res=await fetch(fresh,{cache:'reload'});
      if(!res.ok)throw Error('Core asset unavailable: '+path);
      if(path==='index.html'&&!(await res.clone().text()).includes('V'+BUILD))throw Error('HTML version mismatch');
      if(path==='pwa.js'&&!(await res.clone().text()).includes('MONO_BUILD='+BUILD))throw Error('PWA version mismatch');
      if(path==='index.html')await cache.put(scopeURL('./'),res.clone());
      await cache.put(key,res);
    }
  }catch(err){await caches.delete(CACHE);throw err;}
})()));
self.addEventListener('message',e=>{if(e.data==='activate')self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  for(const name of await caches.keys()){
    if(!name.startsWith('mono-pwa-')||name===CACHE)continue;
    // Retain the previously downloaded MP3 encoder when available.
    if(!(await cache.match(LAME))){const prior=await caches.open(name),old=await prior.match(LAME);if(old)await cache.put(LAME,old);}
    await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===self.location.origin&&u.href.startsWith(self.registration.scope)){
    e.respondWith((async()=>{const c=await caches.open(CACHE);if(r.mode==='navigate')return (await c.match(scopeURL('index.html')))||fetch(r);return (await c.match(r))||fetch(r);})());
  }else if(u.href===LAME){
    e.respondWith((async()=>{const c=await caches.open(CACHE),hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res.ok||res.type==='opaque')await c.put(r,res.clone());return res;})());
  }
});
