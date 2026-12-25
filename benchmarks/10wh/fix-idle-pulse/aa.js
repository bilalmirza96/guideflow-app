// caselogs screenshot noise: base vs base vs fix
const S=require('../harness/server'),{chromium}=require('playwright'),c=require('crypto');
(async()=>{for(const v of ['base','base','base','fix','fix','fix']){const s=await S.start(__dirname+'/'+v,{}),b=await chromium.launch({args:s.args}),p=await b.newPage({viewport:{width:1440,height:900}});await p.goto(s.url);const h=[];
for(const t of ['dark','light']){await p.evaluate(t=>{isLoggedIn=true;navigate('caselogs');if(document.documentElement.dataset.theme!==t)toggleTheme()},t);await p.waitForTimeout(3500);h.push(c.createHash('md5').update(await p.screenshot({fullPage:true})).digest('hex').slice(0,8))}
console.log(v,h.join(' '));await b.close();s.stop()}process.exit()})()
