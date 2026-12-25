#!/bin/bash
# writes.sh db table n : median ms (of 7) to INSERT n rows copied from the table with new ids, rolled back
. @WORK@/hunt-database/env.sh
case $2 in
case_logs) S="INSERT INTO case_logs SELECT gen_random_uuid(),case_id,case_date+1,pgy_year,rotation,role,site,attending,patient_type,defined_category,procedure_cpt,operative_autonomy,involved_trauma,comments,source,is_complete,user_id,hospital_id,now() FROM src";;
epa_requests) S="INSERT INTO epa_requests SELECT gen_random_uuid(),case_log_id,attending_email,attending_name,md5(random()::text)||md5(random()::text),'sent',now(),NULL,now()+interval '72 hours',hospital_id,now() FROM src";;
epa_assessments) S="INSERT INTO epa_assessments SELECT gen_random_uuid(),gen_random_uuid(),case_log_id,preop_score,intraop_score,postop_score,confirmed_autonomy,comments,submitted_by,hospital_id,now() FROM src";;
audit_logs) S="INSERT INTO audit_logs SELECT gen_random_uuid(),user_id,tenant_id,action,resource_type,resource_id,metadata,ip_address,now() FROM src";;
on_call_assignments) S="INSERT INTO on_call_assignments SELECT gen_random_uuid(),provider_name,provider_email,provider_phone,provider_pager,service,shift_start+interval '900 days',shift_end+interval '900 days',qgenda_task_id||'n',hospital_id,now() FROM src";;
esac
{ echo "SET session_replication_role=replica; CREATE TEMP TABLE src AS SELECT * FROM $2 TABLESAMPLE SYSTEM(5) REPEATABLE(7) LIMIT $3; ANALYZE src;"
for i in 1 2 3 4 5 6 7 8; do echo "BEGIN; EXPLAIN (ANALYZE) $S; ROLLBACK;"; done; } | psql -XqtA -d $1 | grep 'Execution Time' | tail -n +2 | grep -oE '[0-9.]+' | sort -n | awk -v t=$2 -v n=$3 '{a[NR]=$1}END{printf "  write %s n=%d median %.1f ms [%.1f-%.1f] = %.1f us/row\n",t,n,a[4],a[1],a[NR],a[4]*1000/n}'
