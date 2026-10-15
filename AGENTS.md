# QP Build Sheet Portal - Project Rules

Canonical rules for every coding agent on this repo. Tool-specific files
(`CLAUDE.md`, and Cursor / Gemini adapters) only point here. If a rule
changes, change it here.

## 1. Project brain first (`brain`)

- Before exploring the repo to answer "how does X work / what calls Y / where
  does Z live", use the **branch brain**, not bulk file reads.
  1. Read `brain/PACK.md` (always-warm pack; SessionStart injects it). The pack
     folds `CONTEXT.md` (when present) and `docs/agents/domain.md`.
  2. Query via the facade: `bash scripts/brain query "<q>"`,
     `path A B`, `explain X`, `affected X`, `status`.
     Open only the files the graph points to (`source_location`).
  3. Graph stale or missing: `bash scripts/brain refresh` (updates graphify,
     regenerates `brain/PACK.md`, syncs `brain/Project.canvas`).
  4. After a substantial change, `brain refresh` before handing off.
- **Miss then learn:** if `brain` returns nothing useful, say so and do **one**
  targeted Grep/Glob/Read for that question, then
  `bash scripts/brain record "<q>" "<findings>" --outcome useful|dead_end`
  and `brain refresh` on this branch so the next ask hits the graph. Do not
  re-grep something already recorded. Resync only when stale or after
  substantial edits - not routine re-searching.
- Implementation under the facade is graphify (`graphify-out/graph.json`,
  gitignored). Prefer `brain *` over raw `graphify *` for the happy path.
- Never commit `graphify-out/`. Do commit `brain/PACK.md` and
  `brain/Project.canvas`. Never feed `.env` or credentials into the graph.
  Scope: skip `node_modules`, `dist`, `.astro`, build outputs. **Never index
  the brain into itself:** `.graphifyignore` excludes `brain/`, `*.canvas`,
  `graphify-out/`, `.obsidian/`, and `docs/brain.md` so pack/canvas/Obsidian
  notes do not become graph nodes. Vault = repo root; see `docs/brain.md`.
- App package manager stays **bun**. Graphify is a separate pip/uv CLI
  (`pip install graphifyy`); do not add npm lockfiles for brain tooling.

## Stack Requirements

### Package Manager
- **ALWAYS use `bun` or `bunx`** - never npm or npx unless absolutely required for core functionality
- All dependency installations via `bun add`
- All script execution via `bun run` or `bunx`

### Core Stack
- **Frontend**: Astro with Server Islands
- **UI Components**: shadcn/ui (Radix + Tailwind)
- **Styling**: Tailwind CSS
- **Hosting**: Cloudflare Pages
- **Database**: Supabase (PostgreSQL)
- **Validation**: Zod schemas for all form inputs
- **Auth**: Supabase Auth (magic link / passwordless)
- **Email**: Supabase SMTP or Edge Functions
- **PDF Generation**: Server-side rendering to PDF

### Architecture Patterns
- Each form must be an Astro Server Island
- Every form field must be a reusable component
- All form state must be saveable as drafts
- Conditional logic must be declarative and testable
- Row Level Security (RLS) enforced on all Supabase tables
- **Never put database ids in page URLs.** No Supabase row ids (UUIDs) or other
  internal keys in any URL a user sees or shares. Pages are routed by
  human-readable slugs, e.g. `/forms/<form-slug>` and
  `/dev/forms/<form-slug>/edit`. A slug is generated from the name at creation
  (`src/lib/forms/slug.ts`), is unique, and does not change on rename, so links
  stay valid. Who may open a slug URL is decided by the signed-in user's access,
  not by the URL. Old id URLs must redirect to the slug URL. Internal `/api/*`
  routes may keep using ids (never shown to users).

## Code Style

### Typography & Formatting
- **No emojis** anywhere in code, comments, or documentation
- **No em-dashes** (not even `--` substitutes)
- Use simple hyphens or restructure sentences
- Professional, technical tone throughout

### File Size & Structure
- **Maximum 100 lines per file** (target, not hard limit)
- Keep files focused on single responsibility
- Split large components into smaller sub-components
- Extract utilities and helpers into separate files
- Backend features: one function per file when practical
- Prefer many small files over few large files
- Improves readability, testability, and maintainability

### Database
- Postgres 15 with row-level security on every table
- JSONB for flexible form data storage
- Audit triggers on build_sheets and submissions tables
- Foreign keys with proper cascade rules

### Validation
- Zod schemas mirror database constraints
- Client-side validation for UX
- Server-side validation always enforced
- Type safety from schema to database

### Forms
- Multi-step forms with progress persistence
- Conditional field rendering based on prior answers
- Validation prevents contradictory submissions
- Draft autosave every N seconds

## Security Requirements

### Authentication & Authorization
- **Supabase Auth** with magic link (passwordless)
- **Row Level Security (RLS)** on all tables using customer_id
- JWT tokens for API authentication
- Session timeout and refresh handling
- No service keys exposed to client (use anon key only)
- Server-side validation of all auth tokens

### Secrets Management
- **Never commit secrets** to repository
- Environment variables for all sensitive data
- `.env` files in `.gitignore`
- Cloudflare Pages environment variables for production
- Supabase project URL and anon key (public, safe to expose)
- Supabase service role key (server-side only, never in client code)

### CI/CD Secret Detection
- **GitHub Secret Scanning** enabled (automatic, free)
- **Push protection** enabled to block commits with secrets
- Automated scanning on every push and PR
- Alerts created for detected secrets
- Secret rotation procedures documented
- No third-party tools required (GitHub built-in)

### Secret Rotation & Incident Response
- Document secret rotation procedures
- Incident response plan for leaked secrets
- Automated alerts for secret exposure
- Revoke and rotate immediately if leaked

### Data Security
- **HTTPS only** (enforced by Cloudflare)
- **CORS policies** restrict API access
- **CSP headers** prevent XSS attacks
- **Input sanitization** on all user inputs
- **SQL injection prevention** via Supabase parameterized queries
- **XSS prevention** via framework escaping (Astro, React)
- **CSRF protection** via SameSite cookies and token validation

### ITAR Compliance
- **Confidential fields**: a form builder field can be marked "Confidential
  (ITAR controlled)" (`FormField.confidential`). Its values, and files uploaded
  to it, are encrypted on the server (AES-256-GCM, `src/lib/confidential/`)
  before they reach Supabase, so the database, storage, backups and logs only
  hold ciphertext. The key is `CONFIDENTIAL_DATA_KEY` (server-only env var,
  never stored in Supabase). Saving a controlled form fails closed without it.
- **Controlled submissions** (`build_sheets.itar_controlled`) are visible only
  to their submitter and to admin-verified US persons
  (`profiles.us_person_verified`), in RLS and in every API route. Nobody else
  can tell they exist (404). The flag can never be switched off.
- **US person verification** is set by an admin through
  `POST /api/users/:id/us-person` (never their own account, audited). A
  database trigger refuses the change from any direct Supabase call.
- **Marking**: controlled forms and submissions show the export-control
  marking. The wording is admin-editable at `/admin/settings`
  (`app_settings.itar_marking`); the standard wording is the fallback.
- **Access logging**: every read or file download of a controlled submission
  is written to `audit_log` as a `VIEW`. The audit log never shows
  confidential values, only that they changed.
- **Never** put confidential values in URLs, logs, error messages, emails,
  Sentry events or list views. List endpoints redact them; only the detail
  view decrypts.
- **Still open**: hosting. Hosted Supabase is not ITAR-attested; the options
  are self-hosting on AWS GovCloud / Azure Government, or relying on the
  encryption (22 CFR 120.54(a)(5)) with the key held by US persons in a
  FIPS-validated KMS. Data residency is pending the customer's decision.

### Audit Logging
- Log all authentication events
- Log all data modifications (who, when, what)
- Log all failed authorization attempts
- Retain logs for compliance period (TBD)
- Immutable audit trail (append-only table)

## Project Scope - Phase 1

### Deliverables (Updated Sept 14, 2026)
1. Customer authentication (magic link)
2. **ONE unified build sheet form** with 5 service types:
   - Back grinding
   - Dicing
   - 3 assembly types
   - OCPP/OMPP
3. Service type selection (checkbox-based, only selected sheets appear)
4. Complex conditional logic:
   - Cross-sheet validation (e.g., die thickness consistency)
   - Auto-calculation (e.g., X index + street width + final dimension)
   - Branch logic (e.g., package supplier determines question flow)
   - Unit standardization (number + dropdown to prevent mixed-unit errors)
5. Draft autosave and resume capability
6. Submission history per customer
7. PDF export of each submission
8. Email notifications to QP team
9. Structured data storage in Supabase
10. Audit logging (who, when, what changed)
11. QP team internal access (review, troubleshoot, edit submissions)
12. Confidential (ITAR controlled) fields: encrypted, US persons only, marked

### Out of Scope (Phase 2 - December Target)
- Salesforce OR Interatio integration (decision pending)
- SharePoint integration (dropped from Phase 1 on Sept 25, 2026)
- Substrate design and development (no build sheet exists)
- Advanced routing/workflow automation

### Key Changes from Original Scope
- **CHANGED**: 4 separate forms → 1 unified form with 5 service types
- **ADDED**: Cross-sheet validation engine
- **ADDED**: Auto-calculation engine
- **ADDED**: Unit standardization (number + dropdown)
- **ADDED**: QP team editing capability
- **REMOVED**: $5k charge for additional forms (now 1 form)

## Design System - shadcn/ui

### Component Library
- **shadcn/ui** for all UI components
- Radix UI primitives (accessible, unstyled)
- Tailwind CSS for styling
- Components copied into project (not npm dependency)
- **Use shadcn defaults** for colors, typography, spacing
- Custom theming deferred until design requirements finalized

### Component Philosophy
- Use shadcn components as base (built on Radix UI for accessibility)
- Customize via Tailwind config and CSS variables
- **Maintain and enhance accessibility** from Radix primitives
- **WCAG 2.1 Level AA compliance** on all components
- **Proper ARIA attributes** on all interactive elements
- **Keyboard navigation** fully supported (Tab, Enter, Escape, Arrow keys)
- **Focus indicators** visible and high contrast
- **Error messages** programmatically associated with form fields
- Mobile-first responsive design
- Form components: Input, Select, Checkbox, Radio, Textarea, etc.

### Accessibility Requirements for All Components
- Semantic HTML elements (button, input, label, etc.)
- Proper label association (htmlFor or aria-label)
- ARIA roles only when semantic HTML insufficient
- Focus management in modals and multi-step forms
- Error states announced to screen readers (aria-live, aria-invalid)
- Color contrast minimum 4.5:1 for text, 3:1 for UI components
- Touch targets minimum 44x44px (mobile)
- No keyboard traps
- Skip links for navigation

## Critical System Requirements

**This system directly impacts manufacturing operations.**

- Incorrect form data = incorrect parts manufactured
- Downtime = blocked customer orders
- Data loss = lost business and customer trust
- Security breach = ITAR violations and legal liability
- Accessibility violations = legal compliance risk + excluded users

Therefore:
- **TDD is mandatory** - use the `tdd` skill for all features
- **100% test coverage** - enforced by CI/CD
- **Failure states must be tested** - network, database, auth, email, PDF
- **Fallbacks required** - graceful degradation, retry logic, local backup
- **Uptime is critical** - monitoring, alerts, rollback capability
- **WCAG 2.1 Level AA compliance required** - automated + manual testing
- **Keyboard navigation mandatory** - all forms fully operable without mouse
- **Screen reader compatible** - proper ARIA labels, semantic HTML

## Development Workflow

### File Structure
```
/src
  /components
    /ui             # shadcn/ui components (copied in)
    /forms          # Form field components (built on shadcn)
    /islands        # Astro Server Islands
  /layouts
  /pages
    /auth
    /portal
    /sheets         # Individual build sheet pages
  /lib
    /db             # Supabase client & queries
    /validation     # Zod schemas
    /pdf            # PDF generation utilities
    /utils          # shadcn utils (cn, etc.)
  /styles
    globals.css     # Tailwind + shadcn CSS variables
```

### Testing Strategy - MANDATORY TDD

**100% code coverage required - no exceptions**

This is a manufacturing system. Incorrect data leads to incorrect parts, wasted materials, and failed orders. Every line of code must be tested.

#### Test-Driven Development (TDD)
- **Red-Green-Refactor cycle mandatory** for all features
- Write failing test first, then implementation
- Use the `tdd` skill for all feature development
- No PR merges without full test coverage

#### Test Layers (All Required)
1. **Unit Tests**
   - Every Zod schema with valid/invalid cases
   - Every utility function
   - Every component in isolation
   - Edge cases and boundary conditions

2. **Integration Tests**
   - Form submission end-to-end
   - Database operations with RLS
   - PDF generation from submission data
   - Email delivery confirmation
   - Draft save/restore cycles
   - Conditional logic branching

3. **E2E Tests (Critical Paths)**
   - Complete user journey: sign in -> fill form -> submit -> view history
   - Multi-step form with interruption and resume
   - Concurrent edit detection and conflict prevention
   - Session timeout and recovery
   - Network failure during submission
   - Invalid token handling

4. **Accessibility & Compliance Tests (MANDATORY)**
   - **WCAG 2.1 Level AA compliance** on all pages
   - **ARIA attributes** validated on all interactive elements
   - **Keyboard navigation** tested for all forms and controls
   - **Screen reader compatibility** (NVDA, JAWS, VoiceOver)
   - **Color contrast ratios** meet WCAG standards
   - **Focus management** in multi-step forms
   - **Form labels and error messages** properly associated
   - **Semantic HTML** validation
   - Automated accessibility audits in CI/CD
   - Manual accessibility testing checklist

5. **Failure State Coverage**
   - Database connection loss
   - Supabase service degradation
   - Email delivery failure (retry logic)
   - PDF generation failure (fallback to raw data)
   - Cloudflare edge errors
   - Invalid/expired auth tokens
   - Malformed form data
   - RLS policy violations

#### Fallback & Resilience Requirements
- **Draft autosave**: Local storage backup if network fails
- **Submission retry**: Queue failed submissions for retry
- **Graceful degradation**: Core form functionality works even if PDF/email fails
- **Error boundaries**: User-friendly error states, never blank screens
- **Audit trail**: Log all failures for debugging
- **Health checks**: Monitoring endpoints for Supabase, email, PDF services

#### Coverage Enforcement
- CI/CD pipeline blocks merge if coverage < 100%
- Mutation testing to verify test quality
- No skipped or pending tests in main branch
- Coverage reports generated per PR

### Deployment
- Cloudflare Pages for static + edge
- Supabase hosted (region TBD for ITAR)
- Environment variables via Cloudflare (encrypted at rest)
- Preview deployments per branch
- **Zero-downtime deployments required**
- Rollback capability within 60 seconds
- Health check gates before traffic switch
- **Secret scanning** in CI/CD before deploy
- **Security headers** configured (CSP, HSTS, X-Frame-Options)

### Monitoring & Uptime
- Uptime monitoring on all critical endpoints
- Error tracking (Sentry or similar)
- Performance monitoring (Core Web Vitals)
- Database query performance tracking
- Alert thresholds for failure rates
- Incident response runbook

## Open Questions (To Be Decided)

1. Design from scratch or existing mockups?
2. Magic link only or password option needed?
3. ITAR data residency requirements?
4. Routing rules documentation exists?
5. Cloudflare Pages vs WordPress hosting?

## Current Status

**Form Components: 100% Test Coverage (89 tests passing)**
- FormField, FormInput, FormSelect, FormCheckbox, FormRadioGroup, FormFileUpload
- All components fully tested and accessible (WCAG 2.1 AA)

**Local Development Environment**
- Docker Compose with complete Supabase stack
- Studio: http://localhost:3000
- API: http://localhost:8000
- MailHog: http://localhost:8025

**Infrastructure Complete**
- CI/CD pipeline (GitHub Actions)
- Pre-commit hooks (Husky + Gitleaks)
- 100% coverage enforcement
- E2E and accessibility testing configured

## Verification Commands

```bash
# Local development
docker-compose up -d          # Start Supabase
cd frontend && bun run dev    # Start frontend

# Type check
bun run check

# Run all tests
bun run test

# Run tests with coverage (must be 100%)
bun run test:coverage

# Run E2E tests
bun run test:e2e

# Run accessibility tests
bun run test:a11y

# Build
bun run build

# Full verification pipeline (run before commit)
bun run verify

# Security checks
bun run security:deps        # Check dependencies (bun audit)
```

## Pre-commit Hooks

```bash
# Install husky for git hooks
bun add -D husky lint-staged

# Pre-commit checks (automatic)
- Linting (ESLint + Prettier)
- Type checking (tsc --noEmit)
- Unit tests for changed files
- Accessibility linting

# Pre-push checks (automatic)
- Full test suite
- Coverage threshold check
- Build verification

# Secret scanning
- GitHub secret scanning (automatic, free)
- Push protection enabled in repository settings
```

## Test Tooling

- **Unit/Integration**: Vitest (fast, Vite-native)
- **E2E**: Playwright (cross-browser, reliable)
- **Coverage**: c8 or Vitest coverage
- **Mutation Testing**: Stryker (verify test quality)
- **Visual Regression**: Playwright screenshots (optional)
- **API Testing**: Supertest or direct fetch calls
- **Database Testing**: Supabase local dev + test fixtures

### Accessibility Testing Tools
- **axe-core**: Automated WCAG testing (via @axe-core/playwright or vitest-axe)
- **Playwright Accessibility**: Built-in accessibility tree snapshots
- **pa11y**: Automated accessibility testing in CI
- **eslint-plugin-jsx-a11y**: Linting for accessibility issues
- **Testing Library**: Queries that encourage accessible selectors
- **Manual Testing**: Screen readers (NVDA on Windows, VoiceOver on Mac)
- **Keyboard Navigation**: Tab order, focus trapping, escape handling
- **Color Contrast**: Automated checks in CI (axe-core includes this)

### Security Testing Tools
- **GitHub Secret Scanning**: Automatic secret detection (free, built-in)
- **bun audit**: Dependency vulnerability scanning
- **OWASP ZAP**: Automated security testing (optional)
- **Snyk**: Continuous dependency monitoring (optional)
- **ESLint security plugins**: Catch common security issues
- **Supabase RLS testing**: Verify row-level security policies

## Agent skills

### Issue tracker

Issues live in GitHub Issues on WeAreBennu/stacki-fp. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context repo. See `docs/agents/domain.md` and `CONTEXT.md` (when
present). Both are folded into `brain/PACK.md` on refresh - still read the
source files for full detail.

### Project brain

See `docs/brain.md`. Prefer `bash scripts/brain *` over raw graphify.
