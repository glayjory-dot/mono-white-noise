// MONO_BUILD=2.2.3
(() => {
  const status=document.getElementById('offlineStatus');
  const check=document.getElementById('checkUpdate');
  const CORE=['index.html','manifest.webmanifest','pwa.js','icon-baby-192.png','icon-baby-512.png','sleep-background.webp','lame.min.js','THIRD-PARTY-NOTICES.txt','LAME-UPSTREAM-LICENSE.txt','LAME-LGPL-3.0.txt','LAME-GPL-3.0.txt'];
  const report=async()=>{
    try{
      if(!navigator.serviceWorker.controller||!(await caches.has('mono-pwa-223'))){status.textContent='離線套件尚未完成，首次安裝請保持連線';return;}
      const cache=await caches.open('mono-pwa-223');
      const hits=await Promise.all(CORE.map(path=>cache.match(new URL(path,document.baseURI))));
      status.textContent=hits.every(Boolean)?'離線套件完整（含 MP3 編碼器）':'離線套件缺少檔案，請連線更新';
    }catch(_){status.textContent='無法確認離線套件';}
  };
  if(!('serviceWorker' in navigator)||!window.isSecureContext){status.textContent='此環境不支援離線安裝';check.disabled=true;return;}
  const start=async()=>{
    // An existing registration works from local storage without re-registering every launch.
    const reg=await navigator.serviceWorker.getRegistration('./')||await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
    const notify=()=>{if(!reg.waiting||document.getElementById('pwaUpdate'))return;const b=document.createElement('button');b.id='pwaUpdate';b.textContent='新版已就緒，停止播放後更新';b.style.cssText='position:fixed;top:env(safe-area-inset-top);right:8px;z-index:8;background:#F7F7F5';b.onclick=()=>{if(confirm('更新將重新載入頁面，請先儲存剪輯成果。確定更新？'))reg.waiting.postMessage('activate');};document.body.append(b);};
    let refreshing=false;const controlled=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled&&!refreshing){refreshing=true;location.reload();}else report();});
    const observe=()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'){if(navigator.serviceWorker.controller)notify();report();}});};
    notify();observe();reg.addEventListener('updatefound',observe);
    report();
    // Only check on launch (if online) or on explicit request; never poll while playing.
    if(navigator.onLine&&reg.active)reg.update().catch(()=>{});
    check.addEventListener('click',async()=>{
      if(!navigator.onLine){status.textContent='目前離線，可繼續使用已安裝功能';return;}
      check.disabled=true;status.textContent='正在檢查更新';
      try{await reg.update();notify();await report();}catch(_){status.textContent='無法檢查更新；已安裝功能不受影響';}finally{check.disabled=false;}
    });
  };
  start().catch(()=>{status.textContent='首次安裝或離線服務尚未備妥';});
})();
