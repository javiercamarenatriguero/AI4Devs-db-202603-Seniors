---
name: db-analyze
description: Analyze PostgreSQL index usage, query performance, and table bloat. Detects unused indexes, identifies hot/cold indexes, recommends missing indexes from slow queries, and flags table fragmentation. Use when needing to optimize database performance, identify index candidates for dropping, or audit index effectiveness. Trigger `/db-analyze [optional SQL query]`.
---

# PostgreSQL Index Analyzer

## Overview

Analyze PostgreSQL index usage, query performance, and table bloat. Identifies unused indexes and slow queries for optimization.

## Quick Start

Run `/db-analyze` to analyze full workload:

```
/db-analyze
```

Analyze specific query:

```
/db-analyze "SELECT * FROM users WHERE created_at > NOW() - INTERVAL '30 days'"
```

## Workflow

1. **Index Usage Analysis** - Scans pg_stat_user_indexes:
   - UNUSED: idx_scan = 0 → DROP candidates
   - HOT: idx_tup_read > 1M, idx_scan > 100 → Keep
   - COLD: idx_tup_read < 1K → Consider dropping
   - WARM: Monitor for trends

2. **Missing Indexes** - Top slow queries from pg_stat_statements:
   - Extracts query patterns
   - Recommends CREATE INDEX on WHERE/JOIN/ORDER BY columns
   - Suggests multi-column indexes for common filter combos

3. **Table Bloat Report** - Total size and column count:
   - Identifies oversized tables
   - Flags fragmentation opportunities

4. **Custom Query Analysis** (if provided):
   - Runs EXPLAIN (ANALYZE, BUFFERS, VERBOSE)
   - Recommends index changes based on execution plan
   - Suggests desnormalization if join cost excessive

## Output

Returns actionable SQL:

```sql
-- DROP unused indexes
DROP INDEX idx_name;

-- CREATE missing indexes
CREATE INDEX idx_users_created_at ON "User"(createdAt DESC);
CREATE INDEX idx_posts_user_id_created_at ON "Post"(userId, createdAt DESC);
```

Plus summary of findings and rationale.

## Resources

**Script:** `scripts/analyze-indexes.sql` - PostgreSQL analysis queries (execute via psql)
