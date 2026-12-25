cd @WORK@/hunt-database; . ./env.sh
for d in h5 h50; do psql -Xq -d $d <<'S'
UPDATE guidelines SET status='published' WHERE title LIKE 'Massive%' OR content LIKE '%tranexamic acid%';
UPDATE epa_requests SET expires_at=timestamp '2026-12-24 11:57' WHERE status='sent' AND expires_at<timestamp '2026-12-24 19:00';
VACUUM ANALYZE guidelines; VACUUM ANALYZE epa_requests;
S
done
L="flock @WORK@/timing.lock timeout 100"
for d in h50 h5; do for c in c_cohort c_natl c_expire c_req c_ahosp c_att c_audit c_qg c_end red; do $L bash cand.sh $d $c; done; $L bash search.sh $d; done; echo ALLDONE
