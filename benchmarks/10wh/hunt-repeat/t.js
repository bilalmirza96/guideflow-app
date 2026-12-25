const L=require('./lib'),{start}=require('./srv');(async()=>{const s=await start({noED:true,sw:'sw-swr.js'}),o=await L.open();const l=(...a)=>console.log(Math.round(performance.now()),...a);
const v=await L.visit(o,s.url);l('visited');await v.p.evaluate(()=>navigator.serviceWorker.ready.then(()=>1));l('ready');await L.sleep(800);await Promise.race([v.p.close().then(()=>l('closed')),L.sleep(3000)]);
const w=await L.visit(o,s.url,{cap:6000});l('second',w.ver,w.usable);
for(const [n,f] of [['regs',async()=>(await navigator.serviceWorker.getRegistrations()).length],['caches',()=>caches.keys()],['ctl',()=>!!navigator.serviceWorker.controller]])l(n,await Promise.race([w.p.evaluate(f),L.sleep(3000).then(()=>'HANG')]));process.exit()})()
