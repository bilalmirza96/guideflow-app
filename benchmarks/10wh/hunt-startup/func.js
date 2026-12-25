// functional check of a variant: charts, export, deadlines, error log, screenshots of login; and CPU cost breakdown
const {chromium}=require('playwright'),S=require('./server2');(async()=>{for(const v of ['base','lazy']){const s=await S.start(__dirname+'/v/'+v);const b=await chromium.launch(),p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
await p.goto(s.url);await p.waitForTimeout(800);
const loginReq=s.log.map(l=>l.host+l.url.slice(0,45));
const r={};r.globals=await p.evaluate(()=>[typeof Chart,typeof RSSParser,typeof Papa,typeof dateFns].join());
r.focus=await p.evaluate(()=>document.activeElement.id);await p.screenshot({path:'login-'+v+'.png'});
await p.fill('#login-email','a@arizona.edu');await p.click('#login-submit-btn');await p.waitForSelector('#confirm-view.active');
await p.evaluate(()=>{isLoggedIn=true;navigate('rotation')});await p.waitForTimeout(1500);
const inst=()=>p.evaluate(()=>[...document.querySelectorAll('canvas')].filter(c=>window.Chart&&Chart.getChart(c)).length);r.rotCharts=await inst();
r.deadlines=await p.evaluate(()=>document.querySelectorAll('#deadline-section > *').length);r.podcasts=await p.evaluate(()=>document.querySelectorAll('#podcast-feed-content .podcast-episode').length);
await p.evaluate(()=>navigate('caselogs'));await p.waitForTimeout(1200);r.allCharts=await inst();await p.evaluate(()=>toggleTheme());await p.waitForTimeout(500);r.afterTheme=await inst();
const [d]=await Promise.all([p.waitForEvent('download',{timeout:5000}),p.evaluate(()=>exportCasesCSV())]);r.csv=require('fs').readFileSync(await d.path()).length;
await p.evaluate(()=>navigate('home'));await p.waitForTimeout(500);r.home=await p.evaluate(()=>document.querySelectorAll('#deadline-section > *').length);
console.log(v,JSON.stringify(r),'errs',errs,'\n loginReq',loginReq.join(' | '));await b.close();s.stop()}process.exit()})()
