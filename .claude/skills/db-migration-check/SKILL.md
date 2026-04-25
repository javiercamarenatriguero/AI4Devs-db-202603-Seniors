---
name: db-migration-check
description: Validate PostgreSQL migrations for zero-downtime safety using Expand-Contract pattern. Detects blocking DDL operations (locks, table scans), classifies risk (SAFE/RISKY/BLOCKED), and recommends refactored migration steps. Use when reviewing Prisma/SQL migrations before production deploy to ensure zero-downtime compatibility. Trigger `/db-migration-check <migration-file> [--check-only]`.
---

# DB Migration Zero-Downtime Validator

## Overview

Validate PostgreSQL migrations for zero-downtime safety. Detects blocking DDL, classifies by risk, recommends Expand-Contract refactoring.

## Quick Start

Validate migration (check-only):

```
/db-migration-check backend/prisma/migrations/20260425_*.sql
```

Execute after validation:

```
/db-migration-check backend/prisma/migrations/20260425_*.sql --check-only=false
```

## Validation Workflow

### 1. Parse Migration
- Reads SQL file
- Identifies DDL: ALTER TABLE, ADD COLUMN, DROP, RENAME, INDEX, etc.
- Classifies by risk level

### 2. Risk Classification

**BLOCKING** (locks whole table):
- ADD NOT NULL without DEFAULT
- DROP COLUMN
- RENAME COLUMN
- Constraint validation on large tables

**SAFE** (no locks):
- ADD NULL COLUMN
- CREATE INDEX CONCURRENTLY
- CREATE VIEW

**RISKY** (data scan):
- Data backfill (> 30s on prod)
- Large table ALTER (> 10M rows)

### 3. Risk Assessment

Per operation, flags:
- **Table size:** > 10M rows + ADD NOT NULL = BLOCKING
- **Duration:** Migration > 30s on prod = BLOCKING
- **Lock type:** ExclusiveLock (bad) vs ShareLock (better)

### 4. Expand-Contract Refactoring

If blocking detected, recommend:

**Step 1 - EXPAND:**
```sql
ALTER TABLE "User" ADD COLUMN new_field VARCHAR NULL;
```

**Step 2 - BACKFILL:** (separate batch job)
```sql
UPDATE "User" SET new_field = ... WHERE processed = false;
```

**Step 3 - MIGRATE:** (app code change)
Switch reads from old_field → new_field

**Step 4 - CONTRACT:** (separate migration)
```sql
DROP COLUMN old_field;
```

### 5. Output

✅ **SAFE:** No blocking. Deploy as-is.

⚠️ **RISKY:** Blocking ops found. Use expanded steps above.

❌ **BLOCKED:** Impossible without downtime. Show safe alternative.

## Output Example

```
❌ BLOCKED: ADD NOT NULL on "User" table (50M rows)

Recommended migration:

Migration 1: Expand (safe)
- ADD COLUMN email_v2 VARCHAR NULL
- CREATE INDEX idx_users_email_v2 CONCURRENTLY

Migration 2: Backfill (batch job)
- UPDATE "User" SET email_v2 = email WHERE email_v2 IS NULL
- Batch size: 10000, statement_timeout: 5000ms

Migration 3: Migrate reads (app code)
- Switch all reads to email_v2

Migration 4: Contract (separate PR)
- DROP COLUMN email (after app rollout confirmation)
```
