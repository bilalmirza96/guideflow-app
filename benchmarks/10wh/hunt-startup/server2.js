// Copy of harness/server.js behaviour + per-resource hang, connection-setup delay, realistic cache headers, pre-gzipped bodies
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const HA='@WORK@/harness';
exports.start=(root,{hang=[],setup=0}={})=>new Promise(async res=>{
 const V=HA+'/vendor/node_modules',log=[],conns=new Set();
 const lib={'chart.umd.min.js':['chart',V+'/chart.js/dist/chart.umd.js'],'rss-parser.min.js':['rss',V+'/rss-parser/dist/rss-parser.min.js'],'papaparse.min.js':['papa',V+'/papaparse/papaparse.min.js'],'cdn.min.js':['df',V+'/date-fns/cdn.min.js']};
 const H={'127.0.0.2':'cdnjs.cloudflare.com','127.0.0.3':'fonts.googleapis.com','127.0.0.4':'fonts.gstatic.com','127.0.0.5':'api.allorigins.win'};
 const rw=b=>{let t=b.toString();for(const[ip,n]of Object.entries(H))t=t.split('https://'+n).join('http://'+ip+':'+a.address().port);return Buffer.from(t)};
 const C={};const send=(s,k,mk,type,cc)=>{const b=C[k]||(C[k]=zlib.gzipSync(mk()));s.writeHead(200,{'content-type':type,'content-length':b.length,'content-encoding':'gzip','access-control-allow-origin':'*','cache-control':cc});s.end(b)};
 const h=(q,s)=>{const host=H[q.headers.host.split(':')[0]]||'app',p=decodeURIComponent(q.url.split('?')[0]);log.push({t:Date.now(),host,url:q.url});
  const go=()=>{
   if(host==='cdnjs.cloudflare.com'){const l=lib[path.basename(p)];if(!l){s.writeHead(404);return s.end()}if(hang.includes(l[0]))return;return send(s,p,()=>fs.readFileSync(l[1]),'text/javascript; charset=utf-8','public,max-age=30672000')}
   if(host==='fonts.googleapis.com'){if(hang.includes('fonts'))return;return send(s,p,()=>rw(fs.readFileSync(HA+'/fonts.css')),'text/css','private,max-age=86400')}
   if(host==='api.allorigins.win'||host==='fonts.gstatic.com'){s.writeHead(404,{'access-control-allow-origin':'*'});return s.end()}
   const f=path.join(root,p==='/'?'index.html':p);if(!f.startsWith(root)||!fs.existsSync(f)){s.writeHead(404);return s.end()}
   send(s,f,()=>rw(fs.readFileSync(f)),f.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','max-age=600')};
  if(setup&&host!=='app'&&!conns.has(host)){conns.add(host);return setTimeout(go,setup)}go()};
 const a=http.createServer(h);await new Promise(r=>a.listen(0,'0.0.0.0',r));
 res({url:`http://127.0.0.1:${a.address().port}/`,log,resetConns:()=>conns.clear(),stop:()=>{a.closeAllConnections();a.close()}})});
exports.throttle=require(HA+'/server').throttle;
