// GitHub Pages emulation under /guideflow-html/: max-age=600, weak ETag, 304, Age; shaping is done in the SERVER so service-worker fetches are shaped too.
const http=require('http'),fs=require('fs'),zlib=require('zlib'),crypto=require('crypto'),path=require('path');
const S='@WORK@',V=S+'/harness/vendor/node_modules';
const T={main:'@WORK@/trees/main/prototype/guideflow-app.html',merged:S+'/verify/merged/prototype/guideflow-app.html'};
const NET={fast:[0,1e9],'4g':[150,2e5],slow3g:[400,5e4]};
exports.start=({tree='merged',noED=false,sw=null}={})=>new Promise(res=>{
 const st={net:'fast',mode:'ok',age:0,v:1,sw,cdn:'ok'},log=[];let nextFree=0;
 const lib={'chart.umd.min.js':'/chart.js/dist/chart.umd.js','rss-parser.min.js':'/rss-parser/dist/rss-parser.min.js','papaparse.min.js':'/papaparse/papaparse.min.js','cdn.min.js':'/date-fns/cdn.min.js'};
 const page=()=>{let t=fs.readFileSync(T[tree],'utf8');for(const [ip,n] of [['127.0.0.2','cdnjs.cloudflare.com'],['127.0.0.3','fonts.googleapis.com'],['127.0.0.4','fonts.gstatic.com'],['127.0.0.5','api.allorigins.win']])t=t.split('https://'+n).join('http://'+ip+':'+a.address().port);
  if(noED)t=t.replace(/<script data-cfasync="false"[^>]*><\/script>/,'');
  if(sw&&!st.noreg)t+="<script>if('serviceWorker'in navigator&&location.protocol!=='file:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))</script>";
  return t.replace('</head>',`<meta name="ver" content="${st.v}"></head>`)};
 const out=(s,code,hd,b)=>{const [lat,bps]=NET[st.net];setTimeout(async()=>{s.writeHead(code,{...hd,...(b?{'content-length':b.length}:{})});if(!b)return s.end();
   const n=bps>1e8&&st.mode!=='stall'?b.length:4096;for(let i=0;i<b.length;i+=n){const c=b.subarray(i,i+n);if(st.mode==='stall'&&i>=8192)return;const now=Date.now();nextFree=Math.max(now,nextFree)+c.length/bps*1e3;if(nextFree-now>1)await new Promise(r=>setTimeout(r,nextFree-now));s.write(c)}s.end()},lat)};
 const a=http.createServer((q,s)=>{const host=q.headers.host.split(':')[0],p=q.url.split('?')[0],app=host==='127.0.0.1';log.push({host,p,inm:!!q.headers['if-none-match'],mode:st.mode});
  if(st.mode==='offline')return q.socket.destroy();
  if(st.mode==='hang')return;
  const cors={'access-control-allow-origin':'*'};
  if(!app){const f=lib[path.basename(p)];if(host==='127.0.0.2'&&f)return out(s,200,{...cors,'content-type':'text/javascript','content-encoding':'gzip','cache-control':'public, max-age=30672000'},zlib.gzipSync(fs.readFileSync(V+f)));
   if(host==='127.0.0.3')return out(s,200,{...cors,'content-type':'text/css','cache-control':'private, max-age=86400'},Buffer.from('/*css*/'));
   return out(s,404,cors)}
  let b,ct;if(/^\/guideflow-html\/(index\.html)?$/.test(p)){b=Buffer.from(page());ct='text/html; charset=utf-8'}else if(p==='/guideflow-html/sw.js'&&st.sw){b=fs.readFileSync(__dirname+'/'+st.sw);ct='application/javascript; charset=utf-8'}
  else return out(s,404,{'content-type':'text/html; charset=utf-8'},Buffer.alloc(9115,'x'));
  const et='W/"'+crypto.createHash('md5').update(b).digest('hex')+'"',hd={etag:et,'cache-control':'max-age=600',age:String(st.age),vary:'Accept-Encoding'};
  if(q.headers['if-none-match']===et)return out(s,304,hd);
  out(s,200,{...hd,'content-type':ct,'content-encoding':'gzip'},zlib.gzipSync(b))});
 a.listen(0,'0.0.0.0',()=>res({url:`http://127.0.0.1:${a.address().port}/guideflow-html/`,st,log,stop:()=>{a.closeAllConnections();a.close()}}))});
