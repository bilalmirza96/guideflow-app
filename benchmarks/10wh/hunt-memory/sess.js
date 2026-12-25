// node sess.js <arm> <checkpoints> <dwell> <feedItems> <cpu>
const {chromium}=require('playwright'),S=require('@WORK@/harness/server');
const [arm='cur',cps='10,50,200',dwell='300',items='700',cpu='1']=process.argv.slice(2);
const seq=['rotation','caselogs','home','rotation','fellowship','caselogs','heatmap','home','admin','caselogs'];
const med=a=>{a=[...a].sort((x,y)=>x-y);return a.length?+a[a.length>>1].toFixed(1):null};
(async()=>{const s=await S.start(__dirname+'/'+arm,{feedItems:+items,feedDelay:50});const b=await chromium.launch({args:s.args}),p=await b.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,110)));
await p.addInitScript(()=>{const st=setTimeout,ct=clearTimeout,si=setInterval,ci=clearInterval,T=new Set(),I=new Set();window.__T=T;window.__I=I;
 window.setTimeout=(f,ms,...a)=>{const id=st((...x)=>{T.delete(id);f(...x)},ms,...a);T.add(id);return id};window.clearTimeout=i=>{T.delete(i);ct(i)};
 window.setInterval=(...a)=>{const i=si(...a);I.add(i);return i};window.clearInterval=i=>{I.delete(i);ci(i)};
 window.__B=0;const c=URL.createObjectURL.bind(URL),r=URL.revokeObjectURL.bind(URL);URL.createObjectURL=x=>{__B++;return c(x)};URL.revokeObjectURL=x=>{__B--;r(x)};
 window.__L=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__L.push(e.duration))).observe({entryTypes:['longtask']});});
const c=await S.throttle(p,{cpu:+cpu});await c.send('HeapProfiler.enable');await c.send('Runtime.enable');
await p.goto(s.url);await p.waitForTimeout(800);await p.evaluate("isLoggedIn=true");
const snap=async n=>{await p.waitForTimeout(3200);for(let i=0;i<3;i++)await c.send('HeapProfiler.collectGarbage');
 const d=await c.send('Memory.getDOMCounters'),h=await c.send('Runtime.getHeapUsage');
 const x=await p.evaluate(()=>({charts:Object.keys(Chart.instances).length,timers:__T.size,intervals:__I.size,blobs:__B,els:document.querySelectorAll('*').length}));
 const pr=await c.send('Runtime.evaluate',{expression:'HTMLElement.prototype'});const q=await c.send('Runtime.queryObjects',{prototypeObjectId:pr.result.objectId});
 const det=await c.send('Runtime.callFunctionOn',{objectId:q.objects.objectId,functionDeclaration:'function(){return this.filter(e=>{try{return e.nodeType===1&&!e.isConnected}catch(_){return false}}).length}',returnByValue:true});await c.send('Runtime.releaseObject',{objectId:q.objects.objectId});
 return {n,heapMB:+(h.usedSize/1048576).toFixed(2),nodes:d.nodes,listeners:d.jsEventListeners,detached:det.result.value,...x,errs:errs.length}};
console.log(arm,'items',items,'cpu',cpu);console.log(JSON.stringify(await snap(0)));
let n=0;const lat={},lt={};
for(const cp of cps.split(',').map(Number)){while(n<cp){const pg=seq[n%seq.length];
 const r=await p.evaluate(([pg,dw])=>new Promise(res=>{__L.length=0;const t=performance.now();navigate(pg);document.body.offsetHeight;const sy=performance.now()-t;requestAnimationFrame(()=>requestAnimationFrame(()=>{const f=performance.now()-t;setTimeout(()=>res([sy,f,__L.reduce((a,b)=>a+b,0)]),dw)}))}),[pg,+dwell]);
 n++;(lat[pg]??=[]).push(r);if(n%20===0){await p.evaluate(()=>toggleTheme())}
 if(n%25===0){await p.evaluate(()=>{document.getElementById('f-proc').value='Lap chole';document.getElementById('f-role').value='SJ';document.getElementById('f-date').value='2026-03-01';submitCase();exportCasesCSV()})}}
 console.log(JSON.stringify(await snap(n)))}
for(const k in lat){const a=lat[k],q=Math.max(1,a.length>>2);const f=x=>[0,1,2].map(i=>med(x.map(r=>r[i]))).join('/');console.log(k.padEnd(11),'n',a.length,'sync/2frame/longtask ms first-quarter',f(a.slice(0,q)),'last-quarter',f(a.slice(-q)))}
const feeds=s.log.filter(l=>/allorigins/.test(l.host)).length;console.log('TOTAL longtask ms',Math.round(Object.values(lat).flat().reduce((a,r)=>a+r[2],0)));console.log('feed fetches',feeds,'errors',errs.length,[...new Set(errs)]);await b.close();s.stop();process.exit()})()
