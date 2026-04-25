# Database

## DB Expert Agent

PostgreSQL design, normalization, indexing, security, migrations.

**Docs:** [`./.claude/agents/db-expert.md`](./.claude/agents/db-expert.md)

**Invoke:**
- `@db-schema: [requirements]` — schema design 1FN→3FN/BCNF
- `@db-query: [SQL + context]` — query optimization, EXPLAIN ANALYZE
- `@db-migrate: [schema change]` — zero-downtime Expand-Contract

Stack: Prisma, Vitest, Testcontainers, PostgreSQL 18+
