// node time.js net cpu n cdn : alternates base/fix; startup + time to first chart (immediate / after 8s idle)
const {chromium}=require('playwright'),S=require('../harness/server');const [net,cpu,n,cdn='ok',mode='start',vs='base,fix']=process.argv.slice(2);
const M=a=>{const k=a.length;a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?`${Math.round(a[a.length>>1])} [${Math.round(a[0])}-${Math.round(a.at(-1))}]${a.length<k?` (${k-a.length} never)`:''}`:'NEVER'};
const init=()=>{window.__m={painted:[],long:0};try{new PerformanceObserver(l=>l.getEntries().forEach(e=>__m.long=Math.max(__m.long,e.duration))).observe({type:'longtask',buffered:true})}catch(e){}
const f=()=>{const vis=[...document.querySelectorAll('.page')].find(p=>p.offsetParent!==null);const fcp=performance.getEntriesByName('first-contentful-paint')[0];if(fcp)__m.fcp=fcp.startTime;
if(vis&&!__m.painted.includes(vis.id))__m.painted.push(vis.id);let r=false;try{r=typeof handleLoginSubmit==='function'&&document.readyState!=='loading'}catch(e){}
if(vis&&vis.id==='page-login'&&r&&fcp&&!__m.usable)__m.usable=performance.now();
if(__m.nav&&!__m.chart&&window.Chart&&Chart.getChart('chart-abdominal'))__m.chart=performance.now();requestAnimationFrame(f)};requestAnimationFrame(f)};
(async()=>{const o={},srv={};for(const v of vs.split(','))o[v]=[];for(const v in o)srv[v]=await S.start(__dirname+'/v/'+v,{cdn});
for(let i=0;i<+n;i++)for(const v of i%2?Object.keys(o).reverse():Object.keys(o)){const b=await chromium.launch({args:srv[v].args}),p=await b.newPage();await p.addInitScript(init);await S.throttle(p,{net,cpu:+cpu});
 p.goto(srv[v].url,{waitUntil:'commit'}).catch(()=>{});await p.waitForFunction(()=>window.__m&&__m.usable,null,{timeout:cdn==='hang'?8000:25000,polling:30}).catch(()=>{});
 if(mode!=='start'){if(mode==='idle')await p.waitForTimeout(8000);await p.evaluate(()=>{isLoggedIn=true;__m.nav=performance.now();navigate('rotation')}).catch(()=>{});await p.waitForFunction(()=>__m.chart,null,{timeout:20000,polling:30}).catch(()=>{})}
 o[v].push(await p.evaluate(()=>__m).catch(()=>({painted:[]})));await b.close()}
for(const v in o){const a=o[v];console.log(`${net}/cpu${cpu} cdn=${cdn} ${mode} ${v.padEnd(13)} FCP ${M(a.map(x=>x.fcp))} usable ${M(a.map(x=>x.usable))}`+(mode==='start'?` pages ${[...new Set(a.map(x=>x.painted.join('>')))]}`:` | login->chart ${M(a.map(x=>x.chart?x.chart-x.nav:null))} | open->chart ${M(a.map(x=>x.chart))}`)+` maxLong ${M(a.map(x=>x.long))}`)}
process.exit()})()
