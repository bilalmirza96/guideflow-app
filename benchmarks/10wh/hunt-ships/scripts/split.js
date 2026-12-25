// split pages: errors on load, and first click of real nav buttons, vs monolith. usage: node split.js <protoDir>
const H='@WORK@/harness/',{chromium}=require('playwright'),S=require(H+'server');
(async()=>{const root=process.argv[2],s=await S.start(root,{}),b=await chromium.launch({args:s.args});
for(const f of ['guideflow-app.html',...['login','rotation','caselogs','guidelines','admin','fellowship','heatmap'].map(x=>'pages/'+x+'.html')]){
 const p=await b.newPage({viewport:{width:1280,height:800}}),errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
 const s0=s.log.length;await p.goto(s.url+f,{waitUntil:'load'});await p.waitForTimeout(700);
 const loadErrs=[...errs];errs.length=0;
 const st=await p.evaluate(()=>{const t=f=>{try{return f()}catch(e){return 'ERR '+e.message.slice(0,60)}};
  const cv=[...document.querySelectorAll('canvas')].filter(c=>c.offsetParent);
  return{visibleText:document.body.innerText.length,active:t(()=>[...document.querySelectorAll('.page.active')].map(e=>e.id).join()),charts:cv.length+' visible canvases, '+cv.filter(c=>{try{return Chart.getChart(c)}catch(e){return false}}).length+' drawn',
  fns:['navigate','submitCase','toggleTheme','loadBTKFeed','openSearch','showToast'].filter(n=>{try{return typeof eval(n)==='function'}catch(e){return false}}).join(),state:t(()=>typeof eval('isLoggedIn'))}});
 // click each nav fn from the page's own onclick
 const nav=await p.evaluate(()=>{const out={};for(const k of ['rotation','caselogs','home','admin','login']){try{navigate(k);out[k]=(document.querySelector('.page.active')||{}).id||'none active'}catch(e){out[k]='THROWS '+e.message.slice(0,70)}}return out});
 console.log(f,'\n  loadErrs',JSON.stringify(loadErrs),'\n  ',JSON.stringify(st),'\n  nav',JSON.stringify(nav),'\n  reqs',s.log.slice(s0).map(l=>l.url.split('/').pop().slice(0,24)).join(' '));await p.close()}
await b.close();s.stop();process.exit()})()
