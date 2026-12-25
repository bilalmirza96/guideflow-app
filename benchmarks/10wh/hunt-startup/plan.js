// node run.js variants net cpu runs [hang,..] [setup] [repeat]
const {chromium}=require('playwright'),S=require('./server2');const plan=process.argv.slice(2);
const M=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?`${Math.round(a[a.length>>1])} [${Math.round(a[0])}-${Math.round(a.at(-1))}]`:'NEVER'};

const init=()=>{window.__m={};const r=()=>{const l=document.getElementById('page-login'),i=document.getElementById('login-email');const ready=(()=>{try{return typeof handleLoginSubmit==='function'}catch(e){return false}})();
 const vis=l&&l.classList.contains('active')&&i&&i.offsetHeight>0;const fcp=performance.getEntriesByName('first-contentful-paint')[0];
 if(fcp&&!__m.fcp){__m.fcp=fcp.startTime;__m.atFcp=vis?'login':(document.querySelector('.page.active')||{}).id}
 if(vis&&fcp&&!__m.seen)__m.seen=performance.now();
 if(vis&&ready&&fcp&&__m.usable==null&&document.readyState!=='loading')__m.usable=performance.now();
 if(__m.usable==null||!__m.fcp)requestAnimationFrame(r)};requestAnimationFrame(r)};
(async()=>{for(const l of plan){const [vs,net,cpu,n,hang='',setup=0,repeat='',T0]=l.split(':');const T=hang?+(T0||7000):25000;for(const v of vs.split(',')){const s=await S.start(__dirname+'/v/'+v,{hang:hang?hang.split('+'):[],setup:+setup});const o=[];
 for(let i=0;i<+n;i++){s.resetConns();const b=await chromium.launch(),c=await b.newContext(),p=await c.newPage();await p.addInitScript(init);await S.throttle(p,{net,cpu:+cpu});
  const go=async()=>{p.goto(s.url,{waitUntil:'commit'}).catch(()=>{});await p.waitForFunction(()=>window.__m&&__m.usable!=null&&__m.fcp,null,{timeout:T,polling:50}).catch(()=>{});return await p.evaluate(()=>({...__m,dcl:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd||null})).catch(()=>({}))};
  let r=await go();if(repeat){await p.waitForTimeout(2500);await p.goto('about:blank');r=await go()}
  o.push(r);await b.close()}
 console.log(`${v.padEnd(15)} ${net}/cpu${cpu} hang=${hang||'-'} setup=${setup}${repeat?' REPEAT':''} FCP ${M(o.map(x=>x.fcp))} | loginSeen ${M(o.map(x=>x.seen))} | usable ${M(o.map(x=>x.usable))} | painted-first:${[...new Set(o.map(x=>x.atFcp))]}`);s.stop()}}process.exit()})()
