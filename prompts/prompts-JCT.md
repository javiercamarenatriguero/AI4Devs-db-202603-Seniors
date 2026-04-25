# Meta Prompt: LTI Database Schema Expansion (ERD → SQL → Prisma)

**Version**: 1.0  
**Date**: 2026-04-25  
**Target Audience**: @db-expert subagent  
**Goal**: Transform Mermaid ERD into SQL DDL script and expand Prisma schema with zero-downtime migrations

---

## Mission

Convert the LTI Talent Tracking System from MVP (Candidate + Education/WorkExperience/Resume) to **Enterprise Hiring Platform** by:

1. **Analyzing** the current `backend/prisma/schema.prisma` (MVP schema)
2. **Converting** the provided Mermaid ERD to SQL DDL (CREATE TABLE statements)
3. **Designing** Prisma migrations to expand from MVP → Enterprise schema
4. **Ensuring** zero-downtime migrations (Expand-Contract pattern)
5. **Optimizing** with indexes, constraints, foreign keys

---

## Input: Mermaid ERD

```mermaid
erDiagram
     COMPANY {
         int id PK
         string name
     }
     EMPLOYEE {
         int id PK
         int company_id FK
         string name
         string email
         string role
         boolean is_active
     }
     POSITION {
         int id PK
         int company_id FK
         int interview_flow_id FK
         string title
         text description
         string status
         boolean is_visible
         string location
         text job_description
         text requirements
         text responsibilities
         numeric salary_min
         numeric salary_max
         string employment_type
         text benefits
         text company_description
         date application_deadline
         string contact_info
     }
     INTERVIEW_FLOW {
         int id PK
         string description
     }
     INTERVIEW_STEP {
         int id PK
         int interview_flow_id FK
         int interview_type_id FK
         string name
         int order_index
     }
     INTERVIEW_TYPE {
         int id PK
         string name
         text description
     }
     CANDIDATE {
         int id PK
         string firstName
         string lastName
         string email
         string phone
         string address
     }
     APPLICATION {
         int id PK
         int position_id FK
         int candidate_id FK
         date application_date
         string status
         text notes
     }
     INTERVIEW {
         int id PK
         int application_id FK
         int interview_step_id FK
         int employee_id FK
         date interview_date
         string result
         int score
         text notes
     }

     COMPANY ||--o{ EMPLOYEE : employs
     COMPANY ||--o{ POSITION : offers
     POSITION ||--|| INTERVIEW_FLOW : assigns
     INTERVIEW_FLOW ||--o{ INTERVIEW_STEP : contains
     INTERVIEW_STEP ||--|| INTERVIEW_TYPE : uses
     POSITION ||--o{ APPLICATION : receives
     CANDIDATE ||--o{ APPLICATION : submits
     APPLICATION ||--o{ INTERVIEW : has
     INTERVIEW ||--|| INTERVIEW_STEP : consists_of
     EMPLOYEE ||--o{ INTERVIEW : conducts
```

---

## Current State: MVP Schema

**File**: `backend/prisma/schema.prisma`

**Existing Models** (to preserve):
- `Candidate` (id, firstName, lastName, email, phone, address)
- `Education` (id, institution, title, startDate, endDate, candidateId)
- `WorkExperience` (id, company, position, description, startDate, endDate, candidateId)
- `Resume` (id, filePath, fileType, uploadDate, candidateId)

---

## Deliverables

### 1. SQL DDL Script

Generate `backend/prisma/migrations/[timestamp]_enterprise_schema/migration.sql` containing:

```sql
-- New tables (CREATE TABLE statements)
CREATE TABLE "Company" (...);
CREATE TABLE "Employee" (...);
CREATE TABLE "Position" (...);
CREATE TABLE "InterviewType" (...);
CREATE TABLE "InterviewFlow" (...);
CREATE TABLE "InterviewStep" (...);
CREATE TABLE "Application" (...);
CREATE TABLE "Interview" (...);

-- Indexes (performance optimization)
CREATE INDEX idx_employee_company_id ON "Employee"("companyId");
CREATE INDEX idx_position_company_id ON "Position"("companyId");
-- ... (more indexes per table)

-- Foreign Key Constraints
ALTER TABLE "Employee" ADD CONSTRAINT fk_employee_company FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE;
-- ... (more FKs)
```

**Requirements**:
- ✅ All 8 new tables with correct column types (int, string, text, numeric, date, boolean)
- ✅ Primary keys (auto-increment)
- ✅ Foreign keys with ON DELETE CASCADE where appropriate
- ✅ Unique constraints (e.g., Company.name, Employee(company_id, email))
- ✅ Enums for: EmployeeRole, PositionStatus, ApplicationStatus, InterviewResult, EmploymentType
- ✅ NOT NULL constraints for required fields
- ✅ Default values (e.g., is_active = true, application_date = NOW())
- ✅ Indexes on FK columns and common filters (status, is_visible, company_id, created_at)

---

### 2. Prisma Schema Update

Generate updated `backend/prisma/schema.prisma` with new models:

```prisma
// New Enterprise Models
model Company {
  id        Int       @id @default(autoincrement())
  name      String    @unique @db.VarChar(255)
  employees Employee[]
  positions Position[]
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
}

model Employee {
  id        Int       @id @default(autoincrement())
  companyId Int
  company   Company   @relation(fields: [companyId], references: [id], onDelete: Cascade)
  name      String    @db.VarChar(100)
  email     String    @db.VarChar(255)
  role      EmployeeRole
  isActive  Boolean   @default(true)
  interviews Interview[]
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt

  @@unique([companyId, email])
  @@index([companyId])
}

// ... (continue with all 8 models)
```

**Requirements**:
- ✅ All new models translated from ERD
- ✅ Proper @relation fields for 1:many, 1:1, many:many relationships
- ✅ Index definitions (@@index, @@unique)
- ✅ Enum types (EmployeeRole, PositionStatus, etc.)
- ✅ Preserve existing Candidate/Education/WorkExperience/Resume models unchanged
- ✅ Keep generator and datasource configuration

---

### 3. Migration Strategy Document

**File**: `prompts/MIGRATION-STRATEGY.md`

For each new table, specify:

1. **Table Name & Purpose**
2. **Column Details**: name, type, constraints, defaults
3. **Relationships**: Foreign keys, cascade behavior
4. **Indexes**: Which columns and why
5. **Uniqueness Constraints**: Business rules
6. **Data Population**: Seed data (e.g., default company, interview types)

**Example**:
```markdown
## COMPANY Table

**Purpose**: Root entity for multi-tenancy

**Columns**:
- id: INT PRIMARY KEY AUTO_INCREMENT
- name: VARCHAR(255) NOT NULL UNIQUE
- metadata: JSON (future extensibility)
- created_at: TIMESTAMP DEFAULT NOW()

**Relationships**:
- 1:many with EMPLOYEE (employees of a company)
- 1:many with POSITION (positions offered by a company)

**Indexes**:
- Primary key (id)
- Unique index (name)

**Seed Data**:
INSERT INTO "Company" (name) VALUES ('Default Company');
```

---

## Execution Flow

**Step 1: Analyze Current Schema**
- Read `backend/prisma/schema.prisma`
- Identify existing models (Candidate, Education, WorkExperience, Resume)
- Document current relationships and constraints

**Step 2: Convert Mermaid ERD to SQL DDL**
- Parse Mermaid syntax (entities, attributes, relationships)
- Map entity names → table names (PascalCase)
- Map attributes → columns with proper types (int, varchar, text, numeric, date, boolean)
- Generate CREATE TABLE statements
- Add constraints, defaults, indexes

**Step 3: Design Prisma Models**
- Translate SQL tables → Prisma models
- Define relationships with @relation fields
- Add indexes (@@index, @@unique)
- Define enums (EmployeeRole, PositionStatus, etc.)

**Step 4: Plan Zero-Downtime Migrations**
- For new tables: Safe (no migration needed from MVP)
- For existing POSITION table (expand company_id): Use Expand-Contract
  - Migration 1: Add nullable company_id
  - Backfill job: Populate company_id with default company
  - Migration 2: Add FK + NOT NULL

**Step 5: Generate Migration Files**
- Create `backend/prisma/migrations/[timestamp]_enterprise_schema/migration.sql`
- Include all CREATE TABLE, indexes, and seed data
- Ensure `migration_lock.toml` reflects Prisma version

---

## Quality Checklist

- [ ] All 8 entities from ERD converted to tables
- [ ] All relationships properly modeled (FK constraints)
- [ ] Enums for role, status, result fields
- [ ] Indexes on FK columns and common filters
- [ ] Unique constraints match business rules (e.g., email per company)
- [ ] Defaults for is_active, timestamps, statuses
- [ ] ON DELETE CASCADE for cascade relationships (EMPLOYEE, POSITION, APPLICATION, INTERVIEW)
- [ ] Prisma schema compiles (no TypeScript errors)
- [ ] Migration file is idempotent (safe to re-run)
- [ ] Seed data for INTERVIEW_TYPE (PHONE_SCREEN, TECHNICAL, BEHAVIORAL, etc.)
- [ ] Documentation of migration strategy for existing POSITION table
- [ ] Test data fixtures (company, employee, position, application, interview samples)

---

## Output Files

1. **SQL Migration**: `backend/prisma/migrations/[timestamp]_enterprise_schema/migration.sql`
2. **Updated Prisma Schema**: `backend/prisma/schema.prisma` (with new models)
3. **Migration Documentation**: `prompts/MIGRATION-STRATEGY.md`
4. **Test Fixtures**: `backend/prisma/fixtures/seed.ts` (sample data)

---

## Key Principles

1. **Zero-Downtime**: All migrations safe for production
2. **Backward Compatible**: Existing MVP data preserved
3. **Normalized**: 3FN design, no redundant data
4. **Indexed**: Performance optimized for queries
5. **Tested**: Migration succeeds with Prisma CLI
6. **Documented**: Clear business logic and constraints

---

## Success Criteria

- ✅ `npx prisma migrate dev` succeeds without errors
- ✅ `npx prisma generate` generates Prisma Client
- ✅ All 8 new tables exist in PostgreSQL
- ✅ Foreign key relationships intact
- ✅ Indexes created (verified with `\d+ table_name` in psql)
- ✅ Seed data inserted successfully
- ✅ TypeScript types generated correctly
- ✅ Existing Candidate/Education/WorkExperience/Resume data queryable
