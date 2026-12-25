// docs/schema.md (Drizzle) -> SQL. Indexes and RLS copied verbatim.
const fs=require('fs');const md=fs.readFileSync('@WORK@/trees/main/docs/schema.md','utf8');
const names={};for(const m of md.matchAll(/export const (\w+) = pgTable\('(\w+)'/g))names[m[1]]=m[2];
let out='';
for(const m of md.matchAll(/export const (\w+) = pgTable\('(\w+)', \{([\s\S]*?)\n\}(?:, \(table\) => \(\{([\s\S]*?)\}\))?\);/g)){
 const cols=[];
 for(let l of m[3].split('\n')){l=l.trim();const c=l.match(/^(\w+): (\w+)\('(\w+)'(?:, \{ length: (\d+) \})?\)(.*)$/);if(!c)continue;
  let[,k,t,n,len,r]=c;r=r.replace(/\/\/.*/,'');
  let s=`${n} ${t=='varchar'?`varchar(${len})`:t}`;
  if(r.includes('.array()'))s+='[]';
  if(r.includes('.primaryKey()'))s+=' PRIMARY KEY';
  if(r.includes('.defaultRandom()'))s+=' DEFAULT gen_random_uuid()';
  if(r.includes('.defaultNow()'))s+=' DEFAULT now()';
  const d=r.match(/\.default\(([^)]*)\)/);if(d)s+=' DEFAULT '+d[1];
  if(r.includes('.unique()'))s+=' UNIQUE';if(r.includes('.notNull()'))s+=' NOT NULL';
  const f=r.match(/references\(\(\) => (\w+)\.(\w+)\)/);if(f)s+=` REFERENCES ${names[f[1]]||('MISSING_'+f[1])}(${f[2]})`;
  cols.push('  '+s);}
 for(const u of (m[4]||'').matchAll(/unique\(\)\.on\(([^)]*)\)/g))cols.push('  UNIQUE('+u[1].replace(/table\./g,'')+')');
 out+=`CREATE TABLE ${m[2]} (\n${cols.join(',\n')}\n);\n`;}
fs.writeFileSync('tables.sql',out);
const blk=h=>md.split('## '+h)[1].match(/```sql\n([\s\S]*?)```/)[1];
fs.writeFileSync('indexes.sql',blk('Indexes'));fs.writeFileSync('rls.sql',blk('Row-Level Security'));
console.log(Object.keys(names).length,'tables;',(blk('Indexes').match(/^CREATE INDEX/gm)||[]).length,'indexes');
