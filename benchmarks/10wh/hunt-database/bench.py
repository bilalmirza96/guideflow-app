#!/usr/bin/env python3
# usage: bench.py db role label q1,q2.. ; 1 warm + 7 timed runs, EXPLAIN ANALYZE exec time (median, range), buffers, plan nodes
import subprocess,sys,re,statistics as st
db,role,label,want=sys.argv[1:5]
T="md5('h3')::uuid"; U="md5('u3-13')::uuid"; NOW="timestamp '2026-12-24 12:00'"
Q={
'dash_recent':f"SELECT * FROM case_logs WHERE hospital_id={T} AND user_id={U} ORDER BY case_date DESC LIMIT 20",
'dash_counts':f"SELECT defined_category,role,count(*) FROM case_logs WHERE hospital_id={T} AND user_id={U} GROUP BY 1,2",
'dash_epas':f"SELECT c.defined_category,a.intraop_score,a.confirmed_autonomy FROM case_logs c JOIN epa_assessments a ON a.case_log_id=c.id WHERE c.hospital_id={T} AND a.hospital_id={T} AND c.user_id={U}",
'cohort':f"SELECT user_id,defined_category,count(*) FROM case_logs WHERE hospital_id={T} AND pgy_year=3 AND rotation='Trauma' GROUP BY 1,2",
'national':"SELECT hospital_id,defined_category,count(*) FROM case_logs WHERE pgy_year=3 AND rotation='Trauma' GROUP BY 1,2",
'pd_all':f"SELECT user_id,defined_category,count(*) FROM case_logs WHERE hospital_id={T} GROUP BY 1,2",
'expire_all':f"SELECT id FROM epa_requests WHERE status IN ('pending','sent') AND expires_at<{NOW}",
'expire_tenant':f"SELECT id FROM epa_requests WHERE hospital_id={T} AND status IN ('pending','sent') AND expires_at<{NOW}",
'ilike_rare':f"SELECT id,title FROM guidelines WHERE hospital_id={T} AND status='published' AND (title ILIKE '%tranexamic acid%' OR content ILIKE '%tranexamic acid%') ORDER BY updated_at DESC LIMIT 20",
'ilike_title':f"SELECT id,title FROM guidelines WHERE hospital_id={T} AND status='published' AND title ILIKE '%massive transf%' ORDER BY updated_at DESC LIMIT 20",
'fts':f"SELECT id,title FROM guidelines WHERE hospital_id={T} AND status='published' AND search_vector @@ plainto_tsquery('english','tranexamic acid') ORDER BY updated_at DESC LIMIT 20",
'audit_latest':f"SELECT * FROM audit_logs WHERE tenant_id={T} ORDER BY created_at DESC LIMIT 50",
'audit_user':f"SELECT * FROM audit_logs WHERE tenant_id={T} AND user_id={U} ORDER BY created_at DESC LIMIT 50",
'audit_resource':f"SELECT * FROM audit_logs WHERE tenant_id={T} AND resource_type='guideline' AND resource_id=md5('g3-91')::uuid ORDER BY created_at DESC LIMIT 50",
'audit_rare_action':f"SELECT * FROM audit_logs WHERE tenant_id={T} AND action='guideline.delete' ORDER BY created_at DESC LIMIT 50",
'audit_search30d':f"SELECT date_trunc('day',created_at),count(*) FROM audit_logs WHERE tenant_id={T} AND action='guideline.search' AND created_at>={NOW}-interval '30 days' GROUP BY 1",
'oncall_now':f"SELECT * FROM on_call_assignments WHERE hospital_id={T} AND shift_start<={NOW} AND shift_end>{NOW}",
'oncall_now_bounded':f"SELECT * FROM on_call_assignments WHERE hospital_id={T} AND shift_start<={NOW} AND shift_start>{NOW}-interval '48 hours' AND shift_end>{NOW}",
'oncall_service':f"SELECT * FROM on_call_assignments WHERE hospital_id={T} AND service='Service 4' AND shift_start<={NOW} AND shift_end>{NOW}",
'qgenda_one':f"SELECT id FROM on_call_assignments WHERE hospital_id={T} AND qgenda_task_id='T3-700-1-4'",
'assess_by_req':f"SELECT * FROM epa_assessments WHERE hospital_id={T} AND epa_request_id=(SELECT id FROM epa_requests WHERE hospital_id={T} AND status='received' LIMIT 1)",
'assess_tenant':f"SELECT a.confirmed_autonomy,avg(intraop_score) FROM epa_assessments a WHERE hospital_id={T} GROUP BY 1",
'attending_pattern':f"SELECT status,count(*),avg(completed_at-sent_at) FROM epa_requests WHERE hospital_id={T} AND attending_email='u75@h.org' GROUP BY 1",
}
for q in (Q if want=='all' else want.split(',')):
    s="BEGIN; SET LOCAL app.tenant_id='%s';\n"%__import__('uuid').UUID(__import__('hashlib').md5(b'h3').hexdigest())
    s+=(f"EXPLAIN (ANALYZE,BUFFERS) {Q[q]};\n")*8+f"SELECT 'ROWS',count(*) FROM ({Q[q]}) z; COMMIT;"
    r=subprocess.run(['psql','-XqtA','-U',role,'-d',db,'-c',s],capture_output=True,text=True)
    if r.returncode: print(f"{label:14}{db:4}{role:9}{q:19} ERR {r.stderr.strip()[:150]}");continue
    o=r.stdout; t=[float(x) for x in re.findall(r'Execution Time: ([\d.]+)',o)][1:]
    last=o.split('Execution Time')[-2]
    nodes=re.findall(r'(Seq Scan on \w+|Index Only Scan[\w ]* using \w+|Index Scan[\w ]* using \w+|Bitmap Index Scan on \w+)',last)
    b=re.search(r'Buffers: shared hit=(\d+)(?: read=(\d+))?',last)
    print(f"{label:14}{db:4}{role:9}{q:19}{st.median(t):9.3f} ms [{min(t):.3f}-{max(t):.3f}] buf={sum(int(x or 0) for x in b.groups())if b else 0:<7} rows={re.search(r'ROWS.(\d+)',o)[1]:<5}{'; '.join(dict.fromkeys(nodes))}")
