---
name: text-to-sql
description: Convert natural language to optimized PostgreSQL queries with index recommendations. Introspects Prisma schema, generates parameterized SQL with CTEs, and recommends indexes on WHERE/JOIN/ORDER BY columns. Use when translating requirements into queries without hand-writing SQL. Trigger `/text-to-sql <requirement> [schema context]`.
---

# Text-to-SQL Query Generator

## Overview

Convert natural language to optimized PostgreSQL queries. Auto-introspects schema, generates parameterized SQL, recommends indexes.

## Quick Start

With auto-introspection:

```
/text-to-sql "users active in last 30 days with post count"
```

With manual schema:

```
/text-to-sql "users active in last 30 days with post count" "schema: User(id, email, updatedAt), Post(id, userId, createdAt)"
```

## Workflow

### 1. Introspect Schema

If no schema provided, connects to $DATABASE_URL:
- Tables, columns, types, constraints
- Foreign keys, relationships
- Existing indexes

If schema provided, parses Prisma/Drizzle models.

### 2. Parse Requirement

Identifies:
- Main table(s)
- Filter conditions (WHERE)
- Joins needed
- Ordering/grouping
- Aggregations
- Pagination hints

### 3. Draft SQL

Idiomatic PostgreSQL:
- Parameterized queries ($1, $2, ...)
- CTEs (WITH) for readability
- GROUP BY all non-aggregated columns
- DISTINCT ON or window functions if needed

Assumes Prisma naming: "User" not "users" (PascalCase tables).

### 4. Index Recommendations

Based on WHERE/JOIN/ORDER BY/GROUP BY:

```sql
-- Single column
CREATE INDEX idx_users_created_at ON "User"(createdAt DESC);

-- Multi-column (common filter combos)
CREATE INDEX idx_posts_user_id_created_at ON "Post"(userId, createdAt DESC);

-- Special indexes
CREATE INDEX idx_json_field ON "Table" USING GIN(jsonField);  -- for JSONB
CREATE INDEX idx_large_table ON "Table" USING BRIN(created_at);  -- for sequential
```

### 5. EXPLAIN ANALYZE

If DB accessible:
- Runs EXPLAIN (ANALYZE, BUFFERS, VERBOSE)
- Flags sequential scans on large tables
- Suggests desnormalization if join cost > 10%
- Recommends materialized view if result reusable

## Output Example

```sql
-- Indexes (create first):
CREATE INDEX idx_users_updated_at ON "User"(updatedAt DESC);
CREATE INDEX idx_posts_user_id_created_at ON "Post"(userId, createdAt DESC);

-- Main query:
SELECT 
  u.id,
  u.email,
  COUNT(p.id)::int AS post_count
FROM "User" u
LEFT JOIN "Post" p ON p.userId = u.id 
  AND p.createdAt > NOW() - INTERVAL '30 days'
WHERE u.updatedAt > NOW() - INTERVAL '30 days'
GROUP BY u.id, u.email
ORDER BY post_count DESC;
```

## Prisma Schema Integration

Output includes schema snippets for model definitions if needed.

See `references/schema-patterns.md` for common Prisma patterns.
