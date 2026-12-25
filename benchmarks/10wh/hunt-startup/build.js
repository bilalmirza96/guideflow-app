const fs=require('fs');const src=fs.readFileSync('@WORK@/trees/main/prototype/guideflow-app.html','utf8');
const L=n=>src.split('\n')[n-1]+'\n';const font=L(8),S={chart:L(9),rss:L(10),papa:L(11),df:L(12)},email=L(1896);
const rep=(t,a,b)=>{if(t.split(a).length!==2)throw Error('match '+t.split(a).length+' '+a.slice(0,60));return t.replace(a,()=>b)};
const w=(n,t)=>{fs.mkdirSync('v/'+n,{recursive:true});fs.writeFileSync('v/'+n+'/index.html',t)};
const no=(...k)=>{let t=src;for(const x of k)t=rep(t,x,'');return t};const all=Object.values(S);
w('base',src);w('noscripts',no(...all));w('nofonts',no(font));w('noemail',no(email));w('no3p',no(...all,font));w('none',no(...all,font,email));
for(const k in S){w('no-'+k,no(S[k]));w('only-'+k,no(font,...all.filter(x=>x!==S[k])))}
const afont=font.replace('rel="stylesheet"','rel="stylesheet" media="print" onload="this.media=\'all\'"');
let d=src;for(const x of all)d=rep(d,x,x.replace('<script ','<script defer '));w('defer',d);
d=rep(d,font,afont);w('defer-afont',d);
w('afont',rep(src,font,afont));
// proposed: on-demand libs + async fonts + login page active first
let t=no(...all,email);t=rep(t,font,afont);
const U=k=>S[k].match(/src="([^"]+)"/)[1];
const need=`<script>
const LIB={chart:'${U('chart')}',rss:'${U('rss')}',papa:'${U('papa')}',df:'${U('df')}'},_lib={};
function need(k){return _lib[k]||(_lib[k]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIB[k];s.onload=ok;s.onerror=()=>{delete _lib[k];s.remove();no(new Error('lib '+k))};document.head.appendChild(s)}))}
addEventListener('load',()=>(window.requestIdleCallback||setTimeout)(()=>{for(const k in LIB){const l=document.createElement('link');l.rel='prefetch';l.as='script';l.href=LIB[k];document.head.appendChild(l)}}));
</script>
`;
t=rep(t,'<!-- SECTION:styles START -->',need+'<!-- SECTION:styles START -->');
t=rep(t,'function initCharts(){\n','function initCharts(){need("chart").then(drawCharts,()=>showToast("Charts unavailable"))}\nfunction drawCharts(){\n');
t=rep(t,"  if(rotChartsBuilt)return;rotChartsBuilt=true;","  if(!window.Chart){need('chart').then(buildRotationCharts,()=>{});return}\n  if(rotChartsBuilt)return;rotChartsBuilt=true;");
t=rep(t,'    const parser = new RSSParser({',"    await need('rss');\n    const parser = new RSSParser({");
t=rep(t,'function exportCasesCSV() {',"async function exportCasesCSV() {\n  try{await need('papa')}catch(e){return showToast('Export unavailable, try again')}");
t=rep(t,'function buildDeadlineSection() {',"function buildDeadlineSection() {\n  if(!window.dateFns){need('df').then(buildDeadlineSection,()=>{});return}");
t=rep(t,'setTimeout(function(){loadBTKFeed();buildDeadlineSection();},200);});','});');
w('lazy-homeflash',t);
t=rep(t,'<div class="page active" id="page-home"','<div class="page" id="page-home"');t=rep(t,'<div class="page" id="page-login"','<div class="page active" id="page-login"');t=rep(t,'<body>','<body class="on-login">');
w('lazy',t);
// same, stylesheets/HTML minified crudely (indent + comments) for the unminified question
const m=s=>s.replace(/<style>[\s\S]*?<\/style>/,x=>x.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s*\n\s*/g,'').replace(/\s*([{};,>])\s*/g,'$1')).replace(/\n[ \t]+/g,'\n').replace(/^\/\/.*\n/gm,'').replace(/\n+/g,'\n');
w('lazy-min',m(t));w('none-min',m(no(...all,font,email)));
const z=require('zlib');for(const n of fs.readdirSync('v')){const b=fs.readFileSync('v/'+n+'/index.html');console.log(n,b.length,z.gzipSync(b).length)}
