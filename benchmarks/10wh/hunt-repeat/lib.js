setTimeout(()=>{console.log('GUARD: out of time');for(const c of live)c.browser_kill();process.exit(1)},+(process.env.GUARD||90)*1e3).unref?.();
const live=new Set();
const {chromium}=require('playwright'),fs=require('fs'),os=require('os');
exports.probe=()=>{if(top!==self)return;window.__t={};const f=()=>{const e=document.getElementById('login-email');if(e&&!__t.seen&&e.offsetParent)__t.seen=performance.now();
 if(e&&e.offsetParent&&typeof handleLoginSubmit==='function'){__t.usable=performance.now();return}requestAnimationFrame(f)};requestAnimationFrame(f)};
exports.open=async()=>{const dir=fs.mkdtempSync(__dirname+'/ud-');const c=await chromium.launchPersistentContext(dir,{...(process.env.NEWHL?{headless:false,args:['--headless=new']}:{headless:true}),ignoreDefaultArgs:['--disable-back-forward-cache']});c.browser_kill=()=>{try{require('child_process').execSync(`pkill -9 -f ${dir}`)}catch{}};live.add(c);await c.addInitScript(exports.probe);
 const b=await c.newPage();const cdp=await c.newCDPSession(b);await cdp.send('ServiceWorker.enable');
 return{c,stopSW:()=>cdp.send('ServiceWorker.stopAllWorkers'),close:async()=>{await Promise.race([c.close(),exports.sleep(4000)]);c.browser_kill();live.delete(c);fs.rmSync(dir,{recursive:true,force:true,maxRetries:5})}}};
exports.visit=async(o,url,{cpu=1,cap=12000,act}={})=>{const p=await o.c.newPage();if(cpu>1){const s=await o.c.newCDPSession(p);await s.send('Emulation.setCPUThrottlingRate',{rate:cpu})}
 let err=null;if(act)await act(p);else p.goto(url,{waitUntil:'commit',timeout:cap}).catch(e=>err=e.message.match(/ERR_\w+|Timeout/)?.[0]);
 const end=Date.now()+cap;let r={};while(Date.now()<end){r=await Promise.race([p.evaluate(()=>({...window.__t,ver:document.querySelector('meta[name=ver]')?.content})).catch(()=>({})),exports.sleep(700).then(()=>({}))]);if(r.usable||err&&err!=='Timeout')break;await new Promise(z=>setTimeout(z,40))}
 return{p,...r,err}};
exports.med=a=>{const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};
exports.sleep=t=>new Promise(r=>setTimeout(r,t));
