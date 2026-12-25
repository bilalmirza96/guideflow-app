. @WORK@/hunt-database/env.sh
T=$(psql -XqtA -d h50 -c "select md5('h3')::uuid")
psql -Xq -d h50 -c "CREATE OR REPLACE FUNCTION search_guidelines(q text) RETURNS TABLE(id uuid,title varchar) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS \$\$ SELECT id,title FROM guidelines WHERE hospital_id=current_setting('app.tenant_id')::uuid AND status='published' AND search_vector @@ plainto_tsquery('english',q) ORDER BY updated_at DESC LIMIT 20 \$\$"
psql -XqtA -U app -d h50 -c "BEGIN; SET LOCAL app.tenant_id='$T'; $(for i in 1 2 3 4 5 6 7 8; do echo "EXPLAIN ANALYZE SELECT * FROM search_guidelines('tranexamic acid');"; done) SELECT count(*) FROM search_guidelines('tranexamic acid'); COMMIT" | grep -E 'Execution|^[0-9]'
