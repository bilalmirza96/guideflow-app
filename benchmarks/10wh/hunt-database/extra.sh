. @WORK@/hunt-database/env.sh; cd @WORK@/hunt-database; d=h50
q(){ psql -Xqt -d $d -c "$1"; }
echo "## partial audit index"; bash writes.sh $d audit_logs 5000
q "CREATE INDEX c_ap ON audit_logs(tenant_id,action,created_at DESC) WHERE action NOT IN ('guideline.read','directory.read','caselog.create')"; q "VACUUM ANALYZE audit_logs"; q "SELECT '  size '||pg_size_pretty(pg_relation_size('c_ap'))"
python3 bench.py $d app partial audit_rare_action,audit_search30d; bash writes.sh $d audit_logs 5000; bash writes.sh $d audit_logs 5000; q "DROP INDEX c_ap"; bash writes.sh $d audit_logs 5000
echo "## epa_requests write cost, alternating none/both"
for i in 1 2; do bash writes.sh $d epa_requests 5000; q "CREATE INDEX c_expire ON epa_requests(expires_at) WHERE status IN ('pending','sent')"; q "CREATE INDEX c_att ON epa_requests(hospital_id,attending_email)"; bash writes.sh $d epa_requests 5000; q "DROP INDEX c_expire"; q "DROP INDEX c_att"; done
echo "## upsert without unique key"; psql -d $d -c "EXPLAIN INSERT INTO on_call_assignments(provider_name,service,shift_start,shift_end,hospital_id,qgenda_task_id) VALUES('a','b',now(),now(),md5('h3')::uuid,'T') ON CONFLICT(hospital_id,qgenda_task_id) DO NOTHING"
echo EXTRADONE
