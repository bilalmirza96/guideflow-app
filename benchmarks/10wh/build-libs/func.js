// real libraries: full walk + screenshots base vs fix; split pages errors base vs fix
const {chromium}=require('playwright'),S=require('../harness/server'),fs=require('fs');(async()=>{const shots={};
for(const v of ['base','fix']){shots[v]={};const s=await S.start(__dirname+'/v/'+v,{feedItems:50}),b=await chromium.launch({args:s.args}),p=await b.newPage({viewport:{width:1280,height:900}}),errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
await p.goto(s.url);await p.waitForTimeout(1500);const r={};const shot=async n=>{shots[v][n]=await p.screenshot({path:`${__dirname}/shot-${v}-${n}.png`,animations:'disabled',caret:'hide'})};
r.focus=await p.evaluate(()=>document.activeElement.id);await shot('login');
await p.fill('#login-email','a@arizona.edu');await p.click('#login-submit-btn');await p.waitForSelector('#confirm-view.active');await p.waitForTimeout(3500);await p.locator('#confirm-view').dblclick();await p.waitForTimeout(3500);r.onb=await p.isVisible('#onb-step-1');await shot('onboarding');
await p.fill('#onb-name','Jane Smith');for(let i=1;i<5;i++)await p.click(`#onb-step-${i} .onb-continue`);await p.click('#onb-step-5 .onb-continue');await p.waitForTimeout(4500);
const inst=()=>p.evaluate(()=>[...document.querySelectorAll('canvas')].filter(c=>window.Chart&&Chart.getChart(c)).length);r.rotation=await inst();await shot('rotation');
for(const n of ['caselogs','home','admin','fellowship','heatmap']){await p.evaluate(n=>navigate(n),n);await p.waitForTimeout(1800);r[n]=[await p.isVisible('#page-'+n),await inst()];await shot(n)}
r.dl=await p.locator('#deadline-section .list-row').count();r.pod=await p.locator('#podcast-feed-content .podcast-episode').count();
await p.evaluate(()=>navigate('caselogs'));await p.waitForTimeout(300);await p.evaluate(()=>toggleTheme());await p.waitForTimeout(1500);r.theme=await inst();await shot('caselogs-light');
const [d]=await Promise.all([p.waitForEvent('download'),p.click('.export-btn')]);r.csv=require('crypto').createHash('md5').update(fs.readFileSync(await d.path())).digest('hex').slice(0,8);
console.log(v,JSON.stringify(r),'errs',JSON.stringify(errs));await b.close();s.stop()}
for(const n in shots.base)console.log('shot',n,shots.base[n].equals(shots.fix[n])?'identical':'differs');
for(const v of ['pages-base','pages']){const s=await S.start('@WORK@/splitchk/'+v,{feedItems:50}),b=await chromium.launch({args:s.args});for(const f of ['guidelines','caselogs','admin','rotation','fellowship','heatmap','login']){const p=await b.newPage(),e=[];p.on('pageerror',x=>e.push(x.message.slice(0,80)));await p.goto(s.url+f+'.html');await p.waitForTimeout(1200);console.log(v,f,'visible',await p.evaluate(()=>[...document.querySelectorAll('.page')].filter(x=>x.offsetParent).map(x=>x.id)+' charts '+[...document.querySelectorAll('canvas')].filter(c=>window.Chart&&Chart.getChart(c)).length),JSON.stringify(e));await p.close()}await b.close();s.stop()}
process.exit()})()
