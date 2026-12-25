// usage: node next.js <port> <mode load|act> ; serves nothing itself: needs `next start -H 127.0.0.1 -p port`
const H='@WORK@/harness/',{chromium}=require('playwright'),S=require(H+'server');
const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?Math.round(a[a.length>>1])+' ['+Math.round(a[0])+'-'+Math.round(a[a.length-1])+']':'n/a'};
const [,,port,mode]=process.argv,U='http://127.0.0.1:'+port;
const init=()=>{window.__lt=0;new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt+=e.duration)).observe({type:'longtask',buffered:true})};
(async()=>{
if(mode==='load')for(const [net,cpu] of [['fast',1],['4g',4]])for(const r of ['rotation','case-logs','fellowship','heatmap','admin','login']){
 const F=[],T=[],J=[],R=[],O=[];
 for(let i=0;i<5;i++){const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:800}});await p.addInitScript(init);
  let js=0,n=0;p.on('response',async x=>{n++;const l=+(x.headers()['content-length']||0);try{const s=await x.request().sizes();if(/\.js/.test(x.url()))js+=s.responseBodySize}catch(e){}});
  await S.throttle(p,{net,cpu});await p.goto(U+'/'+r,{waitUntil:'load'});
  O.push(await p.evaluate(()=>performance.getEntriesByType('navigation')[0].loadEventEnd));
  await p.waitForTimeout(net==='fast'?500:1500);F.push(await p.evaluate(()=>(performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime));
  T.push(await p.evaluate(()=>window.__lt));J.push(js/1024);R.push(n);await b.close()}
 console.log(net,'cpu'+cpu,r,'FCP',med(F),'load',med(O),'longtask',med(T),'JS KB(gz, incl. prefetch)',med(J),'reqs',med(R))}
if(mode==='act'){const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:800}});await p.addInitScript(init);const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,120)));p.on('console',m=>m.type()==='error'&&errs.push('C:'+m.text().slice(0,140)));
 const c=await S.throttle(p,{cpu:4});await c.send('Performance.enable');
 await p.goto(U+'/rotation',{waitUntil:'load'});await p.waitForTimeout(1000);
 const links=await p.$$eval('a[href^="/"]',a=>[...new Set(a.map(x=>x.getAttribute('href')))]);console.log('links',links.join(' '));
 for(const [h,t] of [['/case-logs','Case Log'],['/heatmap',null],['/admin',null],['/rotation',null]]){const L=[];
  for(let i=0;i<5;i++){L.push(await p.evaluate(async h=>{const a=document.querySelector(`a[href="${h}"]`);if(!a)return null;const t=performance.now();a.click();while(location.pathname!==h)await new Promise(r=>requestAnimationFrame(r));await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));return performance.now()-t},h));
   await p.evaluate(async()=>{const a=document.querySelector('a[href="/fellowship"]');if(a){a.click();while(location.pathname!=='/fellowship')await new Promise(r=>requestAnimationFrame(r))}});await p.waitForTimeout(150)}
  console.log('client nav cpu4 ->',h,'ms',med(L))}
 const idle=async n=>{const m=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));for(const r of ['/rotation','/case-logs','/heatmap']){await p.goto(U+r,{waitUntil:'load'});await p.waitForTimeout(1000);const a=await m();await p.waitForTimeout(5000);const z=await m();console.log('idle 5s',r,'task ms',Math.round((z.TaskDuration-a.TaskDuration)*1000),'layouts',z.LayoutCount-a.LayoutCount,'styles',z.RecalcStyleCount-a.RecalcStyleCount)}};await idle();
 await p.goto(U+'/admin',{waitUntil:'load'});const inp=p.locator('input[type=email]').first();await inp.click();const K=[];for(const ch of 'abcdefghij'){K.push(await p.evaluate(async ch=>{const e=document.querySelector('input[type=email]'),t=performance.now();Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,e.value+ch);e.dispatchEvent(new Event('input',{bubbles:true}));const d=performance.now()-t;await new Promise(r=>requestAnimationFrame(r));return d*10},ch))}console.log('keystroke re-render admin invite cpu4 (x0.1ms)',med(K));
 await p.goto(U+'/case-logs',{waitUntil:'load'});await p.waitForTimeout(2500);console.log('case-logs charts',await p.$$eval('canvas',c=>c.length));await p.screenshot({path:__dirname+'/../next-caselogs.png'});
 console.log('errs',JSON.stringify([...new Set(errs)]));await b.close()}
process.exit()})()
