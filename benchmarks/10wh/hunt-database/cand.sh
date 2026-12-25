#!/bin/bash
# before/after each candidate index, one change at a time. cand.sh db
. @WORK@/hunt-database/env.sh
cd @WORK@/hunt-database; d=$1
for i in $(psql -XqtA -d $d -c "select indexname from pg_indexes where indexname like 'c\_%'");do psql -Xq -d $d -c "drop index $i";done
b(){ timeout 100 python3 bench.py $d "$@"; }
q(){ psql -Xqt -d $d -c "$1"; }
one(){ # label table queries role ddl
 echo "## $1: $5"; b $4 before $3; bash writes.sh $d $2 5000
 q "CREATE $5"; q "VACUUM ANALYZE $2"; q "SELECT '  size '||pg_size_pretty(pg_relation_size('$1'))"
 b $4 after $3; bash writes.sh $d $2 5000; q "DROP INDEX $1"; }
[ $2 = c_cohort ] && one c_cohort case_logs cohort,dash_counts app "INDEX c_cohort ON case_logs(hospital_id,pgy_year,rotation) INCLUDE(user_id,defined_category,role)"
[ $2 = c_natl ] && one c_natl case_logs national postgres "INDEX c_natl ON case_logs(pgy_year,rotation,hospital_id) INCLUDE(user_id,defined_category,role)"
[ $2 = c_expire ] && one c_expire epa_requests expire_all postgres "INDEX c_expire ON epa_requests(expires_at) WHERE status IN ('pending','sent')"
[ $2 = c_req ] && one c_req epa_assessments assess_by_req app "INDEX c_req ON epa_assessments(epa_request_id)"
[ $2 = c_ahosp ] && one c_ahosp epa_assessments assess_tenant app "INDEX c_ahosp ON epa_assessments(hospital_id)"
[ $2 = c_att ] && one c_att epa_requests attending_pattern app "INDEX c_att ON epa_requests(hospital_id,attending_email)"
[ $2 = c_audit ] && one c_audit audit_logs audit_rare_action,audit_search30d app "INDEX c_audit ON audit_logs(tenant_id,action,created_at DESC)"
[ $2 = c_qg ] && one c_qg on_call_assignments qgenda_one app "UNIQUE INDEX c_qg ON on_call_assignments(hospital_id,qgenda_task_id)"
[ $2 = c_end ] && one c_end on_call_assignments oncall_now,oncall_service app "INDEX c_end ON on_call_assignments(hospital_id,shift_end)"
if [ $2 = red ]; then echo "## redundant prefix indexes dropped"; bash writes.sh $d case_logs 5000
q "DROP INDEX idx_case_logs_user"; b app nouser dash_counts,dash_recent; bash writes.sh $d case_logs 5000; q "CREATE INDEX idx_case_logs_user ON case_logs(user_id)"
fi
echo DONE $d $2
