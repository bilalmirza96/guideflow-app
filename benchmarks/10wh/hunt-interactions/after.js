// node after.js <root> <cpu> <reps> <sizes> : what happens in 1.6s AFTER navigate/submit: worst frame gap, long-task total, layout ms
const {chromium}=require('playwright'),S=require('../harness/server'),fs=require('fs');
const src=fs.readFileSync(__dirname+'/ops.js','utf8');const seed=eval('('+src.slice(src.indexOf('const seed=')+11,src.indexOf('};',src.indexOf("'#guidelines-list'"))+1)+')');
const [root,cpu,reps,sizes]=[process.argv[2],+process.argv[3],+process.argv[4],process.argv[5].split(',').map(Number)];const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
const form=`document.getElementById('f-proc').value='Lap Appendectomy';document.getElementById('f-role').value='SJ';document.getElementById('f-cat').value='Appendix';document.getElementById('f-date').value='2026-03-12';`;
(async()=>{const s=await S.start(require('path').resolve(root),{feedItems:+(process.env.FEED||5),feedDelay:5});const b=await chromium.launch({args:s.args});
for(const n of sizes){const p=await b.newPage({viewport:{width:1280,height:800}});const c=await S.throttle(p,{cpu:1});await c.send('Performance.enable');await p.goto(s.url,{waitUntil:'load'});await p.waitForTimeout(500);await p.evaluate("isLoggedIn=true;navigate('admin')");await p.evaluate(seed,n);
 for(const [name,pre,op] of [['nav caselogs',"navigate('admin')","navigate('caselogs')"],['nav home',"navigate('admin')","navigate('home')"],['submitCase',"navigate('caselogs')",form+'submitCase()']]){const R=[];
 for(let i=0;i<reps;i++){await p.evaluate(pre+';0');await p.waitForTimeout(1800);await c.send('Emulation.setCPUThrottlingRate',{rate:cpu});const g=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));const m0=await g();
 const r=await p.evaluate(op=>new Promise(res=>{let lt=0;const o=new PerformanceObserver(l=>l.getEntries().forEach(e=>lt+=e.duration));o.observe({entryTypes:['longtask']});const t0=performance.now();let last=t0,worst=0,k=0;new Function(op)();const f=()=>{const t=performance.now();k++;worst=Math.max(worst,t-last);last=t;if(t-t0<1600)requestAnimationFrame(f);else{setTimeout(()=>{o.disconnect();res([worst,lt,k])},50)}};requestAnimationFrame(f)}),op);
 const m1=await g();await c.send('Emulation.setCPUThrottlingRate',{rate:1});R.push([...r,(m1.LayoutDuration-m0.LayoutDuration)*1e3,(m1.TaskDuration-m0.TaskDuration)*1e3])}
 const q=k=>med(R.map(x=>x[k])).toFixed(0);console.log(root,'n='+n,name.padEnd(14),`worstframe ${q(0)}ms longtasks ${q(1)}ms frames ${q(2)} layout ${q(3)}ms busy ${q(4)}ms`)}
 await p.close()}await b.close();s.stop();process.exit()})()
