// one launch: node bench.js <variant> <dsf>  -> JSON of idle CPU ms/s in each state
const L=require('../hunt-rendering/lib'),S=require('../harness/server'),{chromium}=require('playwright');
const [,,v,dsf]=process.argv;
(async()=>{const s=await S.start(__dirname+'/'+v,{});
 const b=await chromium.launch({args:[...s.args,`--force-device-scale-factor=${dsf}`,'--window-size=1440,900']});
 const x=await b.newContext({viewport:null}),p=await x.newPage();await p.goto(s.url);
 const o={v,dsf:+dsf,dpr:await p.evaluate(()=>devicePixelRatio)};
 const m=async k=>{const a=L.cpu();await p.waitForTimeout(3000);const d=L.diff(a,L.cpu(),3);o[k]=d.total;o[k+'_split']=[d.renderer||0,d['gpu-process']||0]};
 const vis=()=>p.evaluate(()=>{const e=[...document.querySelectorAll('#page-rotation .panel-title')].find(t=>/On-Call Today/.test(t.textContent)).querySelector('div'),r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight});
 const scroll=async on=>{await p.evaluate(on=>{const e=[...document.querySelectorAll('#page-rotation .panel-title')].find(t=>/On-Call Today/.test(t.textContent)).querySelector('div');on?e.scrollIntoView({block:'center',behavior:'instant'}):scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})},on);await p.waitForTimeout(700)};
 const go=g=>p.evaluate(g=>{isLoggedIn=true;navigate(g)},g);
 await go('rotation');await scroll(true);await p.waitForTimeout(800);o.inViewPulsing=await vis();await m('pulsing');
 await p.waitForTimeout(3500);await m('inView');
 await scroll(false);o.outVisible=await vis();await m('outView');
 await go('home');await p.waitForTimeout(1000);await go('rotation');await scroll(true);await p.waitForTimeout(7000);await m('returned');
 await go('caselogs');await p.waitForTimeout(2500);await m('caselogsIdle');
 await p.evaluate(()=>openDictation());await p.waitForTimeout(700);await m('dictOpen');
 await p.evaluate(()=>closeDictation(false));await p.waitForTimeout(700);await m('dictClosed');
 console.log(JSON.stringify(o));await b.close();s.stop();process.exit()})()
