const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),zlib=require('zlib'),path=require('path');
const HX='@WORK@/harness/',S=require(HX+'server');
const SRC='@WORK@/trees/main/prototype/guideflow-app.html';
// seeded pseudo-text so gzip ratio is not absurd
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const base='surgery surgical trauma colon hernia biliary liver vascular aortic breast thyroid lung transplant kidney the of and to in with for patient review journal evidence management operative technique outcomes discuss episode join hosts faculty resident board exam pearls complication anatomy approach critical care guest professor study trial randomized cohort risk mortality'.split(' ');
const vocab=base.concat(Array.from({length:3000},()=>{let w='';const n=3+R()*8|0;for(let i=0;i<n;i++)w+='etaoinshrdlucmfwygpbvk'[Math.min(21,(R()*R()*24)|0)];return w}));
const words=n=>{let o=[];for(let i=0;i<n;i++)o.push(R()<.45?base[R()*base.length|0]:vocab[R()*vocab.length|0]);return o.join(' ')};
const uid=()=>Array.from({length:32},()=>(R()*16|0).toString(16)).join('');
exports.feed=(n,o={})=>{seed=7;let x='<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>BTK</title><link>https://x.org</link>';
 for(let i=0;i<n;i++){const len=120+R()*360|0,d='<p>'+words(len/2|0)+' &amp; more.</p><p><a href="https://x.org/'+uid()+'">'+words(4)+'</a> '+words(len/2|0)+'</p>';
 x+=`<item><title>${o.title&&i==0?o.title:'Ep '+i+': '+words(7)}</title><link>${o.link&&i==0?o.link:'https://x.org/e/'+uid()}</link><pubDate>${new Date(1.79e12-i*3.5e8).toUTCString()}</pubDate><author>BTK</author><guid isPermaLink="false">${uid()}</guid><itunes:title>t</itunes:title><itunes:duration>${1200+(R()*2400|0)}</itunes:duration><itunes:image href="https://x.org/${uid()}.jpg"/><itunes:summary><![CDATA[${d}]]></itunes:summary><description><![CDATA[${d}]]></description><content:encoded><![CDATA[${d}]]></content:encoded><enclosure url="https://x.org/${uid()}.mp3" length="1" type="audio/mpeg"/></item>`}
 return x+'</channel></rss>'};
exports.start=async({items=700,delay=300,cache=null,html=h=>h,feedOpts,respond}={})=>{
 const xml=exports.feed(items,feedOpts),json=Buffer.from(JSON.stringify({contents:xml,status:{http_code:200}})),gz=zlib.gzipSync(json);
 const st={hits:[],bytes:0,delay,respond,raw:json.length,gz:gz.length,xml};
 const fsv=http.createServer((q,s)=>{const i=st.hits.length;st.hits.push(Date.now());
  const ok=()=>{s.writeHead(200,{'content-type':'application/json','content-encoding':'gzip','content-length':gz.length,'access-control-allow-origin':'*',...(cache?{'cache-control':cache}:{'cache-control':'no-store'})});st.bytes+=gz.length;s.end(gz)};
  if(st.respond)return st.respond(q,s,ok,i,gz);const d=typeof st.delay==='function'?st.delay(i):st.delay;setTimeout(ok,d)});
 await new Promise(r=>fsv.listen(0,'127.0.0.6',r));
 const root=fs.mkdtempSync(path.join(__dirname,'root-'));
 let h=fs.readFileSync(SRC,'utf8');const from="'https://api.allorigins.win/get?url='";if(!h.includes(from))throw 'x';
 h=h.replace(from,`'http://127.0.0.6:${fsv.address().port}/get?url='`);h=html(h);fs.writeFileSync(root+'/guideflow-app.html',h);
 const s=await S.start(root);
 return {...s,st,stop(){s.stop();fsv.closeAllConnections();fsv.close();fs.rmSync(root,{recursive:true})}}};
exports.launch=async(s,{net,cpu}={})=>{const b=await chromium.launch({args:s.args}),c=await b.newContext(),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.addInitScript(()=>{window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__lt.push([e.startTime,e.duration]))).observe({type:'longtask',buffered:true})});
 await S.throttle(p,{net,cpu});return{b,p}};
exports.med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]};
exports.fmt=a=>`${Math.round(exports.med(a))} [${Math.round(Math.min(...a))}-${Math.round(Math.max(...a))}]`;
// variants
const rep=(h,a,b)=>{if(!h.includes(a))throw new Error('missing '+a.slice(0,60));return h.replace(a,()=>b)};
const FETCH=/    const res = await fetch\(BTK_PROXY\);[\s\S]*?const feed = await parser\.parseString\(data\.contents\);\n/;
const orig=h=>h.match(FETCH)[0];
const domParse=`const doc=new DOMParser().parseFromString(xml,'text/xml');
  if(doc.querySelector('parsererror')||!doc.querySelector('item'))throw new Error('bad feed');
  const strip=s=>s.replace(/([^\\n])<\\/?(h|br|p|ul|ol|li|blockquote|section|table|tr|div)(?:.|\\n)*?>([^\\n])/gm,'$1\\n$3').replace(/<(?:.|\\n)*?>/gm,'').trim();
  const items=[];for(const it of doc.getElementsByTagName('item')){const o={};for(let c=it.firstElementChild;c;c=c.nextElementSibling){const k=c.nodeName;if(k==='title'||k==='link'||k==='pubDate')o[k]=c.textContent;else if(k==='itunes:duration')o.duration=c.textContent;else if(k==='description')o.contentSnippet=strip(c.textContent);else if(k==='itunes:summary')o.summary=c.textContent}items.push(o)}`;
exports.V={
 base:h=>h,
 dom:h=>h.replace(FETCH,()=>`const res=await fetch(BTK_PROXY);const xml=(await res.json()).contents;${domParse}\nconst feed={items};\n`),
 memo:h=>{const o=orig(h);return rep(h,o,'const feed=await (window.__btk||(window.__btk=(async()=>{'+o+'return feed})().catch(e=>{window.__btk=null;throw e})));\n')},
 visible:h=>rep(h,"  if (!container) return;\n\n  const currentService","  if (!container||!document.getElementById('page-home').classList.contains('active')) return;\n\n  const currentService"),
 all:h=>exports.V.visible(h).replace(FETCH,()=>`const feed=await (window.__btk||(window.__btk=(async()=>{const res=await fetch(BTK_PROXY,{signal:AbortSignal.timeout(8000)});if(!res.ok)throw new Error('HTTP '+res.status);const xml=(await res.json()).contents;${domParse}\nreturn {items}})().catch(e=>{window.__btk=null;throw e})));\n`)
};
