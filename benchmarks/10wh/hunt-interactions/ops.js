// node ops.js <root> <cpu> <reps> <sizes,> [opsRegex] : event-to-next-paint + layout/style/script per op
const {chromium}=require('playwright'),S=require('../harness/server');
const [root,cpu,reps,sizes,re]=[process.argv[2],+process.argv[3],+process.argv[4],process.argv[5].split(',').map(Number),new RegExp(process.argv[6]||'.')];
const seed=n=>{ // clone the app's own row markup up to n rows
 const fill=(sel,mut)=>{const c=document.querySelector(sel),k=[...c.children].filter(x=>x.nodeType===1),f=document.createDocumentFragment();for(let i=k.length;i<n;i++){const r=k[i%k.length].cloneNode(true);mut&&mut(r,i);f.appendChild(r)}c.appendChild(f)};
 fill('#cases-tbody');fill('#list-view',(r,i)=>{r.querySelector('.list-num').textContent=i+1;r.querySelector('.list-name').textContent+=' '+i});
 fill('#grid-view',(r,i)=>{r.querySelector('.guide-title').textContent+=' '+i});if(window.renderCases){caseStore=[...document.querySelectorAll('#cases-tbody tr')];renderCases()}fill('#guidelines-list',(r,i)=>{r.querySelector('.gl-name').textContent+=' '+i});};
const form=`document.getElementById('f-proc').value='Lap Appendectomy';document.getElementById('f-role').value='SJ';document.getElementById('f-cat').value='Appendix';document.getElementById('f-date').value='2026-03-12';`;
const bed=`document.getElementById('f-bp-type').value='Chest Tube';document.getElementById('f-bp-date').value='2026-03-12';`;
const srch=q=>`var s=document.querySelector('.search-input');s.value='${q}';s.dispatchEvent(new Event('input',{bubbles:true}))`;
const go=(p,w=1700)=>[`navigate('${p}')`,w];
// name, setups [[code,wait]], op, settle
const OPS=[
 ['nav caselogs',[go('admin',300)],`navigate('caselogs')`],
 ['nav home',[go('admin',300)],`navigate('home')`],
 ['nav admin',[go('fellowship',300)],`navigate('admin')`],
 ['nav fellowship (from caselogs)',[go('caselogs')],`navigate('fellowship')`],
 ['nav rotation',[go('fellowship',300)],`navigate('rotation')`],
 ['nav heatmap',[go('fellowship',300)],`navigate('heatmap')`],
 ['submitCase',[go('caselogs'),[form,100]],`submitCase()`],
 ['submitCaseWithEpa',[go('caselogs'),[form,100]],`submitCaseWithEpa()`,`closeEpaModal(false)`],
 ['closeEpa(send)',[go('caselogs'),[form+'submitCaseWithEpa()',1300]],`closeEpaModal(true)`],
 ['submitBedside',[go('caselogs'),[bed,100]],`submitBedside()`],
 ['exportCSV',[go('caselogs')],`exportCasesCSV()`],
 ['theme on caselogs',[go('caselogs')],`toggleTheme()`],
 ['theme on home',[go('home')],`toggleTheme()`],
 ['view->grid',[go('home',900)],`document.querySelectorAll('.view-btn').forEach(b=>/grid/.test(b.getAttribute('onclick'))&&b.click())`,`document.querySelectorAll('.view-btn').forEach(b=>/list/.test(b.getAttribute('onclick'))&&b.click())`],
 ['buildACGMEBars',[go('caselogs')],`buildACGMEBars()`],
 ['onbNext',[go('onboarding',300)],`onbNext()`],
 ['adminUpload',[go('admin',400)],`document.getElementById('admin-title').value='X';document.getElementById('admin-specialty').selectedIndex=1;document.getElementById('admin-content').value='c';var _s=window.setTimeout;window.setTimeout=function(f){window.setTimeout=_s;f()};handleGuidelineUpload()`],
].filter(o=>re.test(o[0]));
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
(async()=>{const s=await S.start(require('path').resolve(root),{feedItems:+(process.env.FEED||5),feedDelay:5});const b=await chromium.launch({args:s.args});const out={};
for(const n of sizes){const p=await b.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>console.log('ERR',e.message));const c=await S.throttle(p,{cpu:1});await c.send('Performance.enable');
 await p.goto(s.url,{waitUntil:'load'});await p.waitForTimeout(500);await p.evaluate("isLoggedIn=true;navigate('admin')");await p.evaluate(seed,n);
 for(const [name,setup,op,after] of OPS){const R=[];for(let i=0;i<reps;i++){for(const [code,w] of setup){await p.evaluate(code+';0');await p.waitForTimeout(w)}
  await c.send('Emulation.setCPUThrottlingRate',{rate:cpu});
  const g=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const m0=await g();
  const r=await p.evaluate(code=>new Promise(res=>{const f=new Function(code);setTimeout(()=>{const t=performance.now();f();const js=performance.now()-t;requestAnimationFrame(()=>{const ch=new MessageChannel;ch.port1.onmessage=()=>res([performance.now()-t,js]);ch.port2.postMessage(0)})},30)}),op);
  const m1=await g();await c.send('Emulation.setCPUThrottlingRate',{rate:1});
  R.push([...r,(m1.LayoutDuration-m0.LayoutDuration)*1e3,(m1.RecalcStyleDuration-m0.RecalcStyleDuration)*1e3,m1.LayoutCount-m0.LayoutCount]);if(after)await p.evaluate(after+';0')}
  const col=k=>R.map(x=>x[k]);(out[name]??={})[n]=`${med(col(0)).toFixed(0)} [${Math.min(...col(0)).toFixed(0)}-${Math.max(...col(0)).toFixed(0)}] js${med(col(1)).toFixed(1)} lay${med(col(2)).toFixed(0)} sty${med(col(3)).toFixed(0)} n${med(col(4))}`}
 await p.close()}
for(const k in out)console.log(k.padEnd(32),Object.entries(out[k]).map(([n,v])=>n+': '+v).join(' | '));await b.close();s.stop();process.exit()})()
