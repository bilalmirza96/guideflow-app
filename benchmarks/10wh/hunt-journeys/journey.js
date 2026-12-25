// node journey.js <root> <cpu> <net> : real typed/clicked journey; main-thread cost (trace) + elapsed per step
const {chromium}=require('playwright'),S=require('../harness/server'),fs=require('fs');
const root=require('path').resolve(process.argv[2]),cpu=+process.argv[3],net=process.argv[4]||'fast';
(async()=>{const s=await S.start(root,{feedItems:700});const b=await chromium.launch({args:s.args});const p=await b.newPage({viewport:{width:1280,height:800},acceptDownloads:true});p.on('pageerror',e=>console.log('ERR',e.message));
const c=await S.throttle(p,{cpu,net});await c.send('Performance.enable');const ev=[];c.on('Tracing.dataCollected',e=>ev.push(...e.value));
await c.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,disabled-by-default-devtools.timeline'});
const g=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
const out=[];const step=async(n,f,done,settle=1500)=>{await p.evaluate(n=>performance.mark('S:'+n),n).catch(()=>{});const m0=await g(),t=Date.now();await f();if(done)await done();const el=Date.now()-t;await p.waitForTimeout(settle);const m=await g();const D=k=>Math.round((m[k]-(m[k]<m0[k]?0:m0[k]))*1e3);out.push({n,el,task:D('TaskDuration'),script:D('ScriptDuration'),layout:D('LayoutDuration'),style:D('RecalcStyleDuration')})};
const vis=x=>()=>p.waitForSelector(x,{state:'visible',timeout:30000});const ck=x=>()=>p.locator(x).click();
await step('load',()=>p.goto(s.url,{waitUntil:'commit'}),vis('#login-email'),net==='fast'?2500:9000);
await step('type email',()=>p.locator('#login-email').pressSequentially('dr.jones@arizona.edu'),null,300);
await step('login submit',ck('#login-submit-btn'),vis('#confirm-view.active'),700);
await step('verify link',()=>p.locator('#confirm-view').dblclick({position:{x:5,y:5}}),vis('#onb-step-1'),700);
await p.fill('#onb-name','Jane Jones');for(let i=1;i<5;i++)await step('onb '+i,ck(`#onb-step-${i} .onb-continue`),vis(`#onb-step-${i+1}`),600);
await step('finish onb -> rotation',ck('#onb-step-5 .onb-continue'),vis('#page-rotation.active'),2000);
await step('-> case log',async()=>{await p.hover('#nav-analytics');await p.locator('#dd-caselogs').click()},vis('#page-caselogs.active'),2000);
await step('fill case',async()=>{await p.locator('#f-proc').pressSequentially('Lap Appendectomy');await p.selectOption('#f-role','SJ');await p.selectOption('#f-cat',{index:2});await p.fill('#f-date','2026-03-12')},null,300);
await step('submit case',ck('[onclick="submitCaseWithEpa()"]'),vis('#epa-modal'),1500);
await step('send EPA',ck('[onclick="closeEpaModal(true)"]'),null,1000);
let dl;p.on('download',d=>dl=d.suggestedFilename());
await step('export CSV',async()=>{const w=p.waitForEvent('download',{timeout:20000}).catch(()=>null);await p.locator('[onclick="exportCasesCSV()"]').click();await w},null,1000);
await step('-> guidelines',ck('#nav-guidelines'),vis('#page-home.active'),1500);
const done=new Promise(r=>c.once('Tracing.tracingComplete',r));await c.send('Tracing.end');await done;
console.log(`cpu${cpu} ${net} download=${dl} badge=${await p.evaluate(()=>document.querySelectorAll('.case-epa-badge').length)}`);console.table(out);
// biggest top-level tasks with step + dominant children
const mt=ev.filter(e=>e.name==='UpdateLayoutTree'||e.name==='FunctionCall'||e.name==='ParseHTML'||e.name==='EvaluateScript');const tid=(()=>{const k={};mt.forEach(e=>k[e.pid+':'+e.tid]=(k[e.pid+':'+e.tid]||0)+1);return Object.entries(k).sort((a,b)=>b[1]-a[1])[0][0]})();
const E=ev.filter(e=>e.pid+':'+e.tid===tid),marks=E.filter(e=>/^S:/.test(e.name)).sort((a,b)=>a.ts-b.ts);const X=E.filter(e=>e.ph==='X'&&e.dur>0);
const tasks=X.filter(e=>/RunTask/.test(e.name)).sort((a,b)=>b.dur-a.dur).slice(0,10);const at=t=>{let r='load';for(const m of marks)if(m.ts<=t)r=m.name.slice(2);return r};
for(const t of tasks){const k=X.filter(e=>e!==t&&e.ts>=t.ts&&e.ts+e.dur<=t.ts+t.dur&&!/RunTask|RunMicrotasks/.test(e.name)).sort((a,b)=>b.dur-a.dur).slice(0,3).map(e=>`${e.name}${e.args?.data?.functionName?'('+e.args.data.functionName+')':''} ${(e.dur/1e3).toFixed(0)}`);console.log((t.dur/1e3).toFixed(0).padStart(5)+'ms',at(t.ts).padEnd(24),k.join(' > '))}
await b.close();s.stop();process.exit()})()
