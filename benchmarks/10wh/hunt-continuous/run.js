// node run.js tree cpu form n [filter regex]
const L=require('./lib'),{A}=require('./acts'),fs=require('fs');const[,,tree,cpu,form,n='5',f='']=process.argv;
(async()=>{const T0=Date.now();const o=await L.open(tree,form==='phone'?{cpu:+cpu,dsf:3,w:390,h:844,mobile:true}:{cpu:+cpu});const errs=new Set;o.p.on('pageerror',e=>errs.add(e.message.slice(0,90)));
let cur;for(const a of A.filter(a=>a.form===form&&new RegExp(f).test(a.pg+'/'+a.name))){
 if(cur!==a.pg){await L.go(o,a.pg);cur=a.pg}
 const R={};let bad;for(let i=0;i<+n;i++){try{if(a.pre)await a.pre(o);const r=await L.act(o,()=>a.fn(o),a.n,a.wait);for(const k in r)(R[k]=R[k]||[]).push(r[k])}catch(e){bad=e.message.split('\n')[0].slice(0,120);try{await o.b.stopTracing()}catch(_){}}if(a.reset){await a.reset(o);await o.p.waitForTimeout(200)}}
 const row={tree,cpu:+cpu,form,pg:a.pg,name:a.name,n:(R.max||[]).length,bad,R};fs.appendFileSync(__dirname+'/rows.jsonl',JSON.stringify(row)+'\n');
 console.log(`${tree} c${cpu} ${a.pg}/${a.name}`.padEnd(48),bad?'ERR '+bad:'',Object.keys(R).map(k=>`${k} ${L.med(R[k]).toFixed(k==='frames'||k==='drop'?0:1)}`+(['max','raster'].includes(k)?`[${Math.min(...R[k]).toFixed(0)}-${Math.max(...R[k]).toFixed(0)}]`:'')).join(' '))}
if(errs.size)console.log('pageerrors',[...errs]);await o.close();console.log('t',((Date.now()-T0)/1e3).toFixed(0));process.exit()})()
