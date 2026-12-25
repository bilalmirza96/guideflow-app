f='prototype/guideflow-app.html';t=open(f,encoding='utf8',newline='').read()
def r(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:70]); t=t.replace(a,b)
F='href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet"'
r('<link '+F+'/>\n','<link '+F+' media="print" onload="this.media=\'all\'"/>\n<noscript><link '+F+'/></noscript>\n')
import re
t,n=re.subn(r'<script src="https://cdnjs[^\n]*\n','',t);assert n==4
r('<body>\n','<body class="on-login">\n')
r('<div class="layout" id="app-layout">','<div class="layout" id="app-layout" style="display:none">')
r('<div class="page active" id="page-home">','<div class="page" id="page-home">')
r('<div class="page" id="page-login">','<div class="page active" id="page-login">')
r('''let rotChartsBuilt=false;
function buildRotationCharts(){
  if(rotChartsBuilt)return;rotChartsBuilt=true;
''','''// ── ON-DEMAND LIBRARIES ───────────────────────────────────────────────────
// Keyed by the global each script defines.
const LIBS={
  Chart:'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js',
  RSSParser:'https://cdnjs.cloudflare.com/ajax/libs/rss-parser/3.13.0/rss-parser.min.js',
  Papa:'https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js',
  dateFns:'https://cdnjs.cloudflare.com/ajax/libs/date-fns/3.6.0/cdn.min.js'
};
const libLoads={},libFailures={};
// Callers share one load; a failed or timed-out load is forgotten so the next call retries.
function loadLib(name){
  if(window[name])return Promise.resolve();
  return libLoads[name]||(libLoads[name]=new Promise((resolve,reject)=>{
    const s=document.createElement('script'),failed=libFailures[name]||0;
    const fail=()=>{clearTimeout(timer);s.onload=s.onerror=null;s.remove();delete libLoads[name];libFailures[name]=failed+1;reject(new Error(name+' failed to load'))};
    const timer=setTimeout(fail,15000);
    s.onload=()=>{if(!window[name])return fail();clearTimeout(timer);resolve()};
    s.onerror=fail;
    // A retry needs a new URL: browsers queue a repeat request behind the one that is still hanging.
    s.src=LIBS[name]+(failed?'?retry='+failed:'');
    document.head.appendChild(s);
  }));
}
function warmLibs(){Object.keys(LIBS).forEach(name=>loadLib(name).catch(()=>{}))}
// Draws once Chart.js is in, unless the user has left the page or asked for another draw since.
let chartRequest=0;
function drawWhenReady(pageId,draw){
  const request=++chartRequest,wanted=()=>request===chartRequest&&document.getElementById(pageId).classList.contains('active');
  loadLib('Chart').then(()=>{if(wanted())draw()},()=>{if(wanted())showToast('Charts unavailable — reopen this page to retry')});
}

let rotChartsBuilt=false;
function buildRotationCharts(){if(!rotChartsBuilt)drawWhenReady('page-rotation',drawRotationCharts)}
function drawRotationCharts(){
''')
r('''beginAtZero:true}},plugins:{legend:{display:false}}}});}
}
''','''beginAtZero:true}},plugins:{legend:{display:false}}}});}
  rotChartsBuilt=true;
}
''')
r('function initCharts(){\n',"function initCharts(){drawWhenReady('page-caselogs',drawCaseCharts)}\nfunction drawCaseCharts(){\n")
r('    const parser = new RSSParser({',"    await loadLib('RSSParser');\n    const parser = new RSSParser({")
r('function exportCasesCSV() {','async function exportCasesCSV() {')
r('  const csv = Papa.unparse',"""  if (!window.Papa) showToast('Preparing export…');
  try { await loadLib('Papa'); }
  catch(e) { showToast('Export unavailable — please try again'); return; }

  const csv = Papa.unparse""")
r("  if (!container) return;\n\n  const sorted","  if (!container) return;\n  if (!window.dateFns) { loadLib('dateFns').then(buildDeadlineSection, () => {}); return; }\n\n  const sorted")
r("setTimeout(function(){loadBTKFeed();buildDeadlineSection();},200);});\n","setTimeout(function(){loadBTKFeed();buildDeadlineSection();},200);(window.requestIdleCallback||setTimeout)(warmLibs);});\n")
open(f,'w',encoding='utf8',newline='').write(t)
