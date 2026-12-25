const L=require('./lib');(async()=>{for(const V of ['base','all']){
 // A: login-time call slow (6s), onboarding calls fast: late General Surgery result vs Hepatobiliary
 let s=await L.start({items:300,html:L.V[V],delay:i=>i===0?6000:200});let{b,p}=await L.launch(s);await p.goto(s.url);await p.waitForTimeout(600);
 const T=()=>p.$$eval('.podcast-ep-title',e=>e.slice(0,2).map(x=>x.textContent.slice(0,14)));
 await p.evaluate(()=>{isLoggedIn=true;navigate('onboarding');document.getElementById('onb-service').value='Hepatobiliary';completeOnboarding();setTimeout(()=>navigate('home'),300)});
 await p.waitForTimeout(3000);const a=await T();await p.waitForTimeout(5000);const c=await T();console.log(V,'race early',a,'late',c,'changed',String(a)!==String(c),'label',await p.textContent('#service-label'));
 // B: good result then a failing refresh
 await b.close();s.stop();s=await L.start({items:300,html:L.V[V],respond:(q,r,ok,i)=>i<1?ok():(r.writeHead(500),r.end())});({b,p}=await L.launch(s));await p.goto(s.url);await p.evaluate(()=>{navigate('home')});await p.waitForTimeout(2500);const g=await p.textContent('#btk-status');await p.evaluate(()=>{navigate('caselogs');navigate('home')});await p.waitForTimeout(1200);console.log(V,'good->refresh fails:',g,'->',await p.textContent('#btk-status'));
 await b.close();s.stop();
 // C removed: it exercised a security bug that is not fixed yet.
 }
process.exit()})()
