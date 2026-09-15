# Admin Role Structure & Permissions System

**Date**: September 15, 2026
**Status**: Planning - MVP Design
**Auth Provider**: Supabase Auth + RLS

---

## Role Hierarchy

**Permission Levels**: Developer > Admin > Client

### 1. Client (Customer)
**Purpose**: Submit build sheets and view their own submissions

**Permissions**:
- ✅ View assigned forms only
- ✅ Create new submissions
- ✅ Save drafts
- ✅ Resume drafts
- ✅ Submit completed forms
- ✅ View own submission history
- ✅ Download own submission PDFs
- ✅ View own submission details
- ❌ **Cannot edit submitted forms** (locked after submission)
- ❌ Cannot see other clients' data
- ❌ Cannot see admin/developer activity or edit history
- ❌ Cannot access admin features
- ❌ Cannot access form builder

### 2. Admin (QP Team) - "Super Admin" for MVP
**Purpose**: Manage clients, review submissions, business operations

**Permissions**:
- ✅ All client permissions
- ✅ View all clients
- ✅ Create/edit/deactivate client users
- ✅ Assign forms to clients
- ✅ View all submissions (all clients)
- ✅ Edit client submissions (with audit trail)
- ✅ Download any submission PDF
- ✅ Export submission data (CSV, JSON)
- ✅ View analytics dashboard
- ✅ View audit logs (all user actions)
- ✅ Manage form templates (Phase 2)
- ✅ Configure email notifications (Phase 2)
- ❌ **Cannot access form builder** (developer only)
- ❌ Cannot modify RLS policies (requires database access)
- ❌ Cannot access developer tools or in-progress features

**Note**: Admin is the highest business role. They manage users and submissions but cannot modify forms or system configuration.

### 3. Developer (QP Tech Team) - Highest Permissions
**Purpose**: Build forms, configure system, manage infrastructure, access WIP features

**Permissions**:
- ✅ **All admin permissions** (full business access)
- ✅ **Access form builder** (create/edit/delete forms)
- ✅ **Access WIP features** (in-progress development work)
- ✅ Configure cross-sheet validation
- ✅ Configure auto-calculation formulas
- ✅ Manage form schemas
- ✅ View form version history
- ✅ Rollback forms to previous versions
- ✅ Access developer tools
- ✅ View system logs
- ✅ Configure integrations (SharePoint, Salesforce, etc.)
- ✅ Manage API keys (via Supabase dashboard, not in-app)
- ⚠️ Cannot modify RLS policies (requires direct database access)

**Note**: Developer is the highest role in the system. They have all admin permissions PLUS technical/development permissions.

---

## Database Schema

### Users Table (Extends Supabase Auth)
```sql
-- Supabase auth.users table is managed by Supabase
-- We extend it with a profiles table

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  company_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('client', 'admin', 'developer')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  last_login_at TIMESTAMPTZ
);

-- RLS policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Clients can only see their own profile
CREATE POLICY "Clients can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id OR EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'developer')
  ));

-- Admins and developers can see all profiles
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'developer')
  ));

-- Only admins and developers can create/update profiles
CREATE POLICY "Admins can manage profiles"
  ON profiles FOR ALL
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'developer')
  ));
```

### Form Permissions Table
```sql
-- Tracks which clients have access to which forms
CREATE TABLE form_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  form_id TEXT NOT NULL, -- References form_schemas.form_id
  granted_by UUID REFERENCES auth.users(id),
  granted_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ, -- Optional: time-limited access
  is_active BOOLEAN DEFAULT true,
  UNIQUE(user_id, form_id)
);

-- RLS policies
ALTER TABLE form_permissions ENABLE ROW LEVEL SECURITY;

-- Clients can see their own permissions
CREATE POLICY "Users can view own permissions"
  ON form_permissions FOR SELECT
  USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'developer')
  ));

-- Only admins and developers can manage permissions
CREATE POLICY "Admins can manage permissions"
  ON form_permissions FOR ALL
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'developer')
  ));
```

### Submissions Table (Updated)
```sql
CREATE TABLE submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  form_id TEXT NOT NULL,
  submission_data JSONB NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'submitted', 'reviewed', 'approved', 'rejected')),
  submitted_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  pdf_url TEXT, -- Supabase Storage URL
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS policies
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;

-- Clients can only see their own submissions
CREATE POLICY "Clients can view own submissions"
  ON submissions FOR SELECT
  USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'developer')
  ));

-- Clients can create and update their own drafts
CREATE POLICY "Clients can manage own drafts"
  ON submissions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Clients can update own drafts"
  ON submissions FOR UPDATE
  USING (auth.uid() = user_id AND status = 'draft');

-- Admins can update any submission (for editing capability)
CREATE POLICY "Admins can update submissions"
  ON submissions FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'developer')
  ));
```

### Audit Log Table
```sql
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL, -- 'create', 'update', 'delete', 'login', 'logout', 'grant_permission', etc.
  resource_type TEXT NOT NULL, -- 'submission', 'user', 'form', 'permission', etc.
  resource_id UUID,
  old_data JSONB,
  new_data JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS policies
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Only admins and developers can view audit logs
CREATE POLICY "Admins can view audit logs"
  ON audit_log FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'developer')
  ));

-- Audit log is append-only (no updates or deletes)
-- Inserts are handled by triggers, not direct user action
```

### Submission Versions Table (For Admin Edits)
```sql
CREATE TABLE submission_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  submission_data JSONB NOT NULL,
  edited_by UUID REFERENCES auth.users(id),
  edit_reason TEXT NOT NULL, -- Required when admin edits
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS policies
ALTER TABLE submission_versions ENABLE ROW LEVEL SECURITY;

-- Clients can see versions of their own submissions
CREATE POLICY "Users can view own submission versions"
  ON submission_versions FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM submissions 
    WHERE id = submission_id 
    AND (user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'developer')
    ))
  ));
```

---

## User Management Workflows

### 1. Admin Creates Client User

**UI Flow**:
1. Admin navigates to "Users" page
2. Clicks "Invite Client"
3. Fills out form:
   - Email (required)
   - Full name (required)
   - Company name (optional)
   - Assign forms (multi-select checkboxes)
   - Access expiration (optional)
4. Clicks "Send Invitation"

**Backend Flow**:
```typescript
// 1. Create user in Supabase Auth (sends magic link email)
const { data: authUser, error } = await supabase.auth.admin.createUser({
  email: 'client@example.com',
  email_confirm: false, // Require email confirmation
  user_metadata: {
    full_name: 'John Doe',
    company_name: 'Acme Corp'
  }
});

// 2. Create profile
await supabase.from('profiles').insert({
  id: authUser.user.id,
  email: authUser.user.email,
  full_name: 'John Doe',
  company_name: 'Acme Corp',
  role: 'client',
  created_by: adminUserId
});

// 3. Grant form permissions
await supabase.from('form_permissions').insert(
  selectedForms.map(formId => ({
    user_id: authUser.user.id,
    form_id: formId,
    granted_by: adminUserId
  }))
);

// 4. Log action
await supabase.from('audit_log').insert({
  user_id: adminUserId,
  action: 'create_user',
  resource_type: 'user',
  resource_id: authUser.user.id,
  new_data: { email, full_name, company_name, forms: selectedForms }
});

// 5. Send invitation email (Supabase handles this automatically)
```

**Email Template**:
```
Subject: You've been invited to QP Technologies Build Sheet Portal

Hi [Full Name],

You've been invited to submit build sheets through the QP Technologies portal.

Click the link below to set up your account:
[Magic Link]

Once logged in, you'll have access to the following forms:
- [Form 1 Name]
- [Form 2 Name]

If you have any questions, please contact [Admin Email].

Best regards,
QP Technologies Team
```

### 2. Client First Login

**UI Flow**:
1. Client clicks magic link from email
2. Redirected to portal dashboard
3. Sees list of available forms
4. Sees list of previous submissions (if any)

**Dashboard Layout**:
```
┌─────────────────────────────────────────────────────────┐
│ Welcome, John Doe (Acme Corp)                           │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ Available Forms                                         │
│ ┌─────────────────┐  ┌─────────────────┐              │
│ │ Dicing Sheet    │  │ Assembly Sheet  │              │
│ │                 │  │                 │              │
│ │ [Start New]     │  │ [Start New]     │              │
│ └─────────────────┘  └─────────────────┘              │
│                                                         │
│ Your Submissions                                        │
│ ┌───────────────────────────────────────────────────┐  │
│ │ Date       │ Form          │ Status    │ Actions  │  │
│ ├───────────────────────────────────────────────────┤  │
│ │ 2026-09-10 │ Dicing Sheet  │ Submitted │ [View]   │  │
│ │ 2026-09-08 │ Assembly      │ Draft     │ [Resume] │  │
│ └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### 3. Admin Views All Submissions

**UI Flow**:
1. Admin navigates to "Submissions" page
2. Sees table of all submissions (all clients)
3. Can filter by:
   - Client name/company
   - Form type
   - Status (draft, submitted, reviewed, etc.)
   - Date range
4. Can export filtered results (CSV, JSON, PDF)

**Submissions Table Layout**:
```
┌─────────────────────────────────────────────────────────────────────────┐
│ All Submissions                                    [Export ▼] [Filter] │
├─────────────────────────────────────────────────────────────────────────┤
│ Date       │ Client      │ Company  │ Form     │ Status    │ Actions   │
├─────────────────────────────────────────────────────────────────────────┤
│ 2026-09-10 │ John Doe    │ Acme     │ Dicing   │ Submitted │ [View]    │
│            │             │          │          │           │ [Edit]    │
│            │             │          │          │           │ [PDF]     │
├─────────────────────────────────────────────────────────────────────────┤
│ 2026-09-09 │ Jane Smith  │ TechCo   │ Assembly │ Reviewed  │ [View]    │
│            │             │          │          │           │ [Edit]    │
│            │             │          │          │           │ [PDF]     │
└─────────────────────────────────────────────────────────────────────────┘
```

### 4. Admin Edits Client Submission

**UI Flow**:
1. Admin clicks "Edit" on a submission
2. Sees form pre-filled with submission data
3. Makes changes
4. Required to enter "Edit Reason"
5. Clicks "Save Changes"
6. System creates new version in `submission_versions` table
7. System logs edit in `audit_log` table
8. Optional: Send notification email to client

**Edit Reason Dialog**:
```
┌─────────────────────────────────────────────────┐
│ Edit Submission                                 │
├─────────────────────────────────────────────────┤
│ You are about to edit a client submission.     │
│ Please provide a reason for this edit:         │
│                                                 │
│ ┌─────────────────────────────────────────────┐ │
│ │ [Reason for edit...]                        │ │
│ │                                             │ │
│ │                                             │ │
│ └─────────────────────────────────────────────┘ │
│                                                 │
│ [ ] Notify client of changes                   │
│                                                 │
│ [Cancel]                          [Save Changes]│
└─────────────────────────────────────────────────┘
```

---

## Additional Considerations

### 1. Email Notifications

**MVP (Phase 1)** - Minimal emails only:
- ✅ Client invitation (magic link) - **REQUIRED**
- ✅ Password reset (magic link) - **REQUIRED**
- ❌ Submission received (to admin) - **Deferred to Phase 2**
- ❌ Submission reviewed/approved (to client) - **Deferred to Phase 2**
- ❌ Admin edits submission (to client) - **Deferred to Phase 2**
- ❌ Form access granted (to client) - **Deferred to Phase 2**
- ❌ Form access revoked (to client) - **Deferred to Phase 2**

**Phase 2** - Full email notifications:
- ✅ All MVP emails
- ✅ Submission received (to admin)
- ✅ Submission reviewed/approved (to client)
- ✅ Admin edits submission (optional, to client)
- ✅ Form access granted (to client)
- ✅ Form access revoked (to client)
- ✅ Configurable email templates

**Email Configuration**:
```sql
CREATE TABLE email_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_name TEXT UNIQUE NOT NULL,
  subject TEXT NOT NULL,
  body_html TEXT NOT NULL,
  body_text TEXT NOT NULL,
  variables JSONB, -- List of available variables
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Example templates:
-- 'client_invitation'
-- 'submission_received'
-- 'submission_approved'
-- 'admin_edit_notification'
-- 'form_access_granted'
```

### 2. Client Account Management

**Self-Service Features**:
- ✅ Update own profile (name, company)
- ✅ View assigned forms
- ✅ View submission history
- ✅ Download own PDFs
- ❌ Cannot change own email (requires admin)
- ❌ Cannot request new form access (requires admin)

**Admin Management**:
- ✅ Edit client profile
- ✅ Assign/revoke form access
- ✅ Deactivate account (soft delete)
- ✅ View client activity log
- ✅ Resend invitation email

### 3. Submission Status Workflow

**MVP Status Transitions** (Simplified):
```
draft → submitted
  ↓
[auto-save]
```

**MVP Status Definitions**:
- **draft**: Client is working on it, auto-saved every 30 seconds
- **submitted**: Client clicked "Submit", form is locked

**MVP Status Change Permissions**:
- Client can: draft → submitted
- Client **cannot** change status after submission
- Admin can: edit submitted forms (creates version history)

**Phase 2 Status Workflow** (Enhanced):
```
draft → submitted → reviewed → approved/rejected
  ↓         ↓          ↓
[auto-save] [email]  [email]
```

**Phase 2 Status Definitions**:
- **draft**: Client is working on it, auto-saved
- **submitted**: Client clicked "Submit", admin notified via email
- **reviewed**: Admin has reviewed, may have added notes
- **approved**: Admin approved, client notified via email
- **rejected**: Admin rejected, client notified with reason via email

**Phase 2 Status Change Permissions**:
- Client can: draft → submitted
- Admin can: submitted → reviewed → approved/rejected
- Admin can: approved/rejected → reviewed (reopen)

### 4. Bulk Operations (Admin Only)

**Bulk User Management**:
- ✅ Import users from CSV
- ✅ Bulk assign forms to multiple users
- ✅ Bulk deactivate users
- ✅ Bulk send notification emails

**Bulk Submission Management**:
- ✅ Bulk export submissions (CSV, JSON)
- ✅ Bulk download PDFs (ZIP archive)
- ✅ Bulk status change (e.g., mark all as reviewed)

### 5. Analytics & Reporting (Admin/Developer)

**User Analytics**:
- Total users by role
- Active users (last 30 days)
- User registration trend
- Users by company

**Submission Analytics**:
- Total submissions by form type
- Submissions by status
- Average time to complete
- Submission trend over time
- Most common validation errors
- Completion rate (started vs. submitted)

**Form Analytics**:
- Most used forms
- Forms by client
- Average submission time per form
- Field-level analytics (which fields cause errors)

### 6. Data Retention & Archival

**Retention Policies**:
- Submissions: Retain indefinitely (manufacturing records)
- Drafts: Auto-delete after 90 days of inactivity (configurable)
- Audit logs: Retain for 7 years (compliance)
- Deactivated users: Soft delete, retain data

**Archival**:
- Archive old submissions to cold storage (S3 Glacier)
- Keep recent submissions in hot storage (Supabase)
- Configurable archival threshold (e.g., 2 years)

### 7. Security & Compliance

**Password Policy** (if using password auth):
- Minimum 12 characters
- Require uppercase, lowercase, number, special char
- Password expiration: 90 days (optional)
- Password history: Cannot reuse last 5 passwords

**Session Management**:
- Session timeout: 30 minutes of inactivity
- Absolute session timeout: 8 hours
- Concurrent session limit: 3 devices
- Force logout on password change

**Two-Factor Authentication** (Phase 2):
- Optional for clients
- Required for admins and developers
- TOTP (Google Authenticator, Authy)
- SMS backup codes

**IP Whitelisting** (Optional):
- Restrict admin/developer access to specific IPs
- Configurable per user or globally

**ITAR Compliance** (If Required):
- US-only data residency (Supabase region)
- Access logging for all data views
- Export controls on submission data
- User citizenship verification

### 8. User Deactivation vs. Deletion

**Deactivation** (Soft Delete):
- User cannot log in
- Data retained
- Can be reactivated by admin
- Audit trail preserved

**Deletion** (Hard Delete):
- User account removed
- Personal data anonymized (GDPR compliance)
- Submissions retained but anonymized
- Audit trail shows "deleted user"

**GDPR Right to Erasure**:
- Client can request data deletion
- Admin reviews and approves
- System anonymizes personal data
- Retains submission data for manufacturing records
- Provides data export before deletion

### 9. Multi-Tenancy (Future Consideration)

**If QP wants to white-label for other companies**:
- Add `tenant_id` to all tables
- RLS policies filter by tenant
- Tenant-specific branding
- Tenant-specific form templates
- Tenant-specific email templates

### 10. API Access (Developer Only)

**REST API**:
- API key authentication
- Rate limiting (1000 requests/hour)
- Endpoints for:
  - Create submission
  - Get submission status
  - Download PDF
  - List forms
- Webhook support for integrations

**API Key Management**:
- Generate API keys (developer only)
- Revoke API keys
- API key expiration
- API key scoping (read-only, write, admin)

---

## Implementation Phases

### Phase 1: MVP (Current)
**Focus**: Core role-based access and user management

**Included**:
- ✅ Three roles (client, admin, developer)
- ✅ Form permissions (admin assigns forms to clients)
- ✅ Client invitation flow (magic link)
- ✅ Submission viewing (clients see own, admins see all)
- ✅ PDF download (clients: own, admins: all)
- ✅ Basic audit logging (who did what, when)
- ✅ Admin can edit submissions (with required reason)
- ✅ Submission version history (when admin edits)
- ✅ User deactivation (archive user, retain data)
- ✅ Client dashboard (assigned forms + submission history)
- ✅ Admin dashboard (all users, all submissions)

**Excluded from MVP** (deferred to Phase 2):
- ❌ Email notifications (manual dashboard checking only)
- ❌ Submission approval workflow (no review/approve/reject)
- ❌ Clients cannot see admin edit history
- ❌ Clients cannot edit submitted forms
- ❌ Bulk operations
- ❌ Analytics dashboard

### Phase 2: Enhanced Features
**Focus**: Automation and workflow

**Included**:
- ✅ Email notifications (invitation, submission received, etc.)
- ✅ Submission status workflow (draft → submitted → reviewed → approved/rejected)
- ✅ Bulk operations (import users, bulk assign forms, bulk export)
- ✅ Analytics dashboard (user, submission, form metrics)
- ✅ Version history UI (clients can see edit history)
- ✅ Advanced filtering (submissions by client, form, status, date)
- ✅ Form templates
- ✅ Email template customization

### Phase 3: Enterprise Features
**Focus**: Security and scalability

**Included**:
- ✅ Two-factor authentication (TOTP)
- ✅ IP whitelisting (ITAR compliance)
- ✅ API access (REST API with key auth)
- ✅ Multi-tenancy (white-label for other companies)
- ✅ Advanced analytics (field-level, error tracking)
- ✅ Data archival (cold storage for old submissions)
- ✅ Client self-service (edit submitted forms with admin approval)

---

## Database Migrations

### Migration 1: Core Tables
```sql
-- profiles table
-- form_permissions table
-- submissions table (add reviewed_by, reviewed_at, review_notes)
-- audit_log table
-- submission_versions table
```

### Migration 2: Email Templates
```sql
-- email_templates table
-- notification_preferences table (user preferences)
```

### Migration 3: API Keys
```sql
-- api_keys table (developer only)
-- api_usage_log table (rate limiting)
```

---

## UI Components Needed

### Admin Components
- `UserList.tsx` - List all users
- `UserForm.tsx` - Create/edit user
- `UserInviteDialog.tsx` - Invite new client
- `FormPermissionsEditor.tsx` - Assign forms to user
- `SubmissionList.tsx` - List all submissions
- `SubmissionEditDialog.tsx` - Edit submission with reason
- `AuditLogViewer.tsx` - View audit logs
- `AnalyticsDashboard.tsx` - Charts and metrics

### Client Components
- `ClientDashboard.tsx` - Available forms + submission history
- `SubmissionHistory.tsx` - List own submissions
- `SubmissionViewer.tsx` - View submission details
- `PDFDownloadButton.tsx` - Download PDF

### Shared Components
- `RoleGuard.tsx` - Protect routes by role
- `PermissionGuard.tsx` - Protect actions by permission
- `AuditLogger.tsx` - Log user actions

---

## Testing Requirements

### Unit Tests
- ✅ RLS policies (test each role's access)
- ✅ Permission checks
- ✅ Audit logging
- ✅ Email template rendering

### Integration Tests
- ✅ User invitation flow
- ✅ Form permission assignment
- ✅ Submission editing with versioning
- ✅ Bulk operations

### E2E Tests
- ✅ Admin creates client → Client logs in → Client submits form
- ✅ Admin edits submission → Version created → Audit logged
- ✅ Admin revokes form access → Client cannot access form

---

## Next Steps

1. **Review with client** - Confirm role structure and permissions
2. **Create database migrations** - Implement schema
3. **Implement RLS policies** - Test thoroughly
4. **Build admin UI** - User management, submission management
5. **Build client UI** - Dashboard, submission history
6. **Implement audit logging** - Track all actions
7. **Add email notifications** - Invitation, submission received, etc.
8. **Test thoroughly** - All roles, all permissions, all workflows

---

## Decisions Made

1. **Should clients be able to edit submitted forms?** 
   - ❌ **NO for MVP** - Potential Phase 2-3 feature
   - Once submitted, forms are locked for clients
   - Only admins can edit submitted forms

2. **Should admins be notified immediately on submission or daily digest?**
   - ❌ **Not for MVP** - No automatic notifications
   - Admins check dashboard manually
   - Email notifications deferred to Phase 2

3. **What's the approval workflow?**
   - ❌ **None for MVP** - No approval workflow
   - Submissions go directly from "submitted" to "completed"
   - Manual review workflow deferred to Phase 2

4. **Should clients see admin edit history?**
   - ❌ **NO** - Clients have no visibility into admin/dev roles or edit history
   - Clients only see their own submissions
   - Version history is admin-only feature

5. **What happens to submissions when user is deactivated?**
   - ✅ **Archive the user** - Soft delete with data retention
   - User account marked as inactive
   - Submissions retained and accessible to admins
   - User cannot log in but data preserved

6. **Should there be a "super admin" role?**
   - ✅ **Admin is "super admin" for MVP**
   - Admin has highest business permissions (manage users, edit submissions)
   - Developer has highest technical permissions (form builder, system config)
   - Developer > Admin in permission hierarchy (dev can do everything admin can + more)

7. **IP whitelisting required for ITAR?**
   - ⏸️ **TBD** - Based on compliance requirements
   - Plan for it in architecture
   - Implement if/when ITAR compliance confirmed

8. **Multi-tenancy needed?**
   - ❌ **Not in MVP** - Single tenant (QP Technologies only)
   - Architecture should support future multi-tenancy
   - Add tenant_id to schema but don't implement multi-tenant logic yet
