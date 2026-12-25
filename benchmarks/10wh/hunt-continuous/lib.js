const {chromium}=require('playwright'),S=require('../harness/server'),fs=require('fs'),path=require('path');
const ROOTS={base:'@WORK@/trees/main/prototype',merged:'@WORK@/verify/merged/prototype'};
// tree: base|merged ; edit(html)->html makes a private variant
exports.open=async(tree,{dsf=1,cpu=1,w=1440,h=900,mobile=false,edit,tag='x',feedItems=100}={})=>{
 let root=ROOTS[tree];if(edit){const src=fs.readFileSync(root+'/guideflow-app.html','utf8'),out=edit(src);if(out===src)throw Error('edit no-op '+tag);root=path.join(__dirname,'v-'+tree+'-'+tag);fs.mkdirSync(root,{recursive:true});fs.writeFileSync(root+'/guideflow-app.html',out)}
 const s=await S.start(root,{feedItems,feedDelay:50}),b=await chromium.launch({args:[...s.args,`--force-device-scale-factor=${dsf}`,`--window-size=${w},${h}`]}),x=await b.newContext({viewport:null,hasTouch:mobile}),p=await x.newPage();
 const c=await S.throttle(p,{cpu});const size=(W,H)=>c.send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:0,mobile});
 if(mobile)await size(w,h);
 await p.addInitScript(()=>{window.__ev=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.interactionId||/pointer(over|enter)|mouseover/.test(e.name))__ev.push(e.duration)}).observe({type:'event',durationThreshold:16,buffered:true})});
 await p.goto(s.url);await p.waitForTimeout(600);
 return {b,p,c,s,w,h,size,close:async()=>{await b.close();s.stop()}}};
exports.go=async(o,pg,ms=2200)=>{await o.p.evaluate(g=>{isLoggedIn=g!=='login';navigate(g)},pg);await o.p.waitForTimeout(ms)};
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1]??0;exports.med=med;
exports.act=async(o,fn,n=1,wait=600,keep)=>{
 await o.p.evaluate(()=>{__ev.length=0});
 await o.b.startTracing(o.p,{categories:['cc','benchmark','input','devtools.timeline','disabled-by-default-devtools.timeline','blink','toplevel']});
 await fn();await o.p.waitForTimeout(wait);
 const ev=JSON.parse(await o.b.stopTracing()).traceEvents;if(keep)fs.writeFileSync(keep,JSON.stringify(ev));
 const url=ev.filter(e=>e.name==='thread_name'&&e.args.name==='CrRendererMain').map(e=>e.pid+':'+e.tid);
 const isMain=e=>url.includes(e.pid+':'+e.tid);
 const tk=ev.filter(e=>e.ph==='X'&&/RunTask$/.test(e.name)&&isMain(e)).map(e=>e.dur/1e3);
 const sum=re=>ev.filter(e=>e.ph==='X'&&re.test(e.name)&&isMain(e)).reduce((a,e)=>a+e.dur/1e3,0);
 const ra=ev.filter(e=>e.ph==='X'&&e.name==='RasterTask').map(e=>e.dur/1e3);
 const pr=ev.filter(e=>e.name==='PipelineReporter'&&e.ph==='b').map(e=>(e.args.frame_reporter||e.args.chrome_frame_reporter||{}).state);const pe={};for(const e of ev)if(e.name==='PipelineReporter'&&e.ph==='e')pe[e.pid+(e.id2?JSON.stringify(e.id2):e.id)]=e.ts;const lat=ev.filter(e=>e.name==='PipelineReporter'&&e.ph==='b'&&/PRESENTED/.test((e.args.frame_reporter||{}).state)).map(e=>(pe[e.pid+(e.id2?JSON.stringify(e.id2):e.id)]-e.ts)/1e3).filter(x=>x>=0);
 const inp=await o.p.evaluate(()=>[...__ev]);
 return {max:Math.max(0,...tk),per:tk.reduce((a,b)=>a+b,0)/n,js:sum(/^(FunctionCall|EvaluateScript|FireAnimationFrame|TimerFire)$/)/n,style:sum(/^(UpdateLayoutTree|RecalculateStyles)$/)/n,layout:sum(/^Layout$/)/n,paint:sum(/^(Paint|PrePaint|Layerize|Commit)$/)/n,raster:ra.reduce((a,b)=>a+b,0)/n,rmax:Math.max(0,...ra),flat:Math.max(0,...lat),frames:pr.length,drop:pr.filter(s=>/DROPPED/.test(s)).length,inp:Math.max(0,...inp)}};
