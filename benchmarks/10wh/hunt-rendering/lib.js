const {chromium}=require('playwright'),S=require('../harness/server'),fs=require('fs'),path=require('path');
const SRC='@WORK@/trees/main/prototype/guideflow-app.html';
const css={base:'',nopulse:'*{animation-iteration-count:1!important}',nograin:'body::before{display:none!important}',nogrid:'body::after{display:none!important}',noblur:'nav{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',nozoom:'body{zoom:1!important}'};
css.steps8='div[style*="pulse 2s"]{animation-timing-function:steps(4)!important}';css.finite='div[style*="pulse 2s"]{animation-iteration-count:2!important}';
css.all=css.nopulse+css.nograin+css.nogrid+css.noblur;
if(fs.existsSync(__dirname+'/grain.b64'))css.pnggrain=`body::before{background-image:url(data:image/png;base64,${fs.readFileSync(__dirname+'/grain.b64','utf8').trim()})!important;background-size:200px 200px!important}`;
exports.css=css;
exports.open=async(v='base',{dsf=1,cpu=1,args=[],feedItems=700,w=1440,h=900}={})=>{
 const root=path.join(__dirname,'v-'+v);fs.mkdirSync(root,{recursive:true});
 fs.writeFileSync(root+'/guideflow-app.html',fs.readFileSync(SRC,'utf8').replace('</head>',`<style>${css[v]}</style></head>`));
 const s=await S.start(root,{feedItems}),b=await chromium.launch({args:[...s.args,...args,`--force-device-scale-factor=${dsf}`,`--window-size=${w},${h}`]}),x=await b.newContext({viewport:null}),p=await x.newPage();
 await p.goto(s.url);const c=await S.throttle(p,{cpu});await c.send('Performance.enable');
 return {b,p,c,s,close:async()=>{await b.close();s.stop()}}};
exports.go=async(p,pg,ms=3500)=>{await p.evaluate(g=>{isLoggedIn=true;navigate(g)},pg);await p.waitForTimeout(ms)};
// cpu ms by process type for our descendants only
exports.cpu=()=>{const o={},ps={};for(const d of fs.readdirSync('/proc'))if(/^\d+$/.test(d))try{const t=fs.readFileSync(`/proc/${d}/stat`,'utf8'),r=t.slice(t.lastIndexOf(')')+2).split(' ');ps[d]={pp:r[1],t:(+r[11]+ +r[12])*10,c:fs.readFileSync(`/proc/${d}/cmdline`,'utf8')}}catch(e){}
 for(const d in ps){let q=d,n=0;while(q&&q!=process.pid&&n++<20)q=ps[q]&&ps[q].pp;if(q!=process.pid||d==process.pid)continue;const m=/--type=([\w-]+)/.exec(ps[d].c),k=m?m[1]:/zygote/.test(ps[d].c)?'z':'browser';o[k]=(o[k]||0)+ps[d].t}return o};
exports.diff=(a,b,sec)=>{const o={};let T=0;for(const k in b){const v=Math.round((b[k]-(a[k]||0))/sec);if(v){o[k]=v;T+=v}}o.total=T;return o};
exports.trace=async(b,p,fn,file)=>{await b.startTracing(p,{categories:['cc','viz','gpu','devtools.timeline','disabled-by-default-devtools.timeline','blink','benchmark','toplevel']});await fn();const j=JSON.parse(await b.stopTracing());if(file)fs.writeFileSync(file,JSON.stringify(j));return j.traceEvents};
exports.sum=(ev,names)=>{const o={};for(const e of ev)if(e.ph==='X'&&(!names||names.includes(e.name))){const q=o[e.name]=o[e.name]||{n:0,ms:0,max:0};q.n++;q.ms+=e.dur/1e3;q.max=Math.max(q.max,e.dur/1e3)}return o};
exports.med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
