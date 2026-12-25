// does a second <script> for the same URL recover while the first is hung?
const http=require('http'),{chromium}=require('playwright');let hang=true,n=0;
const s=http.createServer((q,r)=>{if(q.url.startsWith('/lib.js')){n++;console.log('  req',q.url,'hang',hang);if(hang)return;r.writeHead(200,{'content-type':'text/javascript','cache-control':'max-age=9999','access-control-allow-origin':'*'});return r.end('window.L=1')}r.writeHead(200,{'content-type':'text/html'});r.end('<p>x')}).listen(0,async()=>{
const b=await chromium.launch(),u='http://127.0.0.1:'+s.address().port;
for(const mode of ['tag','tag+query','fetch-abort']){hang=true;const p=await b.newPage();await p.goto(u);
 const t=await p.evaluate(async([m])=>{window.go=(i)=>new Promise((ok,no)=>{const t0=performance.now();
  if(m==='fetch-abort'){fetch('/lib.js',{signal:AbortSignal.timeout(1500)}).then(r=>r.blob()).then(b=>{const s=document.createElement('script');s.src=URL.createObjectURL(b);s.onload=()=>ok('ok '+(performance.now()-t0|0));document.head.append(s)},e=>ok('fail '+e.name));return}
  const s=document.createElement('script');s.src='/lib.js'+(m==='tag+query'&&i?'?retry='+i:'');s.onload=()=>ok('ok '+(performance.now()-t0|0));document.head.append(s);setTimeout(()=>{s.remove();ok('timeout')},i?25000:1500)});return go(0)},[mode]);
 hang=false;console.log(mode,'first',t,'retry',await p.evaluate(()=>go(1)));await p.close()}
await b.close();process.exit()});
