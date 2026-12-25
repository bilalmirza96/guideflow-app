// time from navigate('home') to episodes painted, and to the final ranking. args net cpu items mode(cold|login|idle) order cap
const {start,login,L}=require('./m');const [,,net,cpu,items,mode,order,cap='6000']=process.argv;
(async()=>{for(const v of order==='1'?['fix','base']:['base','fix']){const s=await start(v,{items:+items});const{b,p}=await L.launch(s,{net,cpu:+cpu});
 await p.goto(s.url,{waitUntil:'domcontentloaded',timeout:90000});
 if(mode!=='cold')await login(p);if(mode==='idle')await p.waitForTimeout(8000);
 const r=await p.evaluate(cap=>new Promise(res=>{isLoggedIn=true;const seen=[];let last='';const t0=performance.now();navigate('home');const sync=performance.now()-t0;
  const f=()=>{const e=[...document.querySelectorAll('#podcast-feed-content .podcast-ep-title')].map(x=>x.textContent).join('|'),t=Math.round(performance.now()-t0);if(e&&e!==last){last=e;seen.push([t,e.startsWith('Lap Chole')?'FALLBACK':e.slice(0,8)])}if(t>cap)res({sync:Math.round(sync),seen});else requestAnimationFrame(f)};requestAnimationFrame(f)}),+cap);
 console.log(JSON.stringify({v,net,cpu,items:+items,mode,any:r.seen[0]?.[0]??null,final:r.seen.at(-1)?.[0]??null,sync:r.sync,seen:r.seen}));await b.close();s.stop()}process.exit()})()
