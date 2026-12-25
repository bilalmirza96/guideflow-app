f='prototype/guideflow-app.html';t=open(f,encoding='utf8',newline='').read()
a=t.index('const libLoads={}');b=t.index('function warmLibs()')
t=t[:a]+'''const libLoads={};
// Callers share one load; a failed or timed-out load is forgotten so the next call retries.
function loadLib(name){
  if(window[name])return Promise.resolve();
  return libLoads[name]||(libLoads[name]=fetchLib(name).catch(e=>{delete libLoads[name];throw e}));
}
// Fetched rather than linked: a hung <script src> can't be cancelled, and it holds up any retry of the same URL.
async function fetchLib(name){
  const res=await fetch(LIBS[name],{signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw new Error(name+': HTTP '+res.status);
  const src=URL.createObjectURL(await res.blob());
  await new Promise(done=>{const s=document.createElement('script');s.src=src;s.onload=s.onerror=done;document.head.appendChild(s)});
  URL.revokeObjectURL(src);
  if(!window[name])throw new Error(name+' failed to load');
}
'''+t[b:]
open(f,'w',encoding='utf8',newline='').write(t)
f='prototype/tests/on-demand-libs.js';t=open(f).read()
def r(a,b):
    global t
    assert t.count(a)==1,a; t=t.replace(a,b)
r('LIB_TIMEOUT = 15000; // keep in step with loadLib()','LIB_TIMEOUT = 15000; // keep in step with fetchLib()')
r('''// Records which page is on screen in every frame.
const recordFrames = () => {
''','''// Records which page is on screen in every frame, and every toast.
const recordFrames = () => {
  window.toasts = [];
  document.addEventListener('DOMContentLoaded', () => new MutationObserver(() => toasts.push(document.getElementById('toast').textContent))
    .observe(document.getElementById('toast'), { childList: true }));
''')
r("const toast = page => page.evaluate(() => document.getElementById('toast').textContent);","const toasts = page => page.evaluate(() => window.toasts);")
r("/export unavailable/i.test(await toast(page)), await toast(page)","/export unavailable/i.test(await toasts(page)), await toasts(page)")
r("  page.on('pageerror', e => page.errors.push(e.message));","  // A rubbish reply is a syntax error in the library itself, which the browser always reports.\n  page.on('pageerror', e => { if (!(cdn === 'rubbish' && /Unexpected token '<'/.test(e.message))) page.errors.push(e.message); });")
open(f,'w').write(t)
