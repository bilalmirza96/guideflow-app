// functional: time to fallback from navigate('home'), under failure modes. not CPU-timing sensitive
const L=require('./lib');const V=process.argv[2]||'base',CAP=+process.argv[3]||30000;
const J=(s,c,t,b)=>{s.writeHead(c,{'content-type':t,'access-control-allow-origin':'*'});s.end(b)};
const M={
 hang_no_headers:(q,s)=>{},
 hang_mid_body:(q,s,ok,i,gz)=>{s.writeHead(200,{'content-type':'application/json','content-encoding':'gzip','content-length':gz.length,'access-control-allow-origin':'*'});s.write(gz.subarray(0,gz.length>>1))},
 drop_immediately:(q,s)=>q.socket.destroy(),
 drop_mid_body:(q,s,ok,i,gz)=>{s.writeHead(200,{'content-type':'application/json','content-encoding':'gzip','content-length':gz.length,'access-control-allow-origin':'*'});s.write(gz.subarray(0,gz.length>>1));setTimeout(()=>q.socket.destroy(),500)},
 http500_html:(q,s)=>J(s,500,'text/html','<h1>err</h1>'),
 http522_after20s:(q,s)=>setTimeout(()=>J(s,522,'text/html','<h1>timeout</h1>'),20000),
 http200_nonjson:(q,s)=>J(s,200,'text/html','<h1>hi</h1>'),
 json_contents_null:(q,s)=>J(s,200,'application/json','{"contents":null,"status":{"http_code":404}}'),
 json_contents_html:(q,s)=>J(s,200,'application/json','{"contents":"<html><body>Not found</body></html>"}'),
 json_contents_empty:(q,s)=>J(s,200,'application/json','{"contents":""}'),
};
(async()=>{for(const k of Object.keys(M)){const s=await L.start({items:300,html:L.V[V],respond:M[k]});const{b,p}=await L.launch(s);await p.goto(s.url);await p.evaluate(()=>{isLoggedIn=true;navigate('home')});const t=Date.now();let r;
 try{await p.waitForFunction(()=>/recent episodes|Via/.test(document.getElementById('btk-status').textContent),null,{timeout:CAP});r=(Date.now()-t)+'ms '+await p.textContent('#btk-status')}catch(e){r='STILL "'+(await p.textContent('#podcast-feed-content')).trim()+'" after '+(Date.now()-t)+'ms'}
 console.log(V,k,'->',r,'reqs',s.st.hits.length,p.errs.slice(0,1).join());await b.close();s.stop()}process.exit()})()
