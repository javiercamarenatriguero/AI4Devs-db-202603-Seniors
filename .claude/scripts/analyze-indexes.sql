-- PostgreSQL Index Analysis Tool
-- Ejecuta: psql $DATABASE_URL -f analyze-indexes.sql

\echo '=== INDEX USAGE ANALYSIS ==='
SELECT
  schemaname,
  tablename,
  indexname,
  idx_scan as scans,
  idx_tup_read as tuples_read,
  idx_tup_fetch as tuples_fetched,
  pg_size_pretty(pg_relation_size(indexrelid)) as size,
  CASE
    WHEN idx_scan = 0 THEN 'UNUSED - CANDIDATE FOR DROP'
    WHEN idx_tup_read > 1000000 AND idx_scan > 100 THEN 'HOT - KEEP'
    WHEN idx_tup_read < 1000 THEN 'COLD - CONSIDER DROP'
    ELSE 'WARM - MONITOR'
  END as status
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC NULLS LAST;

\echo '\n=== MISSING INDEXES (Top queries by cost) ==='
SELECT
  query,
  calls,
  total_time,
  mean_time,
  ROUND((total_time / NULLIF(calls, 0))::numeric, 2) as avg_ms
FROM pg_stat_statements
WHERE query NOT LIKE '%pg_stat%'
ORDER BY total_time DESC
LIMIT 10;

\echo '\n=== TABLE BLOAT ==='
SELECT
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as total_size,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=schemaname AND table_name=tablename) as col_count
FROM pg_tables
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
