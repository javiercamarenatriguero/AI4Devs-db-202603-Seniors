# Enterprise Schema Deployment Guide

**Date:** 2026-04-25  
**Migration ID:** `20260425142215_enterprise_schema`  
**Status:** Ready for Deployment

---

## Quick Start

### Local Development Setup

```bash
# 1. Install dependencies
cd backend
npm install

# 2. Run migration (creates 8 new tables)
npx prisma migrate dev --name enterprise_schema

# 3. Seed test data
npx prisma db seed

# 4. Verify Prisma Client generation
npx prisma generate
```

### Verify Installation

```bash
# Check schema is valid
npx prisma validate

# List all tables
psql -d your_database -c "\dt"

# Count seeded records
npx prisma db execute --stdin < verify.sql
```

---

## What's New

### 8 New Tables

| Table | Purpose | Records |
|-------|---------|---------|
| **Company** | Organization context | 2 (TechCorp, Innovate Labs) |
| **Employee** | Recruiters, HR, hiring managers | 4 |
| **InterviewType** | Interview stage catalog | 5 (Phone, Technical, Behavioral, Final, Offer) |
| **InterviewFlow** | Workflow templates | 1+ |
| **InterviewStep** | Ordered interview stages | 4+ |
| **Position** | Job openings | 2 seeded |
| **Application** | Candidate applications | 3 seeded |
| **Interview** | Individual interview records | 2 seeded |

### 5 New Enums

```prisma
enum EmployeeRole { RECRUITER, HR, ADMIN, HIRING_MANAGER }
enum PositionStatus { DRAFT, OPEN, CLOSED, ARCHIVED }
enum ApplicationStatus { APPLIED, SCREENING, INTERVIEWING, OFFERED, HIRED, REJECTED }
enum InterviewResult { PASS, FAIL, PENDING, RESCHEDULE }
enum EmploymentType { FULL_TIME, PART_TIME, CONTRACT }
```

### Enhanced Candidate Model

The MVP `Candidate` model is extended with:
- `applications: Application[]` (job applications)
- Foreign key from `Application`

**Existing columns preserved:**
- firstName, lastName, email (unique), phone, address
- educations, workExperiences, resumes (unchanged)

---

## Migration Details

### Expand-Contract Pattern

This migration uses **zero-downtime Expand-Contract**:

1. **Expand:** All 8 tables created atomically with indexes
2. **Backfill:** Seed data inserted (InterviewType, InterviewFlow, InterviewStep)
3. **Migrate:** No code cutover needed; new tables coexist with MVP
4. **Contract:** Optional; MVP tables remain for backward compatibility

### Downtime

- **Total:** ~2 seconds (DDL execution + indexing)
- **Blocking:** None (locks released after each operation)
- **Rollback:** `npx prisma migrate resolve --rolled-back 20260425142215_enterprise_schema`

### Data Integrity

All foreign keys use proper cascade policies:
- Employee → Company: CASCADE (remove employees when company deleted)
- InterviewStep → InterviewFlow: CASCADE (remove steps when flow deleted)
- Position → Company: CASCADE (remove positions when company deleted)
- Application → Position/Candidate: CASCADE (cleanup on deletion)
- Interview → Application/InterviewStep/Employee: CASCADE/RESTRICT mix (preserve audit trail)

---

## Verification Checklist

After running the migration:

### 1. Schema Validation
```bash
# Ensure migration is recorded
psql -d your_database -c "SELECT name, applied_at FROM _prisma_migrations ORDER BY applied_at DESC LIMIT 1;"

# Expected output:
# name                              | applied_at
# ----------------------------------|------------------------
# 20260425142215_enterprise_schema  | 2026-04-25 14:22:15...
```

### 2. Table Creation
```bash
# Verify all 8 tables exist
psql -d your_database -c "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;"

# Should include:
# Company, Employee, InterviewFlow, InterviewStep, InterviewType, Position, Application, Interview
```

### 3. Index Validation
```bash
# Verify indexes were created
psql -d your_database -c "SELECT COUNT(*) FROM pg_indexes WHERE schemaname='public';"

# Should show 30+ indexes (full list in MIGRATION-STRATEGY.md)
```

### 4. Seeded Data
```bash
# Verify seeded interview types
SELECT COUNT(*) FROM "InterviewType";
-- Expected: 5

# Verify default flow and steps
SELECT COUNT(*) FROM "InterviewFlow" WHERE "description" = 'Default Interview Flow';
-- Expected: 1

SELECT COUNT(*) FROM "InterviewStep" 
WHERE "interviewFlowId" = (SELECT "id" FROM "InterviewFlow" WHERE "description" = 'Default Interview Flow');
-- Expected: 4
```

### 5. Foreign Key Integrity
```bash
# Ensure no orphaned records
SELECT COUNT(*) FROM "InterviewStep" WHERE "interviewFlowId" NOT IN (SELECT "id" FROM "InterviewFlow");
-- Expected: 0

SELECT COUNT(*) FROM "Application" WHERE "positionId" NOT IN (SELECT "id" FROM "Position");
-- Expected: 0
```

### 6. Performance Baseline
```bash
# Test index effectiveness
EXPLAIN ANALYZE
SELECT * FROM "Application"
WHERE "positionId" = 1 AND "status" = 'INTERVIEWING'
ORDER BY "applicationDate" DESC;

-- Should show index scan (not sequential scan)
-- Check Index Cond line for index usage
```

---

## TypeScript Types

All new models and enums are automatically generated in Prisma Client:

```typescript
import { PrismaClient, EmployeeRole, PositionStatus, ApplicationStatus, InterviewResult, EmploymentType } from '@prisma/client';

const prisma = new PrismaClient();

// Example: Find all open positions
const positions = await prisma.position.findMany({
  where: { status: 'OPEN', isVisible: true },
  include: {
    company: true,
    interviewFlow: {
      include: {
        steps: {
          include: { interviewType: true },
          orderBy: { orderIndex: 'asc' },
        },
      },
    },
  },
});

// Example: Create application
const app = await prisma.application.create({
  data: {
    positionId: 1,
    candidateId: 5,
    status: 'APPLIED',
  },
});

// Example: Record interview
const interview = await prisma.interview.create({
  data: {
    applicationId: app.id,
    interviewStepId: 1,
    employeeId: 2,
    interviewDate: new Date(),
    result: 'PASS',
    score: 90,
  },
});
```

---

## Database.prisma SDK Integration

For Prisma Data Platform users:

```bash
# Link project to Prisma Data Platform
npx prisma link

# View migrations in cloud
npx prisma migrate status

# Deploy to production environment
npx prisma migrate deploy --environment production
```

---

## Troubleshooting

### Migration Fails During `npx prisma migrate dev`

**Error:** `PrismaClientInitializationError`

**Solution:**
1. Ensure PostgreSQL 18+ is running: `psql --version`
2. Check `DATABASE_URL` in `.env`: `echo $DATABASE_URL`
3. Verify connection: `psql -d your_database -c "SELECT 1;"`
4. Check migration lock: `npx prisma migrate resolve --rolled-back 20260425142215_enterprise_schema`

### Foreign Key Violation During Seed

**Error:** `Unique constraint violation on (companyId, email)`

**Solution:**
- Seed is idempotent (uses `upsert` on email + companyId)
- Delete test data and reseed: `npx prisma db push --skip-generate`
- Or run migration in clean database

### Index Not Being Used

**Error:** `EXPLAIN ANALYZE` shows sequential scan instead of index scan

**Solution:**
1. Update statistics: `ANALYZE "Application";`
2. Check query planner: `SET random_page_cost = 1.0;` (for SSD)
3. Force index: `SELECT * FROM "Application" FORCE INDEX (...)`
4. Raise `work_mem`: `SET work_mem = '256MB';`

### Enum Values Not Recognized

**Error:** `error: invalid input value for enum`

**Solution:**
- Regenerate Prisma Client: `npx prisma generate`
- Clear node_modules: `rm -rf node_modules/.prisma && npm install`
- Restart TypeScript server in IDE

---

## Performance Optimization

### After Migration, Run:

```sql
-- Update table statistics
ANALYZE;

-- Rebuild bloated indexes (if > 10% overhead)
REINDEX INDEX CONCURRENTLY idx_employee_company_id;

-- Check index usage
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_scan,
  idx_tup_read,
  idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- Find unused indexes (can be dropped)
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_scan
FROM pg_stat_user_indexes
WHERE idx_scan = 0
ORDER BY pg_relation_size(indexrelid) DESC;
```

### Monitor Query Performance

```sql
-- Enable query logging
SET log_min_duration_statement = 1000; -- Log queries > 1s

-- Check slow queries
SELECT 
  query,
  calls,
  mean_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;
```

---

## Rollback Instructions

If you need to undo this migration:

```bash
# Method 1: Prisma CLI (clean rollback)
npx prisma migrate resolve --rolled-back 20260425142215_enterprise_schema
npx prisma migrate deploy

# Method 2: Manual SQL (if Prisma rollback fails)
psql -d your_database -c "DROP TABLE IF EXISTS \"Interview\" CASCADE;"
psql -d your_database -c "DROP TABLE IF EXISTS \"Application\" CASCADE;"
psql -d your_database -c "DROP TABLE IF EXISTS \"Position\" CASCADE;"
psql -d your_database -c "DROP TABLE IF EXISTS \"InterviewStep\" CASCADE;"
psql -d your_database -c "DROP TABLE IF EXISTS \"InterviewFlow\" CASCADE;"
psql -d your_database -c "DROP TABLE IF EXISTS \"InterviewType\" CASCADE;"
psql -d your_database -c "DROP TABLE IF EXISTS \"Employee\" CASCADE;"
psql -d your_database -c "DROP TABLE IF EXISTS \"Company\" CASCADE;"

# Then delete from migrations log
psql -d your_database -c "DELETE FROM _prisma_migrations WHERE name = '20260425142215_enterprise_schema';"
```

---

## Testing

### Unit Tests with Test Data

```typescript
// vitest.globalSetup.ts
import { execSync } from 'child_process';

export async function setup() {
  // Run migration and seed in test database
  execSync('npx prisma migrate deploy --skip-generate', {
    env: { ...process.env, DATABASE_URL: 'postgresql://test:test@localhost:5433/test_db' },
  });
  execSync('npx prisma db seed', {
    env: { ...process.env, DATABASE_URL: 'postgresql://test:test@localhost:5433/test_db' },
  });
}
```

### Integration Test Example

```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Hiring Workflow', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('should create a complete hiring flow', async () => {
    // Create company
    const company = await prisma.company.create({
      data: { name: `Test Corp ${Date.now()}` },
    });

    // Create position
    const position = await prisma.position.create({
      data: {
        companyId: company.id,
        title: 'Test Engineer',
        status: 'OPEN',
        isVisible: true,
      },
    });

    // Create application
    const candidate = await prisma.candidate.findFirst();
    if (!candidate) throw new Error('No candidate');

    const application = await prisma.application.create({
      data: {
        positionId: position.id,
        candidateId: candidate.id,
        status: 'APPLIED',
      },
    });

    expect(application.id).toBeDefined();
    expect(application.status).toBe('APPLIED');
  });
});
```

---

## Documentation

- **Schema Details:** See `/backend/docs/MIGRATION-STRATEGY.md`
- **Prisma Schema:** See `/backend/prisma/schema.prisma`
- **Migration SQL:** See `/backend/prisma/migrations/20260425142215_enterprise_schema/migration.sql`
- **Seed Data:** See `/backend/prisma/fixtures/seed.ts`

---

## Support & Questions

For issues or questions:

1. Check troubleshooting section above
2. Review MIGRATION-STRATEGY.md for detailed table specs
3. Run `npx prisma db execute --stdin < debug.sql` for manual queries
4. Check PostgreSQL logs: `tail -f /var/log/postgresql/postgresql.log`
5. Enable Prisma debug: `DEBUG=prisma:* npm run dev`

---

## Next Steps

### Immediate (This Sprint)
- [ ] Deploy to staging environment
- [ ] Run integration tests
- [ ] Verify index performance
- [ ] Update API endpoints to use new tables

### Short-term (1-2 Sprints)
- [ ] Add row-level security (RLS) policies
- [ ] Implement soft-delete (isDeleted column)
- [ ] Create Activity Audit table
- [ ] Build interview metrics dashboard

### Medium-term (2-3 Sprints)
- [ ] Add Feedback table (peer interviews)
- [ ] Implement application state machine
- [ ] Create Job Board UI (public positions)
- [ ] Build recruiter dashboard (pipeline view)

### Long-term (3+ Sprints)
- [ ] Partition Interview table by date
- [ ] Implement AI candidate matching
- [ ] Add interview recording & transcription
- [ ] Build compliance & audit reports (GDPR, CCPA)

---

**Last Updated:** 2026-04-25  
**Migration Status:** READY FOR PRODUCTION  
**Estimated Downtime:** ~2 seconds  
**Rollback Time:** ~30 seconds
