const BUILD='2.2.3', CACHE='mono-pwa-223';
const CORE=['index.html','manifest.webmanifest','pwa.js','icon-baby-192.png','icon-baby-512.png','sleep-background.webp','lame.min.js','THIRD-PARTY-NOTICES.txt','LAME-UPSTREAM-LICENSE.txt','LAME-LGPL-3.0.txt','LAME-GPL-3.0.txt'];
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
      if(path==='lame.min.js'&&!(await res.clone().text()).includes('lamejs.Mp3Encoder'))throw Error('MP3 encoder invalid');
      if(path==='index.html')await cache.put(scopeURL('./'),res.clone());
      await cache.put(key,res);
    }
  }catch(err){await caches.delete(CACHE);throw err;}
})()));
self.addEventListener('message',e=>{if(e.data==='activate')self.skipWaiting();else if(e.data?.type==='mono-stream-check'&&e.ports[0])e.ports[0].postMessage({monoStream:1});});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if(!name.startsWith('mono-pwa-')||name===CACHE)continue;
    await caches.delete(name);
  }
  await self.clients.claim();
})()));
// Local media route: imported originals are read from the existing IndexedDB;
// generated/temporary audio is kept in its own cache. No audio is sent to a server.
const STREAM_CACHE='mono-active-audio-v1';
function importedBlob(key){return new Promise((resolve,reject)=>{
  const req=indexedDB.open('mono-project-v120',2);
  req.onupgradeneeded=()=>{req.transaction.abort();};
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result;try{const tx=db.transaction('audioFiles','readonly'),q=tx.objectStore('audioFiles').get(key);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);tx.oncomplete=tx.onabort=()=>db.close();}catch(e){db.close();reject(e);}};
});}
function audioRange(blob,range,head=false){
  const total=blob.size,type=blob.type||'application/octet-stream',base={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'no-store'};
  if(!range)return new Response(head?null:blob,{status:200,headers:{...base,'Content-Length':String(total)}});
  const m=/^bytes=(\d*)-(\d*)$/.exec(range);
  let start,end;
  if(m&&(m[1]||m[2])&&total>0){
    if(!m[1]){const n=Number(m[2]);if(Number.isSafeInteger(n)&&n>0){start=Math.max(0,total-n);end=total-1;}}
    else{start=Number(m[1]);end=m[2]?Math.min(total-1,Number(m[2])):total-1;}
  }
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=total||end<start)return new Response(null,{status:416,headers:{...base,'Content-Range':'bytes */'+total}});
  return new Response(head?null:blob.slice(start,end+1,type),{status:206,headers:{...base,'Content-Range':'bytes '+start+'-'+end+'/'+total,'Content-Length':String(end-start+1)}});
}
async function localAudio(req,kind,key){
  try{
    let blob;
    if(kind==='file')blob=await importedBlob(decodeURIComponent(key));
    else {const c=await caches.open(STREAM_CACHE),hit=await c.match(req.url);if(hit)blob=await hit.blob();}
    if(!(blob instanceof Blob))return new Response('Local audio unavailable',{status:404});
    return audioRange(blob,req.headers.get('Range'),req.method==='HEAD');
  }catch(_){return new Response('Local audio unavailable',{status:404});}
}
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url),root=scopeURL('__mono_media/').href;
  if(u.href.startsWith(root)&&(r.method==='GET'||r.method==='HEAD')){
    const route=u.href.slice(root.length).match(/^(file|temp)\/([^/?#]+)$/);
    e.respondWith(route?localAudio(r,route[1],route[2]):Promise.resolve(new Response('Not found',{status:404})));return;
  }
  if(r.method!=='GET')return;
  if(u.origin===self.location.origin&&u.href.startsWith(self.registration.scope)){
    // Every app asset is installed atomically. Read from the release cache, including query variants.
    const path=u.pathname.slice(scopeURL('./').pathname.length);
    if(r.mode==='navigate'&&(path===''||path==='index.html')){
      e.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(scopeURL('index.html')))||fetch(r);})());return;
    }
    if(CORE.includes(path)){
      e.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(scopeURL(path)))||fetch(r);})());return;
    }
  }
});

