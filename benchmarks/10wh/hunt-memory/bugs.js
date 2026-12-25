const {chromium}=require('playwright'),S=require('@WORK@/harness/server');
(async()=>{const s=await S.start(__dirname+'/cur',{feedItems:100,feedDelay:50});const b=await chromium.launch({args:s.args});
const open=async(cpu=1)=>{const p=await b.newPage();p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,120)));await S.throttle(p,{cpu});await p.goto(s.url);await p.waitForTimeout(600);await p.evaluate("isLoggedIn=true;navigate('fellowship')");return p};
const bars=()=>{const e=[...document.querySelectorAll('.cl-metric-fill,.cl-acgme-bar-fill,.metric-fill')];return{total:e.length,zero:e.filter(x=>x.style.width==='0%').length,first:e.slice(0,4).map(x=>x.style.width)}};
let p=await open();await p.evaluate("navigate('caselogs')");await p.waitForTimeout(1500);console.log('single nav',JSON.stringify(await p.evaluate(bars)));
for(const cpu of [1,4])for(const gap of [50,80,120,150,200,300]){const out=[];for(let i=0;i<5;i++){const q=await open(cpu);
 // real double click on the nav item, gap = time between clicks
 await q.evaluate(g=>new Promise(r=>{const el=document.getElementById('dd-caselogs');el.click();setTimeout(()=>{el.click();setTimeout(r,1800)},g)}),gap);
 const r=await q.evaluate(bars);out.push(r.zero+'/'+r.total);if(gap===80&&cpu===1&&i===0){await q.evaluate("navigate('fellowship')");await q.waitForTimeout(300);await q.evaluate("navigate('caselogs')");await q.waitForTimeout(1500);console.log('  after leaving and revisiting:',JSON.stringify(await q.evaluate(bars)));await q.screenshot({path:'stuck.png'})}await q.close()}console.log('double click gap',gap,'cpu',cpu,'bars stuck at 0:',out.join(' '))}
p=await open();
const col=()=>{const g=id=>Chart.getChart(id);return{theme:document.documentElement.dataset.theme,textToken:getCSS('--text-2'),tick:g('chart-bar-overall')?.options.scales.x.ticks.color,grid:g('chart-rot-trend')?.options.scales.y.grid.color,track:g('chart-abdominal')?.data.datasets[0].backgroundColor[1]}};
await p.evaluate("navigate('rotation')");await p.waitForTimeout(1300);console.log('rot',JSON.stringify(await p.evaluate(col)));await p.screenshot({path:'rot1.png',fullPage:true});await p.evaluate("toggleTheme()");await p.waitForTimeout(600);console.log('rot toggled',JSON.stringify(await p.evaluate(col)));await p.evaluate("navigate('home')");await p.waitForTimeout(300);await p.evaluate("navigate('rotation')");await p.waitForTimeout(800);console.log('rot revisit',JSON.stringify(await p.evaluate(col)));await p.screenshot({path:'rot2.png',fullPage:true});
// leave within 100ms, come back
p=await open();await p.evaluate(()=>{navigate('rotation');setTimeout(()=>navigate('fellowship'),40)});await p.waitForTimeout(1200);await p.evaluate("navigate('rotation')");await p.waitForTimeout(1200);console.log('left early then back: canvas sizes',JSON.stringify(await p.evaluate(()=>['chart-abdominal','chart-bar-overall','chart-rot-trend'].map(i=>{const c=document.getElementById(i);return[i,c.width,c.height]}))));
// toast
p=await open();console.log('2nd toast visible ms',await p.evaluate(()=>new Promise(r=>{showToast('a');setTimeout(()=>{const t=performance.now();showToast('b');const i=setInterval(()=>{if(!document.getElementById('toast').classList.contains('show')){clearInterval(i);r(Math.round(performance.now()-t))}},10)},2000)})));
await b.close();s.stop();process.exit()})()
