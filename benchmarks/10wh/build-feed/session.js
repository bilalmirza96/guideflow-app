// one pair base/fix; args net cpu items dwell order ; prints JSON lines
const {start,login,L}=require('./m');const [,,net,cpu,items,dwell,order]=process.argv;
(async()=>{for(const v of order==='1'?['fix','base']:['base','fix']){const s=await start(v,{items:+items});const{b,p}=await L.launch(s,{net,cpu:+cpu});let fin=0;p.on('requestfinished',q=>{if(q.url().includes('127.0.0.6'))fin++});p.on('requestfailed',q=>{if(q.url().includes('127.0.0.6'))fin++});
 await p.goto(s.url,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForTimeout(800);await login(p);await p.waitForTimeout(+dwell);
 for(const g of ['home','caselogs','rotation','heatmap','home','fellowship','rotation','caselogs','home','admin']){await p.evaluate(x=>navigate(x),g);await p.waitForTimeout(+dwell)}
 while(fin<s.st.hits.length)await p.waitForTimeout(100);await p.waitForTimeout(1500);
 const o=await p.evaluate(()=>({lt:__lt,ok:document.getElementById('btk-status').textContent}));
 console.log(JSON.stringify({v,net,cpu,items:+items,hits:s.st.hits.length,kb:Math.round(s.st.bytes/1024),gz:s.st.gz>>10,tbt:Math.round(o.lt.reduce((a,x)=>a+Math.max(0,x[1]-50),0)),max:Math.round(Math.max(0,...o.lt.map(x=>x[1]))),ok:o.ok,errs:p.errs.length}));await b.close();s.stop()}process.exit()})()
