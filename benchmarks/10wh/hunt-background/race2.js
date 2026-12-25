// first response: headers fast, body trickles 6s (slow link); later ones fast. Which ranking ends up on screen?
const L=require('./lib');(async()=>{for(const V of ['base','all']){const slow=(q,s,ok,i,gz)=>{if(i>0)return ok();s.writeHead(200,{'content-type':'application/json','content-encoding':'gzip','cache-control':'no-store','content-length':gz.length,'access-control-allow-origin':'*'});s.write(gz.subarray(0,1000));setTimeout(()=>s.end(gz.subarray(1000)),6000)};
const s=await L.start({items:300,html:L.V[V],respond:slow});const{b,p}=await L.launch(s);
await p.goto(s.url);await p.waitForTimeout(600);
const T=()=>p.$$eval('.podcast-ep-title',e=>e.map(x=>x.textContent.slice(0,7)).join('|'));
await p.evaluate(()=>{isLoggedIn=true;navigate('onboarding');document.getElementById('onb-service').value='Hepatobiliary';completeOnboarding();setTimeout(()=>navigate('home'),300)});
await p.waitForTimeout(3500);console.log(V,'t=3.5s',await T());await p.waitForTimeout(5000);console.log(V,'t=8.5s',await T(),'reqs',s.st.hits.length);
await p.evaluate(()=>navigate('home'));await p.waitForTimeout(1500);console.log(V,'fresh/correct',await T());
// service switcher
const before=await T();await p.evaluate(()=>document.querySelector('.service-item[data-service="Cardiology"]').click());await p.waitForTimeout(1000);console.log(V,'after service switch label',await p.textContent('#service-label'),'list unchanged',before===await T());
await b.close();s.stop()}process.exit()})()
