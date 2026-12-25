const S=require('../harness/server'),{chromium}=require('playwright'),fs=require('fs');
const run=async(v,cdn)=>{const s=await S.start(__dirname+'/'+v,{cdn});const b=await chromium.launch({args:s.args});const p=await b.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
 const err=[];p.on('pageerror',e=>err.push(e.message));const out={},shots={};
 await p.goto(s.url);
 const go=async g=>{await p.evaluate(g=>new Promise(r=>{isLoggedIn=true;navigate(g);requestAnimationFrame(()=>requestAnimationFrame(r))}),g);await p.waitForTimeout(1500)};
 for(const th of ['dark','light'])for(const g of ['home','caselogs','admin','rotation','fellowship','heatmap','login']){await go(g);if(g==='rotation')await p.waitForTimeout(6000);
  await p.evaluate(t=>{if((document.documentElement.dataset.theme||'')!==t)toggleTheme();document.getAnimations().forEach(a=>{try{a.finish()}catch(e){a.cancel()}})},th);await p.waitForTimeout(g==='caselogs'?2500:600);
  shots[th+'-'+g]=await p.screenshot({fullPage:true});fs.writeFileSync(`${__dirname}/${v}-${cdn}-${th}-${g}.png`,shots[th+'-'+g])}
 out.theme=await p.evaluate(()=>{const a=document.documentElement.dataset.theme;toggleTheme();return [a,document.documentElement.dataset.theme]});
 await go('caselogs');out.charts=await p.evaluate(()=>typeof Chart==='undefined'?'noChart':[...document.querySelectorAll('canvas')].filter(c=>Chart.getChart(c)).length);
 const [d]=await Promise.all([p.waitForEvent('download',{timeout:5000}).catch(()=>null),p.evaluate(()=>{exportCasesCSV()}).catch(e=>{out.csvErr=e.message.split('\n')[0]})]);out.csv=d?[d.suggestedFilename().replace(/\d/g,'#'),fs.statSync(await d.path()).size]:null;
 await go('rotation');out.podcast=await p.locator('.podcast-episode').count();out.deadlines=await p.locator('.deadline-date').count();
 await go('login');await p.fill('#login-email','resident@arizona.edu');await p.evaluate(()=>handleLoginSubmit());await p.waitForTimeout(2500);out.login=await p.evaluate(()=>[document.getElementById('confirm-view').classList.contains('active'),document.querySelector('.page.active')?.id,isLoggedIn]);
 out.onb=await p.evaluate(async()=>{buildOnboardingPage();const n=[];for(let i=1;i<=onbTotalSteps;i++){n.push(onbStep);if(i<onbTotalSteps)onbNext()}completeOnboarding();await new Promise(r=>setTimeout(r,800));return [n,document.querySelector('.page.active')?.id]});
 out.err=err;await b.close();s.stop();return {out,shots}};
(async()=>{for(const cdn of [process.argv[2]]){const a=await run('base',cdn),b=await run('fix',cdn);console.log(cdn,'base',JSON.stringify(a.out));console.log(cdn,'fix ',JSON.stringify(b.out));for(const k in a.shots)console.log(cdn,k,a.shots[k].equals(b.shots[k])?'identical':'DIFF')}process.exit()})()
