// MONO_BUILD=2.1.8
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg => {
    const notify = () => { if (!reg.waiting || document.getElementById('pwaUpdate')) return; const b=document.createElement('button'); b.id='pwaUpdate'; b.textContent='新版已就緒，停止播放後更新'; b.style.cssText='position:fixed;top:env(safe-area-inset-top);right:8px;z-index:8;background:#F7F7F5'; b.onclick=()=>{if(confirm('更新將重新載入頁面，請先儲存剪輯成果。確定更新？')) reg.waiting.postMessage('activate');}; document.body.append(b); };
    let refreshing=false; const controlled=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled&&!refreshing){refreshing=true;location.reload();}});
    notify(); reg.addEventListener('updatefound',()=>{const w=reg.installing; if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)notify();});});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{});});window.addEventListener('online',()=>reg.update().catch(()=>{}));
  }).catch(e=>console.error('離線服務註冊失敗',e));
}


