// cost of rotation->caselogs: single-file navigate() vs a real document navigation to the split page, warm cache.
const H='@WORK@/harness/',{chromium}=require('playwright'),S=require(H+'server');
const med=a=>{a.sort((x,y)=>x-y);return Math.round(a[a.length>>1])+' ['+Math.round(a[0])+'-'+Math.round(a[a.length-1])+']'};
(async()=>{const root=process.argv[2];for(const [net,cpu] of [['fast',1],['4g',4]]){const s=await S.start(root,{feedItems:50}),b=await chromium.launch({args:s.args}),A=[],B=[],D=[];
 const p=await b.newPage({viewport:{width:1280,height:800}});await S.throttle(p,{net,cpu});
 await p.goto(s.url,{waitUntil:'load'});
 for(let i=0;i<5;i++){await p.evaluate(()=>{isLoggedIn=true;navigate('rotation')});await p.waitForTimeout(800);
  A.push(await p.evaluate(async()=>{const t=performance.now();navigate('caselogs');await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));return performance.now()-t}))}
 for(let i=0;i<5;i++){const q=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();await S.throttle(q,{net,cpu});await q.goto(s.url+'pages/rotation.html',{waitUntil:'load'}); // libs now cached
  await q.goto(s.url+'pages/caselogs.html',{waitUntil:'load'});await q.waitForTimeout(300);
  const r=await q.evaluate(()=>[(performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime,performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd]);B.push(r[0]);D.push(r[1]);await q.context().close()}
 console.log(net,'cpu'+cpu,'single-file navigate() ms',med(A),'| split page document nav FCP',med(B),'DCL',med(D));await b.close();s.stop()}process.exit()})()
