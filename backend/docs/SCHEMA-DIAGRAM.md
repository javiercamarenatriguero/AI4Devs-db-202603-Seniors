# Enterprise Schema Diagram

## Entity Relationship Diagram (Text Format)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         RECRUITMENT SYSTEM SCHEMA                           │
└─────────────────────────────────────────────────────────────────────────────┘

                                   MVP LAYER
                              (Existing Models)
                                   
    ┌──────────────┐
    │  Candidate   │
    ├──────────────┤
    │ id (PK)      │
    │ firstName    │
    │ lastName     │
    │ email (U)    │
    │ phone        │
    │ address      │
    └─────┬────────┘
          │ 1-N
          │
    ┌─────┼────────────────────────────────────┐
    │     │                                    │
    │     ▼ 1-N                           1-N ▼
    ├──────────────────┐     ┌──────────────────┐
    │  Education       │     │ WorkExperience   │
    ├──────────────────┤     ├──────────────────┤
    │ id (PK)          │     │ id (PK)          │
    │ institution      │     │ company          │
    │ title            │     │ position         │
    │ startDate        │     │ description      │
    │ endDate          │     │ startDate        │
    │ candidateId (FK) │     │ endDate          │
    └──────────────────┘     │ candidateId (FK) │
                              └──────────────────┘
                              
    ├──────────────────┐
    │  Resume          │
    ├──────────────────┤
    │ id (PK)          │
    │ filePath         │
    │ fileType         │
    │ uploadDate       │
    │ candidateId (FK) │
    └──────────────────┘


                         ENTERPRISE LAYER (NEW)
                            (8 New Tables)

    ┌────────────────────────────────────────────────────────────────┐
    │  Company                                                       │
    ├────────────────────────────────────────────────────────────────┤
    │ ★ id (PK)                                                      │
    │ name (U)          -- Organization name                         │
    │ createdAt         -- Metadata                                  │
    │ updatedAt         -- Metadata                                  │
    └────────────────────┬──────────────────────────┬────────────────┘
                 1-N     │                          │     1-N
                         │                          │
         ┌───────────────▼──────┐        ┌──────────▼──────────────┐
         │   Employee           │        │   Position             │
         ├──────────────────────┤        ├────────────────────────┤
         │ ★ id (PK)            │        │ ★ id (PK)              │
         │ companyId (FK)       │◄───┐   │ companyId (FK) ────────┤
         │ name                 │    │   │ interviewFlowId (FK, nullable)
         │ email                │    │   │ title                  │
         │ role (ENUM)          │    │   │ description            │
         │ isActive             │    │   │ status (ENUM)          │
         │ createdAt            │    │   │ isVisible              │
         │ updatedAt            │    │   │ location               │
         └──────────┬───────────┘    │   │ jobDescription         │
                    │ 1-N            │   │ requirements           │
                    │                │   │ responsibilities       │
                    │                │   │ salaryMin/Max          │
                    │                │   │ employmentType (ENUM)  │
                    │                │   │ benefits               │
                    │                │   │ companyDescription     │
                    │                │   │ applicationDeadline    │
                    │                │   │ contactInfo            │
                    │                │   │ createdAt/updatedAt    │
                    │                │   └────────┬───────────────┘
                    │                │            │ 1-N
                    │                │            │
                    │                │     ┌──────▼────────────┐
                    │                │     │  Application      │
                    │                │     ├───────────────────┤
                    │                │     │ ★ id (PK)         │
                    │                │     │ positionId (FK)───┤
                    │                │     │ candidateId (FK)──────┐
                    │                │     │ applicationDate   │   │
                    │                │     │ status (ENUM)     │   │
                    │                │     │ notes             │   │
                    │                │     │ createdAt/updatedAt  │
                    │                │     └──────┬────────────┘   │
                    │                │            │ 1-N            │
                    │                │            │                │
                    │                │     ┌──────▼───────────┐    │
                    │                │     │  Interview       │    │
                    │                │     ├──────────────────┤    │
                    │                │     │ ★ id (PK)        │    │
                    │                │     │ applicationId(FK)┤────┤
                    │                │     │ interviewStepId(FK)   │
                    │                │     │ employeeId(FK)   │◄───┤
                    │                │     │ interviewDate    │
                    │                │     │ result (ENUM)    │
                    │                │     │ score            │
                    │                │     │ notes            │
                    │                │     │ createdAt/updatedAt
                    │                │     └──────┬───────────┘
                    │                │            │ N-1
                    │                │            │
                    │                │     ┌──────▼──────────────┐
                    │                │     │  InterviewStep      │
                    │                │     ├────────────────────┤
                    │                │     │ ★ id (PK)          │
                    │                │     │ interviewFlowId(FK)┤──┐
                    │                │     │ interviewTypeId(FK)│──┤
                    │                │     │ name               │  │
                    │                │     │ orderIndex         │  │
                    │                │     └────────────────────┘  │
                    │                │                             │
                    │                │                 1-N          │
                    │                └─────────────────┬────────────┘
                    │                                  │
                    │                          ┌───────▼────────────┐
                    └──────────────────────────┤ InterviewFlow      │
                                               ├────────────────────┤
                                               │ ★ id (PK)         │
                                               │ description       │
                                               │ totalSteps        │
                                               │ createdAt         │
                                               └───────┬───────────┘
                                                       │ 1-N
                                                       │
                                               ┌───────▼────────────┐
                                               │ InterviewType      │
                                               ├────────────────────┤
                                               │ ★ id (PK)         │
                                               │ name (U)          │
                                               │ description       │
                                               │                   │
                                               │ SEEDED DATA:      │
                                               │ - PHONE_SCREEN    │
                                               │ - TECHNICAL       │
                                               │ - BEHAVIORAL      │
                                               │ - FINAL           │
                                               │ - OFFER           │
                                               └───────────────────┘
```

---

## Cardinality Summary

| Relationship | Cardinality | Delete Policy | Notes |
|--------------|-------------|---------------|-------|
| Candidate (1) ←→ (N) Education | 1-N | Candidate CASCADE | MVPModel |
| Candidate (1) ←→ (N) WorkExperience | 1-N | Candidate CASCADE | MVP Model |
| Candidate (1) ←→ (N) Resume | 1-N | Candidate CASCADE | MVP Model |
| Company (1) ←→ (N) Employee | 1-N | Company CASCADE | Org structure |
| Company (1) ←→ (N) Position | 1-N | Company CASCADE | Job ownership |
| Position (1) ←→ (N) Application | 1-N | Position CASCADE | Job tracking |
| Candidate (1) ←→ (N) Application | 1-N | Candidate CASCADE | Resume tracking |
| Application (1) ←→ (N) Interview | 1-N | Application CASCADE | Process tracking |
| InterviewFlow (1) ←→ (N) InterviewStep | 1-N | Flow CASCADE | Workflow template |
| InterviewType (1) ←→ (N) InterviewStep | 1-N | Type RESTRICT | Prevent data loss |
| InterviewStep (1) ←→ (N) Interview | 1-N | Step RESTRICT | Audit trail |
| Employee (1) ←→ (N) Interview | 1-N | Employee RESTRICT | Interviewer history |
| Position (0..1) ←→ (N) Application | 0-N | Position SET NULL | Optional flow |

---

## Data Model Layers

### Layer 1: MVP (Candidate & Profile)
**Scope:** Candidate information and background
**Tables:** Candidate, Education, WorkExperience, Resume
**Purpose:** Store candidate profiles and CV data

```
Candidate (1) ──1-N──> Education
             ──1-N──> WorkExperience
             ──1-N──> Resume
```

### Layer 2: Organization (Company & Staff)
**Scope:** Hiring organization structure
**Tables:** Company, Employee
**Purpose:** Define company context and hiring team

```
Company (1) ──1-N──> Employee (RECRUITER, HR, HIRING_MANAGER)
```

### Layer 3: Job Workflow (Positions & Interview Flow)
**Scope:** Job opening and interview process
**Tables:** Position, InterviewFlow, InterviewStep, InterviewType
**Purpose:** Template and customize hiring workflows

```
Position (1) ──0-1──> InterviewFlow (1) ──1-N──> InterviewStep (N)
                                                        │
                                                        └─> InterviewType
```

### Layer 4: Hiring Process (Application & Interview)
**Scope:** Track individual candidate progress
**Tables:** Application, Interview
**Purpose:** Monitor hiring funnel and interview outcomes

```
Application (1) ──1-N──> Interview
     │                        │
     ├─> Position (1)         └─> InterviewStep (N)
     └─> Candidate (1)            └─> Employee (1)
```

---

## Query Patterns by Layer

### Layer 1: Find Candidate Profile
```sql
SELECT c.*, 
       json_agg(e.*) as educations,
       json_agg(w.*) as experiences,
       json_agg(r.*) as resumes
FROM "Candidate" c
LEFT JOIN "Education" e ON c.id = e."candidateId"
LEFT JOIN "WorkExperience" w ON c.id = w."candidateId"
LEFT JOIN "Resume" r ON c.id = r."candidateId"
WHERE c.id = $1
GROUP BY c.id;
```

### Layer 2: Find Recruiters at Company
```sql
SELECT * FROM "Employee"
WHERE "companyId" = $1 AND "role" = 'RECRUITER' AND "isActive" = true;
```

### Layer 3: Get Interview Flow for Position
```sql
SELECT p.*, 
       f.*, 
       json_agg(s.* ORDER BY s."orderIndex") as steps
FROM "Position" p
LEFT JOIN "InterviewFlow" f ON p."interviewFlowId" = f.id
LEFT JOIN "InterviewStep" s ON f.id = s."interviewFlowId"
WHERE p.id = $1
GROUP BY p.id, f.id;
```

### Layer 4: Get Candidate's Interview Status
```sql
SELECT a.*, 
       json_agg(i.* ORDER BY i."createdAt") as interviews
FROM "Application" a
LEFT JOIN "Interview" i ON a.id = i."applicationId"
WHERE a."candidateId" = $1 AND a."positionId" = $2
GROUP BY a.id;
```

---

## Index Strategy

### By Use Case

**Finding Active Positions:**
```sql
SELECT * FROM "Position"
WHERE "status" = 'OPEN' AND "isVisible" = true
ORDER BY "createdAt" DESC;
```
**Index:** `(status, isVisible)` COMPOSITE

**Searching Applications by Status:**
```sql
SELECT * FROM "Application"
WHERE "status" = 'INTERVIEWING'
ORDER BY "applicationDate" DESC;
```
**Index:** `(status, applicationDate)` COMPOSITE

**Finding Interviews by Interviewer:**
```sql
SELECT * FROM "Interview"
WHERE "employeeId" = $1
ORDER BY "interviewDate" DESC;
```
**Index:** `(employeeId, interviewDate)` COMPOSITE

**Unique Constraints (Prevent Duplicates):**
- Company.name
- Employee(companyId, email)
- InterviewStep(interviewFlowId, orderIndex)
- Application(positionId, candidateId)

---

## Constraints & Validation

### Primary Keys
All tables use SERIAL autoincrement for id: `id SERIAL PRIMARY KEY`

### Unique Constraints
- `Company.name` (prevent duplicate organizations)
- `InterviewType.name` (prevent duplicate stage names)
- `Employee(companyId, email)` (prevent duplicate emails per company)
- `InterviewStep(interviewFlowId, orderIndex)` (prevent duplicate step positions)
- `Application(positionId, candidateId)` (prevent duplicate applications)

### NOT NULL Constraints
- Mandatory fields: companyId, name, email, role (in respective tables)
- Optional fields: nullable dates, descriptions, scores

### Foreign Key Policies
| FK | Delete Policy | Reason |
|----|---------------|--------|
| Employee.companyId → Company | CASCADE | Remove staff when company deleted |
| InterviewStep.interviewFlowId → InterviewFlow | CASCADE | Remove steps when flow deleted |
| Position.companyId → Company | CASCADE | Remove positions when company deleted |
| Position.interviewFlowId → InterviewFlow | SET NULL | Optional flow; keep position orphaned |
| Application.positionId → Position | CASCADE | Cleanup applications when position closed |
| Application.candidateId → Candidate | CASCADE | Cleanup applications when candidate deleted |
| Interview.applicationId → Application | CASCADE | Cleanup interviews when application withdrawn |
| Interview.interviewStepId → InterviewStep | RESTRICT | Prevent deletion of step with interviews |
| Interview.employeeId → Employee | RESTRICT | Preserve interview history |

---

## Growth Considerations

### Horizontal Scaling (More Records)

**Table:** Interview (Expected 10M+ records)
- **Current:** No partitioning
- **At 10M:** Add RANGE partitioning by interviewDate (monthly)
- **Query:** Automatically scans only relevant partitions

**Table:** Application (Expected 1M+ records)
- **Current:** No partitioning
- **At 1M:** Add RANGE partitioning by createdAt (quarterly)

### Vertical Scaling (More Columns)

**Company Table (Future Additions):**
- `website` VARCHAR(255)
- `industry` VARCHAR(100)
- `country` VARCHAR(2)
- `isActive` BOOLEAN

**Position Table (Future Additions):**
- `tags` JSONB for filtering
- `viewCount` INTEGER GENERATED
- `applicationCount` INTEGER GENERATED

**Interview Table (Future Additions):**
- `durationMinutes` INTEGER
- `feedbackJson` JSONB for structured rubrics
- `recordingUrl` VARCHAR(500)

### Denormalization Patterns

If SELECT queries become slow, consider:

1. **Materialized View:** Pre-join Application + Position + Candidate
   ```sql
   CREATE MATERIALIZED VIEW "ApplicationPipeline" AS
   SELECT a.*, p.title, p.status, c.firstName, c.lastName
   FROM "Application" a
   JOIN "Position" p ON a."positionId" = p.id
   JOIN "Candidate" c ON a."candidateId" = c.id;
   
   CREATE INDEX ON "ApplicationPipeline"(status, applicationDate);
   REFRESH MATERIALIZED VIEW CONCURRENTLY "ApplicationPipeline";
   ```

2. **JSONB Aggregate:** Store nested data in Position
   ```sql
   ALTER TABLE "Position" ADD COLUMN "interviewStepsJson" JSONB
   GENERATED ALWAYS AS (
     (SELECT json_agg(row_to_json(s.*) ORDER BY s."orderIndex")
      FROM "InterviewStep" s WHERE s."interviewFlowId" = "interviewFlowId")
   ) STORED;
   ```

---

## Normalization Analysis (3NF/BCNF)

### First Normal Form (1NF)
✅ **Compliant:** All attributes are atomic (no arrays, no nested records in SQL)
- Each column contains scalar values only
- No multi-valued dependencies within cells

### Second Normal Form (2NF)
✅ **Compliant:** No partial dependencies
- All non-key columns depend on the entire primary key
- No subset of a composite key determines a column

### Third Normal Form (3NF)
✅ **Compliant:** No transitive dependencies
- All non-key columns depend only on the primary key
- Example: Position.title depends only on Position.id, not on Company

### Boyce-Codd Normal Form (BCNF)
✅ **Compliant (Mostly):** All determinants are candidate keys
- Exception: `InterviewStep(interviewFlowId, orderIndex)` is UNIQUE but not a PK
  - Accepted trade-off for improved query performance and intuitive design

---

## Security Considerations

### Row-Level Security (RLS) Policies (Future)

```sql
-- Allow recruiters to see only their company's applications
CREATE POLICY recruiter_applications ON "Application"
  FOR SELECT
  USING (
    "positionId" IN (
      SELECT id FROM "Position" p
      WHERE p."companyId" = (
        SELECT "companyId" FROM "Employee"
        WHERE "id" = current_user_id
      )
    )
  );

-- Prevent viewing interview notes without permission
CREATE POLICY interview_privacy ON "Interview"
  FOR SELECT
  USING (
    "employeeId" = current_user_id
    OR EXISTS (SELECT 1 FROM "Employee" WHERE id = current_user_id AND "role" = 'ADMIN')
  );
```

### Audit Trail (Future)

```sql
CREATE TABLE "AuditLog" (
  id SERIAL PRIMARY KEY,
  tableName VARCHAR(50),
  recordId INTEGER,
  action VARCHAR(10), -- INSERT, UPDATE, DELETE
  oldValues JSONB,
  newValues JSONB,
  modifiedBy INTEGER REFERENCES "Employee"(id),
  modifiedAt TIMESTAMP DEFAULT NOW()
);

CREATE TRIGGER "audit_interview" AFTER INSERT OR UPDATE OR DELETE ON "Interview"
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
```

---

## Document References

- **Migration Details:** `MIGRATION-STRATEGY.md`
- **Deployment Guide:** `../SCHEMA_DEPLOYMENT.md`
- **Prisma Schema:** `../schema.prisma`
- **Migration SQL:** `../migrations/20260425142215_enterprise_schema/migration.sql`
- **Seed Data:** `../fixtures/seed.ts`

---

**Diagram Version:** 1.0  
**Last Updated:** 2026-04-25  
**Database:** PostgreSQL 18+  
**Status:** Production-Ready
