\set ON_ERROR_STOP 1
\timing on
SET session_replication_role=replica; SET synchronous_commit=off; SELECT setseed(0.42);
INSERT INTO hospitals(id,subdomain,name) SELECT md5('h'||h)::uuid,'h'||h,'Hospital '||h FROM generate_series(1,:h) h;
-- 60 residents per tenant (40 active + 20 graduated), 40 attendings, 100 others
INSERT INTO users(id,email,name,role,pgy_year,program_name,hospital_id)
 SELECT md5('u'||h||'-'||u)::uuid,'u'||u||'@h'||h||'.org','User '||u,
  CASE WHEN u<=60 THEN 'resident' WHEN u<=100 THEN 'attending' ELSE 'gme_coordinator' END,
  CASE WHEN u<=40 THEN 1+(u-1)%5 END,'General Surgery',md5('h'||h)::uuid
 FROM generate_series(1,:h) h, generate_series(1,200) u;
-- 200 cases/yr x 40 active residents x 3 yrs = 24,000 per tenant, inserted in date order
CREATE TEMP TABLE c AS SELECT h, d, 1+floor(random()*40)::int r, random() a, random() b, random() e, random() f FROM
 (SELECT 1+floor(random()*:h)::int h, (date '2026-12-24' - floor(1095*(1-n/(24000.0*:h)))::int) d FROM generate_series(1,24000*:h) n) x;
INSERT INTO case_logs(id,case_date,pgy_year,rotation,role,site,attending,patient_type,defined_category,procedure_cpt,operative_autonomy,comments,user_id,hospital_id,created_at)
 SELECT gen_random_uuid(),d,1+(r-1)%5,
  (ARRAY['General Surgery','Trauma','Vascular','Transplant','Colorectal','HPB','Pediatric','Thoracic','Burn','Breast','ICU','Endocrine'])[1+((r*7+(d-date '2020-01-01')/30)%12)],
  (ARRAY['SJ','SJ','SJ','FA','SC','TA'])[1+floor(a*6)::int],'Main OR','Dr Attending '||(1+floor(b*40)::int),'adult',
  'Category '||(1+floor(e*19)::int),'4'||(4000+floor(f*900)::int)||' Laparoscopic procedure description',
  (ARRAY['show_and_tell','active_assistance','passive_help','supervision_only','solo'])[1+floor(f*5)::int],
  CASE WHEN a<.3 THEN repeat('case note ',12) END,
  md5('u'||h||'-'||r)::uuid,md5('h'||h)::uuid,d+interval '18 hours' FROM c;
INSERT INTO epa_requests(id,case_log_id,attending_email,attending_name,magic_token,status,sent_at,completed_at,expires_at,hospital_id,created_at)
 SELECT gen_random_uuid(),id,'u'||(60+split_part(attending,' ',3)::int)||'@h.org',attending,md5(id::text)||md5(random()::text),
  CASE WHEN x<.6 THEN 'received' WHEN case_date>date '2026-12-21' THEN 'sent' ELSE 'expired' END,created_at,
  CASE WHEN x<.6 THEN created_at+random()*interval '70 hours' END,created_at+interval '72 hours',hospital_id,created_at
 FROM (SELECT *,random() x FROM case_logs ORDER BY created_at) c;
-- ~150 requests per 50 tenants newly lapsed since the last cron tick, still 'sent'
UPDATE epa_requests SET status='sent' WHERE id IN (SELECT id FROM epa_requests WHERE status='expired' ORDER BY expires_at DESC LIMIT 3*:h);
INSERT INTO epa_assessments(epa_request_id,case_log_id,preop_score,intraop_score,postop_score,confirmed_autonomy,comments,submitted_by,hospital_id,created_at)
 SELECT id,case_log_id,1+floor(random()*5)::int,1+floor(random()*5)::int,1+floor(random()*5)::int,'passive_help',repeat('good work ',8),
  md5('u1-61')::uuid,hospital_id,completed_at FROM epa_requests WHERE status='received' ORDER BY completed_at;
-- 400 guidelines per tenant, ~12 KB parsed-PDF text each, varied vocabulary
CREATE TEMP TABLE w AS SELECT n, (ARRAY['patient','surgical','protocol','dose','monitor','assess','sepsis','airway','bleeding','transfusion','antibiotic','ventilator','fluid','catheter','wound','consult','trauma','imaging','laboratory','consider'])[1+n%20]||CASE WHEN n>=20 THEN substr(md5(n::text),1,1+n%6) ELSE '' END word FROM generate_series(0,3999) n;
CREATE TEMP TABLE t AS SELECT k,(SELECT string_agg(word,' ' ORDER BY md5(k||'-'||g.i)) FROM (SELECT i,((i*7919+k*104729+(i*i*31)%(k+7))%4000)::int n FROM generate_series(1,1400) i) g JOIN w USING(n)) txt FROM generate_series(1,400) k;
INSERT INTO guidelines(title,content,specialty,status,hospital_id,updated_at)
 SELECT CASE WHEN k%80=0 THEN 'Massive Transfusion Protocol '||k ELSE 'Guideline '||k||' '||split_part(txt,' ',3)||' management' END,
  substr(txt,1+(h*13)%900)||' '||md5(h||'-'||k)||CASE WHEN k%50=0 THEN ' tranexamic acid ' ELSE '' END,
  (ARRAY['General Surgery','Trauma','Vascular','ICU','Pediatric'])[1+k%5],CASE WHEN k%10=0 THEN 'draft' ELSE 'published' END,md5('h'||h)::uuid,
  timestamp '2026-12-24'-random()*interval '3 years' FROM t,generate_series(1,:h) h ORDER BY random();
-- on-call: 15 services x 2 shifts/day, 2 yrs history + 90 days published ahead
INSERT INTO on_call_assignments(provider_name,provider_email,provider_phone,provider_pager,service,shift_start,shift_end,qgenda_task_id,hospital_id,synced_at)
 SELECT 'Dr '||(s*3+d%20),'x@h.org','555-0100','1234','Service '||s,timestamp '2024-12-24 07:00'+d*interval '1 day'+k*interval '12 hours',
  timestamp '2024-12-24 19:00'+d*interval '1 day'+k*interval '12 hours','T'||h||'-'||d||'-'||k||'-'||s,md5('h'||h)::uuid,now()
 FROM generate_series(0,820) d,generate_series(0,1) k,generate_series(1,:h) h,generate_series(1,15) s ORDER BY d,k,h,s;
-- audit: 200k rows per tenant over 66 days (about 15 actions/user/day x 200 users)
INSERT INTO audit_logs(user_id,tenant_id,action,resource_type,resource_id,metadata,ip_address,created_at)
 SELECT md5('u'||h||'-'||u)::uuid,md5('h'||h)::uuid,
  CASE WHEN x<.55 THEN 'guideline.read' WHEN x<.8 THEN 'directory.read' WHEN x<.9 THEN 'caselog.create' WHEN x<.95 THEN 'user.login' WHEN x<.9998 THEN 'guideline.search' ELSE 'guideline.delete' END,
  'guideline',md5('g'||h||'-'||(u*7%400))::uuid,'{"ua":"Mozilla/5.0"}','10.0.0.1',timestamp '2026-10-19'+n*(interval '66 days'/(200000.0*:h))
 FROM (SELECT n,1+floor(random()*:h)::int h,1+floor(random()*200)::int u,random() x FROM generate_series(1,200000*:h) n) q;
