#!/bin/bash
# guideline search: ILIKE vs trigram vs Phase 2 tsvector+GIN, with and without RLS
. @WORK@/hunt-database/env.sh
cd @WORK@/hunt-database; d=$1
b(){ timeout 100 python3 bench.py $d "$@"; }
b app ILIKE ilike_rare,ilike_title; b postgres ILIKE ilike_rare
psql -Xq -d $d -c "SELECT proname,proleakproof FROM pg_proc WHERE proname IN ('texticlike','ts_match_vq','uuid_eq','texteq','timestamp_le')"
psql -Xq -d $d -c "CREATE EXTENSION pg_trgm" -c "CREATE INDEX c_trgm ON guidelines USING gin(title gin_trgm_ops,content gin_trgm_ops)" -c "VACUUM ANALYZE guidelines" -c "SELECT pg_size_pretty(pg_relation_size('c_trgm')) trgm"
b app +trgm ilike_rare,ilike_title; b postgres +trgm ilike_rare
psql -Xq -d $d -c "SET enable_bitmapscan=on" -c "DROP INDEX c_trgm" -c "ALTER TABLE guidelines ADD search_vector tsvector GENERATED ALWAYS AS (to_tsvector('english', title || ' ' || coalesce(content, ''))) STORED"
b app tsv_noindex fts
psql -Xq -d $d -c "CREATE INDEX idx_guidelines_search ON guidelines USING gin(search_vector)" -c "VACUUM ANALYZE guidelines" -c "SELECT pg_size_pretty(pg_relation_size('idx_guidelines_search')) gin"
b app tsv+GIN fts; b postgres tsv+GIN fts
echo "-- app role, GIN with btree path disabled (can the planner use it at all?)"
psql -XqtA -U app -d $d -c "BEGIN; SET LOCAL enable_seqscan=off; SET LOCAL enable_indexscan=off; SET LOCAL app.tenant_id='$(psql -XqtA -d $d -c "select md5('h3')::uuid")'; EXPLAIN SELECT id FROM guidelines WHERE search_vector @@ plainto_tsquery('english','tranexamic acid'); COMMIT"
echo DONE search $d
