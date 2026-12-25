const L=require('./lib');const [,,vs,net,cpu,items,cache,runs='3',dwell='1500']=process.argv;
(async()=>{for(const v of vs.split(',')){const s=await L.start({items:+items,cache:cache==='1h'?'public, max-age=3600':null,html:L.V[v]});const F=[],B=[],T=[],M=[],N=[],O=[];
for(let r=0;r<+runs;r++){s.st.hits.length=0;s.st.bytes=0;const{b,p}=await L.launch(s,{net,cpu:+cpu});let fin=0;p.on('requestfinished',q=>{if(q.url().includes('127.0.0.6'))fin++});
 await p.addInitScript(()=>{window.__c=0;window.__live=0;window.__maxLive=0;const f=window.fetch;window.fetch=async function(...a){__c++;__live++;__maxLive=Math.max(__maxLive,__live);try{return await f.apply(this,a)}finally{__live--}}});
 await p.goto(s.url,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForTimeout(800);
 await p.fill('#login-email','a@arizona.edu');await p.click('#login-submit-btn');await p.waitForSelector('#confirm-view.active');await p.dblclick('#confirm-view');
 await p.evaluate(()=>{onbNext();onbNext();document.getElementById('onb-service').value='Hepatobiliary';onbNext();onbNext()});await p.evaluate(()=>completeOnboarding());await p.waitForTimeout(+dwell);
 for(const g of ['home','caselogs','rotation','heatmap','home','fellowship','rotation','caselogs','home','admin']){await p.evaluate(x=>navigate(x),g);await p.waitForTimeout(+dwell)}
 {const n=await p.evaluate(()=>__c);while(fin<n)await p.waitForTimeout(100)}await p.waitForTimeout(1500);
 const o=await p.evaluate(()=>({c:__c,ml:__maxLive,lt:__lt,ok:document.getElementById('btk-status').textContent}));
 N.push(o.c);O.push(o.ml);F.push(s.st.hits.length);B.push(s.st.bytes/1024);T.push(o.lt.reduce((a,x)=>a+Math.max(0,x[1]-50),0));M.push(Math.max(0,...o.lt.map(x=>x[1])));if(r==0)console.log('   status:',o.ok,p.errs.slice(0,2));await b.close()}
 console.log(v,net,'cpu'+cpu,items+'it','cache:'+cache,'| fetch() calls',L.fmt(N),'maxOverlap',L.fmt(O),'server hits',L.fmt(F),'wireKB',L.fmt(B),'raw/gz KB',s.st.raw>>10,s.st.gz>>10,'| TBT ms',L.fmt(T),'max task',L.fmt(M));s.stop()}process.exit()})()
