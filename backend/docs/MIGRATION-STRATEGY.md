# Enterprise Schema Migration Strategy

**Date:** 2026-04-25  
**Target:** PostgreSQL 18+  
**Approach:** Expand-Contract (zero-downtime compatible)  
**Status:** Ready for deployment

---

## Executive Summary

This migration adds 8 new tables to support a complete recruitment and hiring workflow, extending the MVP (Candidate, Education, WorkExperience, Resume) with enterprise hiring capabilities.

**New Tables:**
- Company (organization context)
- Employee (recruiters, HR, hiring managers)
- InterviewType (phone screen, technical, behavioral, final, offer)
- InterviewFlow (configurable workflow chains)
- InterviewStep (ordered interview steps within a flow)
- Position (job openings)
- Application (candidate applications to positions)
- Interview (individual interview records)

---

## Table Specifications

### 1. Company

**Purpose:** Centralized organization data. Recruiters, positions, and employees belong to a company.

**Columns:**
| Column | Type | Constraints | Purpose |
|--------|------|-----------|---------|
| id | SERIAL | PRIMARY KEY | Unique identifier |
| name | VARCHAR(255) | NOT NULL, UNIQUE | Organization name |
| createdAt | TIMESTAMP | DEFAULT NOW() | Record creation time |
| updatedAt | TIMESTAMP | DEFAULT NOW() | Record update time |

**Relationships:**
- 1-N with Employee (owns recruiters/HR)
- 1-N with Position (publishes job openings)

**Indexes:**
- `name` (unique, for lookups)

**Foreign Keys:**
- None (root entity)

**Growth Considerations:**
- Add `website`, `industry`, `country` columns in future iterations
- Add soft-delete (isDeleted BOOLEAN) for audit trails
- Consider partitioning by createdAt if > 10M records

---

### 2. Employee

**Purpose:** Represents internal users (recruiters, HR managers, hiring managers) within a company.

**Columns:**
| Column | Type | Constraints | Purpose |
|--------|------|-----------|---------|
| id | SERIAL | PRIMARY KEY | Unique identifier |
| companyId | INTEGER | NOT NULL, FK | Which company they work for |
| name | VARCHAR(100) | NOT NULL | Full name |
| email | VARCHAR(255) | NOT NULL | Email address |
| role | VARCHAR(50) ENUM | NOT NULL | RECRUITER, HR, ADMIN, HIRING_MANAGER |
| isActive | BOOLEAN | DEFAULT TRUE | Soft enable/disable |
| createdAt | TIMESTAMP | DEFAULT NOW() | Record creation time |
| updatedAt | TIMESTAMP | DEFAULT NOW() | Record update time |

**Relationships:**
- N-1 with Company (belongs to)
- 1-N with Interview (conducts interviews)

**Indexes:**
- `(companyId, email)` UNIQUE (no duplicate emails per company)
- `companyId` (filter by company)
- `role` (query by job function)
- `isActive` (filter active staff)

**Foreign Keys:**
- `companyId` → Company.id (CASCADE delete)

**Query Patterns:**
```sql
-- Find all recruiters at a company
SELECT * FROM "Employee" WHERE "companyId" = $1 AND "role" = 'RECRUITER';

-- Get active HR staff
SELECT * FROM "Employee" WHERE "isActive" = true AND "role" = 'HR';
```

**Growth Considerations:**
- Add `department`, `phone`, `lastLoginAt` for enhanced HR tracking
- Implement soft-delete instead of hard delete for audit compliance

---

### 3. InterviewType

**Purpose:** Catalog of interview stage types used across all workflows.

**Columns:**
| Column | Type | Constraints | Purpose |
|--------|------|-----------|---------|
| id | SERIAL | PRIMARY KEY | Unique identifier |
| name | VARCHAR(100) | NOT NULL, UNIQUE | Type name (PHONE_SCREEN, TECHNICAL, etc.) |
| description | TEXT | Nullable | What this stage evaluates |

**Seeded Data:**
- PHONE_SCREEN: Initial phone screening with recruiter
- TECHNICAL: Technical skills assessment
- BEHAVIORAL: Behavioral and cultural fit interview
- FINAL: Final round with hiring manager
- OFFER: Offer discussion

**Relationships:**
- 1-N with InterviewStep (used in workflows)

**Indexes:**
- `name` (unique, for lookups)

**Foreign Keys:**
- None (lookup table)

**Query Patterns:**
```sql
-- Find all interview types
SELECT * FROM "InterviewType" ORDER BY "name";

-- Get definition of a specific type
SELECT * FROM "InterviewType" WHERE "name" = 'TECHNICAL';
```

---

### 4. InterviewFlow

**Purpose:** Represents a reusable interview process template (e.g., "Engineering Hiring Flow", "Sales Hiring Flow").

**Columns:**
| Column | Type | Constraints | Purpose |
|--------|------|-----------|---------|
| id | SERIAL | PRIMARY KEY | Unique identifier |
| description | VARCHAR(255) | Nullable | Human-readable flow name |
| totalSteps | INTEGER | DEFAULT 0 | Count of steps (auto-computed or manual) |
| createdAt | TIMESTAMP | DEFAULT NOW() | Record creation time |

**Relationships:**
- 1-N with InterviewStep (contains steps)
- 1-N with Position (used by job openings)

**Indexes:**
- None primary (usually queried by id via FK from Position)

**Foreign Keys:**
- None (root entity)

**Seeded Data:**
- "Default Interview Flow" with 4 steps (PHONE_SCREEN, TECHNICAL, BEHAVIORAL, FINAL)

**Query Patterns:**
```sql
-- Get all steps in a flow
SELECT s.* FROM "InterviewStep" s
WHERE s."interviewFlowId" = $1
ORDER BY s."orderIndex";

-- Count positions using this flow
SELECT COUNT(*) FROM "Position" WHERE "interviewFlowId" = $1;
```

**Growth Considerations:**
- Add `isDefault` BOOLEAN to mark recommended flows
- Add `company-scoped flows` by adding companyId FK
- Add version control (flowVersion, createdAt, archivedAt)

---

### 5. InterviewStep

**Purpose:** Defines a single step within an interview workflow, linking an InterviewType to a specific position in the flow.

**Columns:**
| Column | Type | Constraints | Purpose |
|--------|------|-----------|---------|
| id | SERIAL | PRIMARY KEY | Unique identifier |
| interviewFlowId | INTEGER | NOT NULL, FK | Which flow this step belongs to |
| interviewTypeId | INTEGER | NOT NULL, FK | Type of interview (PHONE_SCREEN, etc.) |
| name | VARCHAR(100) | NOT NULL | Step display name |
| orderIndex | INTEGER | NOT NULL | Position in flow (1, 2, 3, 4) |

**Relationships:**
- N-1 with InterviewFlow (belongs to)
- N-1 with InterviewType (is a type of)
- 1-N with Interview (instances of this step)

**Indexes:**
- `(interviewFlowId, orderIndex)` UNIQUE (prevent duplicate positions)
- `interviewFlowId` (query steps in a flow)
- `interviewTypeId` (find all uses of a type)

**Foreign Keys:**
- `interviewFlowId` → InterviewFlow.id (CASCADE delete)
- `interviewTypeId` → InterviewType.id (RESTRICT delete, prevent data loss)

**Query Patterns:**
```sql
-- Get ordered steps for a flow
SELECT s.* FROM "InterviewStep" s
WHERE s."interviewFlowId" = $1
ORDER BY s."orderIndex";

-- Check if this step is the final one
SELECT "orderIndex" FROM "InterviewStep"
WHERE "interviewFlowId" = $1
ORDER BY "orderIndex" DESC LIMIT 1;
```

**Growth Considerations:**
- Add `estimatedDurationMinutes`, `interviewerCount` for scheduling
- Add `requiredCertifications` JSONB for skill validation
- Add `scoringRubric` JSONB for standardized evaluation

---

### 6. Position

**Purpose:** Job openings published by a company, with optional interview flow and salary info.

**Columns:**
| Column | Type | Constraints | Purpose |
|--------|------|-----------|---------|
| id | SERIAL | PRIMARY KEY | Unique identifier |
| companyId | INTEGER | NOT NULL, FK | Which company posted it |
| interviewFlowId | INTEGER | Nullable, FK | Interview process to use (null = undefined) |
| title | VARCHAR(100) | NOT NULL | Job title (e.g., "Senior Engineer") |
| description | TEXT | Nullable | Brief overview |
| status | VARCHAR(50) ENUM | DEFAULT DRAFT | DRAFT, OPEN, CLOSED, ARCHIVED |
| isVisible | BOOLEAN | DEFAULT FALSE | Visible to candidates (true = public) |
| location | VARCHAR(100) | Nullable | Office location or remote |
| jobDescription | TEXT | Nullable | Full job details |
| requirements | TEXT | Nullable | Required skills/experience |
| responsibilities | TEXT | Nullable | Day-to-day duties |
| salaryMin | NUMERIC(12,2) | Nullable | Minimum salary |
| salaryMax | NUMERIC(12,2) | Nullable | Maximum salary |
| employmentType | VARCHAR(50) ENUM | DEFAULT FULL_TIME | FULL_TIME, PART_TIME, CONTRACT |
| benefits | TEXT | Nullable | Compensation details |
| companyDescription | TEXT | Nullable | Company overview for candidates |
| applicationDeadline | DATE | Nullable | Submission cutoff |
| contactInfo | VARCHAR(255) | Nullable | Hiring manager contact |
| createdAt | TIMESTAMP | DEFAULT NOW() | Record creation time |
| updatedAt | TIMESTAMP | DEFAULT NOW() | Record update time |

**Relationships:**
- N-1 with Company (belongs to)
- N-1 with InterviewFlow (uses, optional)
- 1-N with Application (receives applications)

**Indexes:**
- `companyId` (filter by company)
- `interviewFlowId` (find positions using a flow)
- `status` (filter by state)
- `isVisible` (public listings)
- `(status, isVisible)` COMPOSITE (common query: "OPEN and visible")

**Foreign Keys:**
- `companyId` → Company.id (CASCADE delete)
- `interviewFlowId` → InterviewFlow.id (SET NULL on delete, optional)

**Query Patterns:**
```sql
-- Get all public, open positions for a company
SELECT * FROM "Position"
WHERE "companyId" = $1 AND "status" = 'OPEN' AND "isVisible" = true
ORDER BY "createdAt" DESC;

-- Find all positions using a specific interview flow
SELECT * FROM "Position" WHERE "interviewFlowId" = $1;

-- Count applications per position
SELECT "positionId", COUNT(*) as application_count
FROM "Application"
WHERE "positionId" = $1;
```

**Growth Considerations:**
- Add `tags` JSONB for filtering (e.g., ["remote", "startup", "fast-growing"])
- Add `viewCount`, `applicationCount` for analytics (denormalized for speed)
- Add `departmentId` FK for org structure
- Partition by `createdAt` if > 100k positions

---

### 7. Application

**Purpose:** Records a candidate's application to a position, tracks workflow status.

**Columns:**
| Column | Type | Constraints | Purpose |
|--------|------|-----------|---------|
| id | SERIAL | PRIMARY KEY | Unique identifier |
| positionId | INTEGER | NOT NULL, FK | Which position they applied for |
| candidateId | INTEGER | NOT NULL, FK | Which candidate |
| applicationDate | TIMESTAMP | DEFAULT NOW() | When they applied |
| status | VARCHAR(50) ENUM | DEFAULT APPLIED | APPLIED, SCREENING, INTERVIEWING, OFFERED, HIRED, REJECTED |
| notes | TEXT | Nullable | Internal recruiter notes |
| createdAt | TIMESTAMP | DEFAULT NOW() | Record creation time |
| updatedAt | TIMESTAMP | DEFAULT NOW() | Record update time |

**Relationships:**
- N-1 with Position (applies to)
- N-1 with Candidate (submitted by)
- 1-N with Interview (contains interviews)

**Indexes:**
- `(positionId, candidateId)` UNIQUE (prevent duplicate applications)
- `positionId` (find all applications for a position)
- `candidateId` (find all applications by a candidate)
- `status` (filter by stage)
- `applicationDate` (timeline queries)
- `(status, applicationDate)` COMPOSITE (e.g., recent INTERVIEWING candidates)

**Foreign Keys:**
- `positionId` → Position.id (CASCADE delete)
- `candidateId` → Candidate.id (CASCADE delete)

**Query Patterns:**
```sql
-- Get all applications for a position, sorted by date
SELECT a.* FROM "Application" a
WHERE a."positionId" = $1
ORDER BY a."applicationDate" DESC;

-- Find INTERVIEWING applications (in active process)
SELECT a.* FROM "Application" a
WHERE a."status" = 'INTERVIEWING'
ORDER BY a."applicationDate" DESC;

-- Count applications by candidate
SELECT "candidateId", COUNT(*) as app_count
FROM "Application"
GROUP BY "candidateId";

-- Get candidates hired by company
SELECT DISTINCT c.* FROM "Candidate" c
INNER JOIN "Application" a ON c."id" = a."candidateId"
WHERE a."status" = 'HIRED'
AND EXISTS (SELECT 1 FROM "Position" p WHERE p."id" = a."positionId" AND p."companyId" = $1);
```

**Growth Considerations:**
- Add `source` (WEBSITE, LINKEDIN, REFERRAL, AGENT) for recruitment metrics
- Add `resume_id` FK to track which resume version was submitted
- Add `relevanceScore` (0-100) for ML-based matching
- Partition by `createdAt` if > 1M applications

---

### 8. Interview

**Purpose:** Individual interview record within an application's workflow.

**Columns:**
| Column | Type | Constraints | Purpose |
|--------|------|-----------|---------|
| id | SERIAL | PRIMARY KEY | Unique identifier |
| applicationId | INTEGER | NOT NULL, FK | Which application this is part of |
| interviewStepId | INTEGER | NOT NULL, FK | Which stage of the flow (PHONE_SCREEN, etc.) |
| employeeId | INTEGER | NOT NULL, FK | Which employee conducted it |
| interviewDate | TIMESTAMP | Nullable | When the interview occurred |
| result | VARCHAR(50) ENUM | DEFAULT PENDING | PASS, FAIL, PENDING, RESCHEDULE |
| score | INTEGER | Nullable | 0-100 or rubric-based |
| notes | TEXT | Nullable | Interviewer feedback |
| createdAt | TIMESTAMP | DEFAULT NOW() | Record creation time |
| updatedAt | TIMESTAMP | DEFAULT NOW() | Record update time |

**Relationships:**
- N-1 with Application (part of)
- N-1 with InterviewStep (is a type of)
- N-1 with Employee (conducted by)

**Indexes:**
- `applicationId` (get all interviews for an application)
- `interviewStepId` (query step instances)
- `employeeId` (find all interviews by an interviewer)
- `interviewDate` (timeline queries)
- `result` (filter by outcome)

**Foreign Keys:**
- `applicationId` → Application.id (CASCADE delete)
- `interviewStepId` → InterviewStep.id (RESTRICT, prevent accidental orphaning)
- `employeeId` → Employee.id (RESTRICT, preserve history)

**Query Patterns:**
```sql
-- Get all interviews for an application, ordered by step
SELECT i.* FROM "Interview" i
INNER JOIN "InterviewStep" s ON i."interviewStepId" = s."id"
WHERE i."applicationId" = $1
ORDER BY s."orderIndex";

-- Find PASS interviews (candidates who passed this step)
SELECT i.* FROM "Interview" i
WHERE i."result" = 'PASS'
AND i."interviewDate" >= NOW() - INTERVAL '7 days';

-- Get all interviews conducted by an employee
SELECT i.* FROM "Interview" i
WHERE i."employeeId" = $1
ORDER BY i."interviewDate" DESC;

-- Interview feedback for calibration
SELECT 
  i."id",
  i."score",
  i."result",
  i."notes",
  s."name" as step,
  c."firstName", c."lastName"
FROM "Interview" i
INNER JOIN "InterviewStep" s ON i."interviewStepId" = s."id"
INNER JOIN "Application" a ON i."applicationId" = a."id"
INNER JOIN "Candidate" c ON a."candidateId" = c."id"
WHERE i."employeeId" = $1
AND i."interviewDate" >= NOW() - INTERVAL '30 days'
ORDER BY i."interviewDate" DESC;
```

**Growth Considerations:**
- Add `duration_minutes` for scheduling metrics
- Add `feedback_json` JSONB for structured rubric responses
- Add `recording_url` for recorded interviews (security considerations)
- Add `competency_ratings` JSONB for detailed skill assessment
- Partition by `interviewDate` if > 10M interviews

---

## Constraints & Cardinality Summary

| Relationship | From | To | Cardinality | Delete Policy |
|--------------|------|-----|-----------|---------------|
| Employee → Company | Employee | Company | N-1 | CASCADE |
| InterviewStep → InterviewFlow | InterviewStep | InterviewFlow | N-1 | CASCADE |
| InterviewStep → InterviewType | InterviewStep | InterviewType | N-1 | RESTRICT |
| Position → Company | Position | Company | N-1 | CASCADE |
| Position → InterviewFlow | Position | InterviewFlow | N-1 | SET NULL |
| Application → Position | Application | Position | N-1 | CASCADE |
| Application → Candidate | Application | Candidate | N-1 | CASCADE |
| Interview → Application | Interview | Application | N-1 | CASCADE |
| Interview → InterviewStep | Interview | InterviewStep | N-1 | RESTRICT |
| Interview → Employee | Interview | Employee | N-1 | RESTRICT |

---

## Index Strategy

### Coverage by Query Type

**WHERE Filtering:**
- `Employee.role`, `Employee.companyId`, `Employee.isActive`
- `Position.status`, `Position.isVisible`, `Position.companyId`, `Position.interviewFlowId`
- `Application.status`, `Application.applicationDate`, `Application.positionId`, `Application.candidateId`
- `Interview.result`, `Interview.interviewDate`, `Interview.employeeId`

**JOIN Predicates:**
- All FK columns have indexes (auto-created or explicit)
- Composite indexes on hot paths: `(status, isVisible)`, `(status, applicationDate)`, `(companyId, email)`

**ORDER BY:**
- `Application.applicationDate DESC`
- `InterviewStep.orderIndex ASC`
- `Interview.interviewDate DESC`

**UNIQUE Constraints:**
- `Company.name` (no duplicate org names)
- `InterviewType.name` (no duplicate stage types)
- `Employee(companyId, email)` (no duplicate emails per company)
- `InterviewStep(interviewFlowId, orderIndex)` (no duplicate positions in a flow)
- `Application(positionId, candidateId)` (no duplicate applications)

### Optimization Notes

1. **Hot Path 1: Candidate Pipeline**
   ```sql
   SELECT * FROM "Application"
   WHERE "status" IN ('SCREENING', 'INTERVIEWING')
   AND "positionId" = $1
   ORDER BY "applicationDate" DESC;
   ```
   Index: `(positionId, status, applicationDate)` (if slow) or use existing `(status, applicationDate)` + `(positionId)`

2. **Hot Path 2: Interviewer Schedule**
   ```sql
   SELECT * FROM "Interview"
   WHERE "employeeId" = $1
   AND "interviewDate" BETWEEN $2 AND $3
   ORDER BY "interviewDate";
   ```
   Index: `(employeeId, interviewDate)` is implicit from separate indexes

3. **Hot Path 3: Interview Feedback**
   ```sql
   SELECT * FROM "Interview"
   WHERE "interviewStepId" = $1 AND "result" = 'PASS';
   ```
   Index: `(interviewStepId, result)` if needed (consider adding)

---

## Migration Execution (Expand-Contract Pattern)

### Phase 1: Expand (Add Tables)
**Downtime:** None  
**Time:** ~2 seconds (fast DDL)

```bash
npx prisma migrate deploy
```

This executes `20260425142215_enterprise_schema/migration.sql` which:
1. Creates all 8 new tables
2. Adds all indexes
3. Seeds InterviewType, InterviewFlow, InterviewStep

### Phase 2: Backfill (Optional)
If migrating from legacy data, batch-load Company, Employee, and Position data:
```sql
-- Example: migrate existing work from "WorkExperience.company" to new "Position" table
INSERT INTO "Company" ("name") 
SELECT DISTINCT "company" FROM "WorkExperience"
ON CONFLICT ("name") DO NOTHING;
```

### Phase 3: Migrate Reads
Update application code to query new tables, keep old tables readable.

### Phase 4: Contract (Optional)
Only drop old tables after full code cutover. This migration doesn't remove MVP tables (Candidate, Education, WorkExperience, Resume), so no contract phase needed.

---

## Rollback Strategy

To rollback (undo this migration):
```bash
npx prisma migrate resolve --rolled-back 20260425142215_enterprise_schema
npx prisma migrate deploy
```

This will:
1. Mark migration as rolled back in `_prisma_migrations` table
2. Execute any `-- Down` phase (not provided in SQL, would be in separate rollback file)
3. Restore previous schema state

**Safety:** Foreign keys will prevent accidental data loss if dependent records exist.

---

## Testing & Validation

### 1. Schema Validation
```bash
# Ensure migration runs without error
npx prisma migrate dev --name enterprise_schema

# Regenerate Prisma Client
npx prisma generate
```

### 2. Data Integrity Tests
```sql
-- Verify seeded interview types exist
SELECT COUNT(*) FROM "InterviewType" WHERE "name" IN ('PHONE_SCREEN', 'TECHNICAL', 'BEHAVIORAL', 'FINAL', 'OFFER');
-- Expected: 5

-- Verify default flow has correct steps
SELECT COUNT(*) FROM "InterviewStep" 
WHERE "interviewFlowId" = (SELECT "id" FROM "InterviewFlow" WHERE "description" = 'Default Interview Flow');
-- Expected: 4

-- Verify no orphaned foreign keys
SELECT COUNT(*) FROM "InterviewStep" WHERE "interviewFlowId" NOT IN (SELECT "id" FROM "InterviewFlow");
-- Expected: 0
```

### 3. Performance Baseline
```sql
-- Index coverage check
EXPLAIN ANALYZE
SELECT * FROM "Application"
WHERE "positionId" = 1 AND "status" = 'INTERVIEWING'
ORDER BY "applicationDate" DESC;
-- Should show index scan, not sequential scan

EXPLAIN ANALYZE
SELECT * FROM "Employee"
WHERE "companyId" = 1 AND "isActive" = true
ORDER BY "name";
-- Should show index scan on (companyId, isActive)
```

---

## Deployment Checklist

- [ ] Run `npx prisma migrate dev` locally, test against local PostgreSQL 18
- [ ] Run integration tests with seeded data (see Test Fixtures section)
- [ ] Run `npx prisma generate` to update types
- [ ] Execute `ANALYZE` to update statistics post-migration:
  ```sql
  ANALYZE "Company";
  ANALYZE "Employee";
  ANALYZE "InterviewType";
  ANALYZE "InterviewFlow";
  ANALYZE "InterviewStep";
  ANALYZE "Position";
  ANALYZE "Application";
  ANALYZE "Interview";
  ```
- [ ] Verify no performance regression on existing queries (Candidate, Education, WorkExperience, Resume)
- [ ] Deploy migration script to staging
- [ ] Run smoke tests on staging
- [ ] Deploy to production during low-traffic window
- [ ] Monitor slow query logs for unexpected patterns
- [ ] Archive this document in deployment records

---

## Future Enhancements

### Short-term (1-2 sprints)
- Add soft-delete columns (isDeleted, deletedAt) to all tables for audit compliance
- Implement row-level security (RLS) for multi-tenant isolation
- Add activity audit table to track changes to sensitive fields
- Create materialized view for "active positions" (status=OPEN, isVisible=true)

### Medium-term (2-3 sprints)
- Add `Feedback` table linking Interview → Interview for peer feedback
- Implement `OnHold`, `Withdrawn` statuses in Application
- Add `Salary` history tracking (salary bands per company, year)
- Create `InterviewMetrics` materialized view for analytics (pass rates, time-to-hire)

### Long-term (3+ sprints)
- Partition `Interview` table by interviewDate (monthly or quarterly)
- Add AI-powered candidate matching (embeddings column in Application)
- Implement interview recording storage and compliance (video URLs)
- Build real-time interview scheduling service with availability syncing

---

## Questions & Support

For questions about this migration:
1. Check table definitions above
2. Review query examples in each section
3. Run `EXPLAIN ANALYZE` on slow queries
4. Check `pg_stat_user_tables` and `pg_stat_user_indexes` for usage

---

**Document Version:** 1.0  
**Last Updated:** 2026-04-25  
**Author:** DB Expert Agent  
**Status:** Ready for Production Deployment
