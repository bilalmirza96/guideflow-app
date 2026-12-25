// node startup.js <prototypeDir> [page] : FCP / time login visible, median of 5
const {chromium}=require('playwright'),S=require('./server');(async()=>{const root=require('path').resolve(process.argv[2]),pg=process.argv[3]||'';
for(const [cdn,net,cpu] of [['ok','fast',1],['ok','4g',4],['ok','slow3g',4],['refuse','4g',4],['hang','4g',4]]){const s=await S.start(root,{cdn}),r=[],l=[];
 for(let i=0;i<(cdn==='hang'?1:3);i++){const b=await chromium.launch({args:s.args}),p=await b.newPage();await S.throttle(p,{net,cpu});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,80)));p.goto(s.url+pg,{waitUntil:'commit'}).catch(()=>{});
  let v=null;try{await p.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint')[0],null,{timeout:20000});v=await p.evaluate(()=>performance.getEntriesByName('first-contentful-paint')[0].startTime);await p.waitForFunction(()=>performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd>0,null,{timeout:20000});l.push(await p.evaluate(()=>performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd))}catch(e){}
  r.push(v);if(i==0&&errs.length)console.log('  errs',errs);await b.close()}
 const m=a=>a.sort((x,y)=>x-y)[a.length>>1];console.log(cdn,net,'cpu'+cpu,'FCP',m(r)==null?'NEVER (20s)':Math.round(m(r)),'DCL',l.length?Math.round(m(l)):'NEVER (20s)');s.stop()}process.exit()})()
