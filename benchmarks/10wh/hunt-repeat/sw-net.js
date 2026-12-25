// B: network-first; the saved copy is used only if the network fails or sends no headers within WAIT ms
const CACHE='guideflow-shell-v1',SHELL=new URL('./',self.location).href,WAIT=3000;
const save=async r=>{if(r.ok&&!r.redirected&&r.type==='basic'&&(await r.clone().text()).includes('id="page-login"'))await(await caches.open(CACHE)).put(SHELL,r)};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(fetch(SHELL).then(save))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('guideflow-')&&n!==CACHE).map(n=>caches.delete(n))))));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.mode!=='navigate'||(u.origin+u.pathname!==SHELL&&u.origin+u.pathname!==SHELL+'index.html'))return;
 const net=fetch(e.request);e.waitUntil(net.then(r=>save(r.clone())).catch(()=>{}));
 const saved=()=>caches.open(CACHE).then(c=>c.match(SHELL));
 e.respondWith(Promise.race([net,new Promise(r=>setTimeout(r,WAIT))]).catch(()=>{}).then(async r=>r||await saved()||net))});
