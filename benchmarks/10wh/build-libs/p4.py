f='prototype/guideflow-app.html';t=open(f,encoding='utf8',newline='').read()
a=t.index('// Fetched rather than linked');b=t.index('// Chart.js goes first')
t=t[:a]+'''function runScript(src){return new Promise(done=>{const s=document.createElement('script');s.src=src;s.onload=s.onerror=done;document.head.appendChild(s)})}
// Fetched rather than linked: a hung <script src> can't be cancelled, and it holds up any retry of the same URL.
// If the fetch is refused (no CORS header, say) a plain <script src> gets what is left of the same 15s.
async function fetchLib(name){
  const abort=new AbortController();let timer;
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{reject(new Error(name+' timed out'));abort.abort()},15000)});
  const load=async()=>{
    try{
      const res=await fetch(LIBS[name],{signal:abort.signal});
      if(!res.ok)throw new Error(name+': HTTP '+res.status);
      const src=URL.createObjectURL(await res.blob());
      await runScript(src);
      URL.revokeObjectURL(src);
    }catch(e){if(!abort.signal.aborted)await runScript(LIBS[name])}
    if(!window[name])throw new Error(name+' failed to load');
  };
  try{await Promise.race([load(),timeout])}finally{clearTimeout(timer)}
}
'''+t[b:]
a="""  if (!window.Papa) showToast('Preparing export…');
  try { await loadLib('Papa'); }
  catch(e) { showToast('Export unavailable — please try again'); return; }
"""
assert t.count(a)==1
t=t.replace(a,"""  if (!window.Papa) showToast('Preparing export…');
  const slow = setTimeout(showToast, 4000, 'Still preparing export — slow connection');
  try { await loadLib('Papa'); }
  catch(e) { showToast('Export unavailable — please try again'); return; }
  finally { clearTimeout(slow); }
""")
open(f,'w',encoding='utf8',newline='').write(t)
