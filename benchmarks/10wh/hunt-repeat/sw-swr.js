// A: cache-first shell, refreshed in the background (user is one visit behind after a publish)
const CACHE='guideflow-shell-v1',SHELL=new URL('./',self.location).href;
const good=async r=>r.ok&&!r.redirected&&r.type==='basic'&&(await r.clone().text()).includes('id="page-login"');
const refresh=async()=>{const r=await fetch(SHELL,{cache:'no-cache'});if(await good(r))await(await caches.open(CACHE)).put(SHELL,r)};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(refresh())});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('guideflow-')&&n!==CACHE).map(n=>caches.delete(n))))));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.mode!=='navigate'||(u.origin+u.pathname!==SHELL&&u.origin+u.pathname!==SHELL+'index.html'))return;
 const fresh=refresh().catch(()=>{});e.waitUntil(fresh);
 e.respondWith(caches.open(CACHE).then(c=>c.match(SHELL)).then(r=>r||fetch(e.request)))});
