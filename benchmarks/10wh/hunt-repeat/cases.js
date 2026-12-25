// node cases.js <tree> <noED 0/1> <sw file|-> [cases]
const L=require('./lib'),{start}=require('./srv');(async()=>{const [,,tree,ed,sw,only]=process.argv;
const C={first_slow3g:{net:'slow3g',cpu:4,fresh:1,n:3},fresh_fast:{},fresh_slow3g:{net:'slow3g',cpu:4},exp_fast:{age:700},exp_4g:{age:700,net:'4g',cpu:4},exp_slow3g:{age:700,net:'slow3g',cpu:4},fresh_hang:{mode:'hang',n:3},exp_hang:{age:700,mode:'hang',n:3},exp_offline:{age:700,mode:'offline',n:3},newver_slow3g:{age:700,net:'slow3g',cpu:4,bump:1,n:3},stall_newver:{age:700,mode:'stall',bump:1,n:3}};
for(const [k,c] of Object.entries(C)){if(only&&!only.split(',').includes(k))continue;const s=await start({tree,noED:ed==='1',sw:sw==='-'?null:sw}),r=[];let seen=[],o,reqs,err,vers=[];
 for(let i=0;i<(c.n||5);i++){ if(!o||c.fresh||c.bump||c.mode){if(o)await o.close();o=await L.open();Object.assign(s.st,{net:'fast',mode:'ok',age:c.age||0,v:1});if(!c.fresh){const v=await L.visit(o,s.url);if(sw!=='-')await v.p.evaluate(()=>navigator.serviceWorker.ready.then(()=>1));await L.sleep(900);await v.p.close()}}
  Object.assign(s.st,{net:c.net||'fast',mode:c.mode||'ok',v:c.bump?2:1});if(sw!=='-')await o.stopSW();await L.sleep(150);s.log.length=0;
  const v=await L.visit(o,s.url,{cpu:c.cpu,cap:c.mode?6000:9000});r.push(v.usable??Infinity);seen.push(v.seen??Infinity);err=v.err;vers.push(v.ver);reqs=s.log.filter(x=>x.host==='127.0.0.1').map(x=>x.p.split('/').pop()+(x.inm?'(cond)':'')).join(' ');
  await L.sleep(c.net==='slow3g'?1500:300);await Promise.race([v.p.close(),L.sleep(1500)])}
 await o.close();s.stop();const f=x=>x===Infinity?'never(6s)':Math.round(x)+'';
 console.log([tree,'noED='+ed,sw,k].join(' ').padEnd(44),'usable',f(L.med(r)),`[${f(Math.min(...r))}-${f(Math.max(...r))}]`,'seen',f(L.med(seen)),'v',vers.join(''),err||'','|',reqs)}
process.exit()})()
