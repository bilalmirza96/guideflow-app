// node act.js dsf cpu variants : load raster, theme toggle, page switch, scroll
const L=require('./lib');const [,,dsf,cpu,vs,n='5',what='load,theme,nav,scroll']=process.argv;(async()=>{
const RN=e=>/RasterTask|RasterBufferProvider::PlaybackToMemory|ImageDecodeTask/.test(e.name);
for(const v of vs.split(',')){const R={};const add=(k,x)=>(R[k]=R[k]||[]).push(x);
 const o=await L.open(v,{dsf:+dsf,cpu:+cpu});
 // act = run fn, wait 1500ms; collect cpu, longest main task, raster, draw frames
 const act=async(k,fn)=>{const m0=await o.c.send('Performance.getMetrics');const a=L.cpu();const ev=await L.trace(o.b,o.p,async()=>{await fn();await o.p.waitForTimeout(1500)});const d=L.diff(a,L.cpu(),1);const m1=await o.c.send('Performance.getMetrics');const g=(m,n)=>m.metrics.find(x=>x.name===n).value;
  const main=ev.filter(e=>e.name==='thread_name'&&e.args.name==='CrRendererMain').map(e=>e.pid+':'+e.tid);const tk=ev.filter(e=>e.ph==='X'&&/RunTask$/.test(e.name)&&main.includes(e.pid+':'+e.tid)).map(e=>e.dur/1e3);
  const ra=ev.filter(e=>e.ph==='X'&&e.name==='RasterTask').map(e=>e.dur/1e3);const dr=ev.filter(e=>e.ph==='X'&&e.name==='Display::DrawAndSwap').sort((x,y)=>x.ts-y.ts);const gaps=dr.slice(1).map((e,i)=>(e.ts-dr[i].ts)/1e3).filter(x=>x<700);
  add(k+' cpu',d.total);add(k+' longTask',Math.max(0,...tk));add(k+' script',1e3*(g(m1,'ScriptDuration')-g(m0,'ScriptDuration')));add(k+' style',1e3*(g(m1,'RecalcStyleDuration')-g(m0,'RecalcStyleDuration')));add(k+' layout',1e3*(g(m1,'LayoutDuration')-g(m0,'LayoutDuration')));add(k+' raster',ra.reduce((x,y)=>x+y,0));add(k+' rasterTasks',ra.length);add(k+' frames',dr.length);add(k+' drawMs',L.med(dr.map(e=>e.dur/1e3))||0);add(k+' maxGap',Math.max(0,...gaps))};
 await L.go(o.p,'caselogs',3000);
 for(let i=0;i<+n;i++){
  if(what.includes('theme'))await act('theme',()=>o.p.evaluate(()=>toggleTheme()));
  if(what.includes('nav')){await L.go(o.p,'heatmap',300);await act('nav:caselogs',()=>o.p.evaluate(()=>navigate('caselogs')));}
  if(what.includes('scroll')){await act('scroll',()=>o.c.send('Input.synthesizeScrollGesture',{x:800,y:500,yDistance:-1500,speed:1500}));await o.p.evaluate(()=>scrollTo(0,0))}}
 console.log(`== ${v} dsf${dsf} cpu${cpu}`);const ks=[...new Set(Object.keys(R).map(k=>k.split(' ')[0]))];for(const k of ks)console.log(k+': '+Object.keys(R).filter(x=>x.startsWith(k+' ')).map(x=>`${x.split(' ')[1]} ${L.med(R[x]).toFixed(1)}[${Math.min(...R[x]).toFixed(0)}-${Math.max(...R[x]).toFixed(0)}]`).join('  '));
 await o.close()}process.exit()})()
