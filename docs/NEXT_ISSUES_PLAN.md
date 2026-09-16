# Next Issues: Preparation Plan

**Issues**: #15 (Admin Submission Management) & #16 (Audit Log Viewer)  
**Estimated Time**: 22-30 hours combined  
**Priority**: High

---

## Issue #15: Admin Submission Management

### Overview
Build admin interface for viewing, searching, and managing all form submissions.

### Prerequisites ✅
- ✅ Database: `build_sheets` table exists
- ✅ Database: `submission_versions` table exists
- ✅ Auth: Role-based access working
- ✅ UI: Admin dashboard navigation ready

### Architecture Plan

#### 1. Backend (API Layer)
**Files to Create**:
- `frontend/src/lib/submissions/types.ts` - TypeScript types
- `frontend/src/lib/submissions/submissionService.ts` - Service layer
- `frontend/src/lib/submissions/validation.ts` - Zod schemas
- `frontend/src/pages/api/submissions/index.ts` - List & search
- `frontend/src/pages/api/submissions/[id].ts` - Get, update, delete
- `frontend/src/pages/api/submissions/export.ts` - CSV export
- `frontend/src/pages/api/submissions/bulk.ts` - Bulk actions

**API Endpoints**:
```
GET    /api/submissions              - List all (with pagination, search, filters)
GET    /api/submissions/[id]         - Get single submission
PATCH  /api/submissions/[id]         - Update submission (status, data)
DELETE /api/submissions/[id]         - Delete submission
POST   /api/submissions/bulk         - Bulk status update
GET    /api/submissions/export       - Export to CSV
```

**Query Parameters**:
- `page` - Pagination (default: 1)
- `limit` - Items per page (default: 50)
- `search` - Search across all fields
- `status` - Filter by status (draft, submitted, under_review, approved, rejected)
- `user_id` - Filter by user
- `date_from` - Filter by date range
- `date_to` - Filter by date range

#### 2. Frontend (UI Layer)
**Files to Create**:
- `frontend/src/pages/admin/submissions.astro` - Page wrapper
- `frontend/src/components/admin/SubmissionList.tsx` - Main component
- `frontend/src/components/admin/SubmissionTable.tsx` - Table display
- `frontend/src/components/admin/SubmissionFilters.tsx` - Search & filters
- `frontend/src/components/admin/SubmissionDetails.tsx` - Detail view
- `frontend/src/components/admin/BulkActions.tsx` - Bulk operations
- `frontend/src/components/admin/ExportButton.tsx` - CSV export

**UI Features**:
- Paginated table with sortable columns
- Search bar (searches all fields)
- Status filter dropdown
- Date range picker
- Bulk selection checkboxes
- Bulk status update
- CSV export button
- View/Edit detail modal

#### 3. Testing
**Test Files to Create**:
- `frontend/tests/unit/lib/submissions/submissionService.test.ts`
- `frontend/tests/unit/lib/submissions/validation.test.ts`
- `frontend/tests/unit/components/admin/SubmissionList.test.tsx`
- `frontend/tests/unit/components/admin/SubmissionTable.test.tsx`
- `frontend/tests/unit/components/admin/SubmissionFilters.test.tsx`
- `frontend/tests/integration/api/submissions.integration.test.ts`

**Test Coverage Goals**:
- 100% on service layer
- 100% on validation
- 100% on UI components
- Integration tests for all API endpoints

### Data Model

**Submission Interface**:
```typescript
interface Submission {
  id: string;
  user_id: string;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';
  form_data: Record<string, any>;
  reviewed_by: string | null;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
}
```

**Search/Filter Interface**:
```typescript
interface SubmissionFilters {
  search?: string;
  status?: string[];
  user_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}
```

### Implementation Steps (TDD)

1. **Phase 1: Backend Service** (4-5 hours)
   - Create types and validation schemas
   - Write service layer tests (RED)
   - Implement service layer (GREEN)
   - Refactor for performance (REFACTOR)

2. **Phase 2: API Endpoints** (3-4 hours)
   - Write API integration tests (RED)
   - Implement API routes with validation (GREEN)
   - Add error handling (REFACTOR)

3. **Phase 3: UI Components** (5-6 hours)
   - Write component tests (RED)
   - Implement table, filters, search (GREEN)
   - Add bulk actions and export (GREEN)
   - Polish UI/UX (REFACTOR)

4. **Phase 4: E2E Testing** (2-3 hours)
   - Write E2E tests for critical flows
   - Test with 100+ submissions
   - Performance optimization

---

## Issue #16: Audit Log Viewer

### Overview
Build admin interface for viewing system audit trail with filters and diff viewer.

### Prerequisites ✅
- ✅ Database: `audit_log` table exists
- ✅ Auth: Role-based access working
- ✅ UI: Admin dashboard navigation ready

### Architecture Plan

#### 1. Backend (API Layer)
**Files to Create**:
- `frontend/src/lib/audit/types.ts` - TypeScript types
- `frontend/src/lib/audit/auditService.ts` - Service layer
- `frontend/src/lib/audit/validation.ts` - Zod schemas
- `frontend/src/lib/audit/diffUtils.ts` - Diff calculation
- `frontend/src/pages/api/audit/index.ts` - List with filters
- `frontend/src/pages/api/audit/[id].ts` - Get single entry
- `frontend/src/pages/api/audit/export.ts` - Export to CSV

**API Endpoints**:
```
GET    /api/audit                    - List all (with pagination, filters)
GET    /api/audit/[id]               - Get single audit entry
GET    /api/audit/export             - Export to CSV
```

**Query Parameters**:
- `page` - Pagination (default: 1)
- `limit` - Items per page (default: 50)
- `user_id` - Filter by user
- `action` - Filter by action type (create, update, delete, login, etc.)
- `table_name` - Filter by affected table
- `date_from` - Filter by date range
- `date_to` - Filter by date range

#### 2. Frontend (UI Layer)
**Files to Create**:
- `frontend/src/pages/admin/audit.astro` - Page wrapper
- `frontend/src/components/admin/AuditLog.tsx` - Main component
- `frontend/src/components/admin/AuditTable.tsx` - Table display
- `frontend/src/components/admin/AuditFilters.tsx` - Filters
- `frontend/src/components/admin/AuditDiff.tsx` - Diff viewer
- `frontend/src/components/admin/AuditExport.tsx` - Export button

**UI Features**:
- Paginated table with audit entries
- Filter by user, action, table, date
- Expandable rows showing diff
- Color-coded diff (red = removed, green = added)
- CSV export
- Performance optimization for 10,000+ entries

#### 3. Testing
**Test Files to Create**:
- `frontend/tests/unit/lib/audit/auditService.test.ts`
- `frontend/tests/unit/lib/audit/diffUtils.test.ts`
- `frontend/tests/unit/components/admin/AuditLog.test.tsx`
- `frontend/tests/unit/components/admin/AuditDiff.test.tsx`
- `frontend/tests/integration/api/audit.integration.test.ts`

**Test Coverage Goals**:
- 100% on service layer
- 100% on diff utilities
- 100% on UI components
- Performance tests with 10,000+ entries

### Data Model

**Audit Entry Interface**:
```typescript
interface AuditEntry {
  id: string;
  user_id: string;
  user_email: string;
  action: 'create' | 'update' | 'delete' | 'login' | 'logout';
  table_name: string;
  record_id: string | null;
  old_data: Record<string, any> | null;
  new_data: Record<string, any> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}
```

**Diff Interface**:
```typescript
interface DiffResult {
  field: string;
  oldValue: any;
  newValue: any;
  type: 'added' | 'removed' | 'changed';
}
```

### Implementation Steps (TDD)

1. **Phase 1: Backend Service** (2-3 hours)
   - Create types and validation schemas
   - Write service layer tests (RED)
   - Implement service layer (GREEN)
   - Write diff utility tests (RED)
   - Implement diff calculation (GREEN)

2. **Phase 2: API Endpoints** (2-3 hours)
   - Write API integration tests (RED)
   - Implement API routes (GREEN)
   - Add pagination and filtering (GREEN)

3. **Phase 3: UI Components** (3-4 hours)
   - Write component tests (RED)
   - Implement table and filters (GREEN)
   - Implement diff viewer (GREEN)
   - Add export functionality (GREEN)

4. **Phase 4: Performance** (1-2 hours)
   - Test with 10,000+ entries
   - Optimize queries (indexes, pagination)
   - Add virtual scrolling if needed

---

## Shared Components & Utilities

### Pagination Component
**File**: `frontend/src/components/ui/Pagination.tsx`
```typescript
interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}
```

### CSV Export Utility
**File**: `frontend/src/lib/utils/csvExport.ts`
```typescript
function exportToCSV<T>(data: T[], filename: string): void
```

### Date Range Picker
**File**: `frontend/src/components/ui/DateRangePicker.tsx`
```typescript
interface DateRangePickerProps {
  from: Date | null;
  to: Date | null;
  onChange: (from: Date | null, to: Date | null) => void;
}
```

---

## Database Queries to Prepare

### Submissions
```sql
-- List with filters and pagination
SELECT * FROM build_sheets
WHERE 
  (status = ANY($1) OR $1 IS NULL)
  AND (user_id = $2 OR $2 IS NULL)
  AND (created_at >= $3 OR $3 IS NULL)
  AND (created_at <= $4 OR $4 IS NULL)
  AND (
    form_data::text ILIKE $5 
    OR review_notes ILIKE $5
    OR $5 IS NULL
  )
ORDER BY created_at DESC
LIMIT $6 OFFSET $7;

-- Count for pagination
SELECT COUNT(*) FROM build_sheets WHERE ...;

-- Bulk status update
UPDATE build_sheets
SET status = $1, updated_at = NOW()
WHERE id = ANY($2);
```

### Audit Log
```sql
-- List with filters and pagination
SELECT 
  a.*,
  p.email as user_email
FROM audit_log a
LEFT JOIN profiles p ON a.user_id = p.id
WHERE
  (a.user_id = $1 OR $1 IS NULL)
  AND (a.action = $2 OR $2 IS NULL)
  AND (a.table_name = $3 OR $3 IS NULL)
  AND (a.created_at >= $4 OR $4 IS NULL)
  AND (a.created_at <= $5 OR $5 IS NULL)
ORDER BY a.created_at DESC
LIMIT $6 OFFSET $7;

-- Count for pagination
SELECT COUNT(*) FROM audit_log WHERE ...;
```

---

## Performance Considerations

### Database Indexes
```sql
-- Submissions
CREATE INDEX idx_build_sheets_status ON build_sheets(status);
CREATE INDEX idx_build_sheets_user_id ON build_sheets(user_id);
CREATE INDEX idx_build_sheets_created_at ON build_sheets(created_at);

-- Audit Log
CREATE INDEX idx_audit_log_user_id ON audit_log(user_id);
CREATE INDEX idx_audit_log_action ON audit_log(action);
CREATE INDEX idx_audit_log_table_name ON audit_log(table_name);
CREATE INDEX idx_audit_log_created_at ON audit_log(created_at);
```

### Pagination Strategy
- Default page size: 50 items
- Max page size: 100 items
- Use OFFSET/LIMIT for simplicity
- Consider cursor-based pagination for very large datasets

### Search Optimization
- Use PostgreSQL full-text search for better performance
- Index JSONB columns if searching form_data frequently
- Consider separate search index table for complex searches

---

## Testing Strategy

### Unit Tests
- Service layer: 100% coverage
- Validation: All schemas tested
- Utilities: Diff calculation, CSV export
- Components: All UI components

### Integration Tests
- API endpoints: All routes tested
- Database queries: Test with real data
- Pagination: Test edge cases
- Filters: Test combinations

### E2E Tests
- Search flow: Search → Filter → View → Export
- Bulk actions: Select → Update → Verify
- Audit trail: View → Filter → Diff → Export

### Performance Tests
- 100+ submissions: Load time < 2s
- 10,000+ audit entries: Load time < 3s
- CSV export: 1,000 rows < 5s
- Search: Response time < 1s

---

## Acceptance Criteria Checklist

### Issue #15
- [ ] Admins see all submissions (RLS policy allows admin/developer access)
- [ ] Search works across all fields (form_data, review_notes, user email)
- [ ] CSV export includes all data (all columns, filtered results)
- [ ] Status updates work correctly (draft → submitted → under_review → approved/rejected)
- [ ] Bulk actions handle 100+ items (tested with performance benchmarks)
- [ ] 100% test coverage (unit + integration + E2E)

### Issue #16
- [ ] All audit entries visible to admins (RLS policy allows admin/developer access)
- [ ] Filters work correctly (user, action, table, date range)
- [ ] Diffs show changes clearly (color-coded, field-by-field)
- [ ] Export includes all filtered data (CSV with all columns)
- [ ] Performance handles 10,000+ entries (pagination, indexes)
- [ ] 100% test coverage (unit + integration + E2E)

---

## Estimated Timeline

### Issue #15 (14-18 hours)
- Day 1 (6-8 hours): Backend service + API endpoints
- Day 2 (6-8 hours): UI components + search/filters
- Day 3 (2-2 hours): Bulk actions + CSV export + testing

### Issue #16 (8-12 hours)
- Day 1 (4-6 hours): Backend service + API endpoints + diff utility
- Day 2 (4-6 hours): UI components + filters + diff viewer + testing

### Total: 22-30 hours (3-4 days of focused work)

---

**Ready to start Issue #15 when you are!** 🚀
