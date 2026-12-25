// Shared origin server; third-party https origins are rewritten to loopback IPs at serve time (127.0.0.2 cdnjs, .3 fonts css, .4 fonts, .5 feed proxy). No TLS handshake cost, so third-party cost is UNDER-stated.
// start(root,{cdn:"ok"|"refuse"|"hang",feedItems,feedDelay})
const http=require('http'),https=require('https'),fs=require('fs'),path=require('path'),zlib=require('zlib');
exports.start=(root,{cdn='ok',feedItems=700,feedDelay=300}={})=>new Promise(async res=>{
 const V=path.join(__dirname,'vendor/node_modules'),log=[];const state={cdn,feedItems,feedDelay};
 const lib={'chart.umd.min.js':V+'/chart.js/dist/chart.umd.js','rss-parser.min.js':V+'/rss-parser/dist/rss-parser.min.js','papaparse.min.js':V+'/papaparse/papaparse.min.js','cdn.min.js':V+'/date-fns/cdn.min.js'};
 const mt={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css'};
 const H={'127.0.0.2':'cdnjs.cloudflare.com','127.0.0.3':'fonts.googleapis.com','127.0.0.4':'fonts.gstatic.com','127.0.0.5':'api.allorigins.win'};
 const rewrite=b=>{let t=b.toString();for(const [ip,n] of Object.entries(H))t=t.split('https://'+n).join('http://'+ip+':'+a.address().port);return Buffer.from(t)};
 const send=(q,s,buf,type,extra={})=>{const z=/gzip/.test(q.headers['accept-encoding']||'')?zlib.gzipSync(buf):null;const b=z||buf;s.writeHead(200,{'content-type':type,'content-length':b.length,'access-control-allow-origin':'*',...(z?{'content-encoding':'gzip'}:{}),...extra});s.end(b)};
 const feed=n=>{const d='<p>Discussion of trauma, colon, hernia and biliary surgery. </p>'.repeat(40);let x='<?xml version="1.0"?><rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>BTK</title>';for(let i=0;i<n;i++)x+=`<item><title>Episode ${i} surgery</title><link>https://example.com/${i}</link><pubDate>${new Date(1.79e12-i*6e8).toUTCString()}</pubDate><itunes:duration>${1800+i}</itunes:duration><itunes:summary>Summary ${i}</itunes:summary><description><![CDATA[${d}]]></description><content:encoded><![CDATA[${d}]]></content:encoded></item>`;return x+'</channel></rss>'};
 const h=(q,s)=>{const host=H[(q.headers.host||'').split(':')[0]]||'app',p=decodeURIComponent(q.url.split('?')[0]);log.push({t:Date.now(),host,url:q.url});
  if(/cdnjs|fonts\./.test(host)){ if(state.cdn==='hang')return; if(state.cdn==='refuse')return q.socket.destroy();
   if(host==='fonts.googleapis.com')return send(q,s,rewrite(fs.readFileSync(__dirname+'/fonts.css')),'text/css');
   const f=lib[path.basename(p)]; if(f)return send(q,s,fs.readFileSync(f),mt['.js'],{'cache-control':'public,max-age=31536000'}); s.writeHead(404);return s.end()}
  if(host==='api.allorigins.win')return setTimeout(()=>send(q,s,Buffer.from(JSON.stringify({contents:feed(state.feedItems)})),'application/json'),state.feedDelay);
  const f=path.join(root,p==='/'?'guideflow-app.html':p); if(!f.startsWith(root)||!fs.existsSync(f)){s.writeHead(404);return s.end()}
  send(q,s,/\.(html|js|css)$/.test(f)?rewrite(fs.readFileSync(f)):fs.readFileSync(f),mt[path.extname(f)]||'application/octet-stream',{'cache-control':'max-age=600'})};
 const a=http.createServer(h);
 await new Promise(r=>a.listen(0,'0.0.0.0',r));
 res({url:`http://127.0.0.1:${a.address().port}/`,log,state,args:['--enable-precise-memory-info'],stop:()=>{a.closeAllConnections();a.close()}})});
exports.NETS={fast:null,'4g':{latency:150,down:1.6e6/8,up:750e3/8},slow3g:{latency:400,down:400e3/8,up:400e3/8}};
exports.throttle=async(page,{net='fast',cpu=1}={})=>{const c=await page.context().newCDPSession(page);await c.send('Network.enable');const n=exports.NETS[net];if(n)await c.send('Network.emulateNetworkConditions',{offline:false,latency:n.latency,downloadThroughput:n.down,uploadThroughput:n.up});if(cpu>1)await c.send('Emulation.setCPUThrottlingRate',{rate:cpu});return c};
