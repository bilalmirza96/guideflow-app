// functional walk + screenshots, base vs fix, small feed, real libraries
const {start,login,L}=require('./m');(async()=>{const H={};for(const v of ['base','fix']){const s=await start(v,{items:60});const{b,p}=await L.launch(s);await p.setViewportSize({width:1280,height:900});await p.emulateMedia({reducedMotion:'reduce'});
 await p.goto(s.url);await p.waitForTimeout(800);await login(p);await p.waitForTimeout(1500);const o={};
 for(const g of ['home','caselogs','rotation','admin','fellowship','heatmap']){await p.evaluate(x=>navigate(x),g);await p.waitForTimeout(2500);const f=await p.screenshot({fullPage:true,animations:'disabled',path:__dirname+`/${v}-${g}.png`});o[g]=require('crypto').createHash('md5').update(f).digest('hex').slice(0,8)}
 o.canvas=await p.evaluate(()=>[...document.querySelectorAll('canvas')].filter(c=>Chart.getChart(c)).length);
 await p.evaluate(()=>navigate('home'));await p.waitForTimeout(800);o.eps=await p.$$eval('.podcast-episode',e=>e.map(x=>x.outerHTML).join(''));o.epN=await p.$$eval('.podcast-episode',e=>e.length);
 o.dead=await p.evaluate(()=>document.body.innerText.match(/\d+ conferences/)?.[0]);
 await p.evaluate(()=>navigate('caselogs'));await p.waitForTimeout(500);const d=p.waitForEvent('download',{timeout:5000}).catch(()=>null);await p.evaluate(()=>exportCasesCSV());o.csv=(await d)?.suggestedFilename();
 const th=await p.evaluate(()=>{const a=document.documentElement.outerHTML.slice(0,200)+document.body.className;const t=document.querySelector('[onclick*="heme"]')||document.getElementById('theme-toggle');t&&t.click();return a!==document.documentElement.outerHTML.slice(0,200)+document.body.className});o.theme=th;o.errs=p.errs;H[v]=o;await b.close();s.stop()}
 console.log('episode html identical',H.base.eps===H.fix.eps);for(const v in H){delete H[v].eps;console.log(v,JSON.stringify(H[v]))}process.exit()})()
