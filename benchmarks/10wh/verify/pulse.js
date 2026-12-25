const L=require('../hunt-rendering/lib'),H=require('../harness/server'),{chromium}=require('playwright');
(async()=>{const s=await H.start(process.argv[2]),b=await chromium.launch({args:[...s.args,'--window-size=1440,900']}),p=await(await b.newContext({viewport:null})).newPage();await p.goto(s.url);
await p.evaluate(()=>{isLoggedIn=true;navigate('rotation');[...document.querySelectorAll('#page-rotation .panel-title')].find(t=>/On-Call Today/.test(t.textContent)).scrollIntoView({block:'center',behavior:'instant'})});
await p.waitForTimeout(6000);const a=L.cpu();await p.waitForTimeout(3000);console.log(process.argv[3],L.diff(a,L.cpu(),3).total);await b.close();s.stop();process.exit()})()
