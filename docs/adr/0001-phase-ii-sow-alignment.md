# 0001. Align the portal with the Phase II SOW

- Status: Accepted (D1 to D3 agreed 2026-11-12; D4 and D5 are recommendations)
- Date: 2026-11-12
- Tracking issue: WeAreBennu/stacki-fp#181
- Related: #153 (ITAR controls removed), #162 (module and flow engine), #174, #175, #176

`docs/adr/` had no README or earlier ADR when this was written, so this file sets the format: Context, Audit, Decisions, Missing, Consequences.

## Context

The portal started as a general form platform: a builder for any number of forms, password accounts, per-form permissions and ITAR controls (since removed, #153). The Phase II SOW (QPTE2614, due 2026-11-30) describes something narrower: one combined build sheet, signed into with an email link. The build sheet now runs on the module and flow engine (#162), and much general-purpose code still ships beside it. This ADR records what the SOW requires, how much of it the code delivers, what to remove, and what is missing.

## Audit: SOW deliverable to code

Status is delivered, partial or missing. Paths are under `frontend/src` unless noted. Checked against the code on 2026-11-12.

| # | SOW deliverable | Status | Evidence and gap |
|---|---|---|---|
| 1 | Magic-link sign-in | Delivered | `components/auth/MagicLinkLoginForm.tsx` calls `signInWithOtp` with `shouldCreateUser: false` (accounts are admin-provisioned). `pages/auth/callback.astro` and `components/auth/AuthCallback.tsx` finish the sign-in. `LoginForm.tsx` still defaults to the password tab and offers both paths (see D3). |
| 2 | One combined build sheet covering FM015, FM013, FM046 and FM183 | Partial | The combined flow exists: `lib/flows/buildSheet.ts` (`BUILD_SHEET_FLOW`, three build-type layouts, up to 10 builds), 14 module seeds in `lib/flows/modules/`, runner in `components/flows/`, served by `pages/forms/[slug].astro`. `form_schemas.document_number` and `document_revision` (migrations `20261021165437`, `20261021165438`) carry the document reference and are snapshotted on submit (`20261022130000`). `lib/flows/sourceForms/` (`SOURCE_FORMS_BY_STEP`) maps every module step to the forms it comes from, each claim marked evidenced (a replayed QP sample sheet in `tests/unit/lib/flows/qpSheets/` or a QP document) or inferred; `tests/unit/lib/flows/sourceForms/mapping.test.ts` fails on an unmapped or stale step or an uncovered form, and `docs/source-form-coverage.md` is the generated per-form table. Still Partial: the mapping is module and step level, not field level, until the blank source PDFs are in the repo, and the FM046 / FM183 numbering needs QP confirmation (see that doc). The seeds were transcribed from the FigJam board and differ from the Figma file in places (`docs/BUILD_SHEET_FIGMA_GAP.md`). |
| 3a | Save and resume | Delivered | `components/flows/useFlowDraft.ts` autosaves every 30 s to `pages/api/forms/[id]/draft.ts` (table `form_drafts`, migration `20260916120001`); `lib/flows/navigation.ts` (`resumePosition`) and `lib/flows/flowDrafts.ts` restore the position. |
| 3b | Duplicate a past sheet | Missing | No clone or copy path for a submission or draft in `lib/flows`, `lib/submissions` or `pages/api`. |
| 3c | Submission history | Partial | Staff only: `components/admin/SubmissionList.tsx`, `SubmissionVersionHistory.tsx`, `pages/api/submissions/index.ts` (admin and developer only) and `[id]/versions.ts`. A client has no page listing their own past sheets (`pages/forms/index.astro` lists forms, not submissions). |
| 4a | Structured record on submit | Delivered | `pages/api/forms/[id]/submit.ts` calls `lib/flows/flowWriteResponses.ts` (`submitFlowResponse`); the record is a `build_sheets` row (migrations `20260915000001`, `20260921190000` atomic submit and clear draft, `20261029120000` no direct client writes). |
| 4b | Automatic PDF stored in Supabase | Partial | The renderer exists (`lib/pdf/`, `pages/api/submissions/[id]/pdf.ts`, `components/admin/useSubmissionPdfDownload.ts`) but renders on request and stores nothing. Submit does not generate a PDF. The `build-sheets` bucket (migration `20260923000000`) holds client file uploads only (`lib/storage/buildSheetUploads.ts`). |
| 5a | Customer confirmation email | Missing | No email-sending code and no email provider dependency. |
| 5b | QP notification email | Missing | Same. |
| 6 | In-form technical and sales questions routed by email | Missing | No question field type or routing; depends on the email module. |
| 7 | RESTful API with API key documentation | Partial | Internal JSON routes exist under `pages/api/` (forms, flows, submissions, users, audit), authenticated by session through `lib/auth/requireRole.ts`. There is no API key auth, no API documentation and no stable public contract. |
| 8a | Cloudflare deployment | Partial | `astro.config.mjs` uses `@astrojs/cloudflare`; `wrangler` is a dev dependency and Sentry uses `@sentry/cloudflare`. No wrangler config and no deploy step in `.github/workflows/ci.yml`. |
| 8b | Regression testing | Delivered | Vitest unit and integration suites with 100% coverage thresholds, Playwright specs in `frontend/tests/e2e/` and the QA suite in `frontend/tests/e2e/qa/`, run by `ci.yml`. Stryker is configured (`frontend/stryker.config.json`) but its CI step is commented out (D5). |
| 8c | Security testing | Partial | `ci.yml` runs `bun audit`; gitleaks runs in the pre-commit hooks; RLS is covered by `frontend/tests/integration/db`; `SECURITY.md` exists. No penetration or dynamic scan. |
| 8d | Performance testing | Missing | No load or Lighthouse tooling and no budgets. |
| 8e | Cross-browser testing | Partial | `frontend/playwright.config.ts` defines chromium, firefox and webkit projects, but the QA suite is chromium-led and no mobile matrix is defined. |
| 9a | Wiki | Missing | No `wiki/` folder and no end-user docs in the repo. `README.md`, `LOCAL_DEVELOPMENT.md` and `docs/agents/` are developer documents. |
| 9b | Help text | Partial | Fields support `helpText` (`lib/forms/types.ts`, rendered by `components/forms/FieldRenderer.tsx` and the `Form*` field components) and some module seeds set it. Coverage across the 14 modules has not been audited. |
| 9c | Training videos | Missing | Nothing in the repo. They are not code, so they may be delivered elsewhere. |

Tally over the 19 rows: 4 delivered (1, 3a, 4a, 8b), 8 partial (2, 3c, 4b, 7, 8a, 8c, 8e, 9b), 7 missing (3b, 5a, 5b, 6, 8d, 9a, 9c).

## Decisions

### D1. Remove the ordinary `form` fill path

Remove `FormFill`, `MultiStepForm`, `useMultiStep`, `useFormDraft`, `FormDemo`, `/forms/demo`, `AvailableForms`, `AvailableFormsPage` and `lib/forms/exampleSchema.ts`. Keep the `flow` and `module` kinds and the shared field layer the flow engine renders (`StepFields`, `FormStep`, `FieldRenderer`, `GroupField`, `GroupRow`, `UnitConverter`, `FormFileUpload`).

Reason: clients only ever fill the build sheet. `forms.kind` is `form | flow | module`, and `pages/forms/[slug].astro` sends `flow` to `FlowRunner` and `form` to `FormFill`; the second branch serves no SOW deliverable. `useFlowDraft` and `useFlowSubmit` call `/api/forms/[id]/draft` and `/submit`, so those routes stay. The flow engine imports from `lib/forms`, so removal is a sweep of exports, not a folder delete.

### D2. The builder edits the build sheet only

The builder edits the 14 build sheet modules and the build sheet flow. Remove creating arbitrary forms (`pages/dev/forms/new.astro`, `pages/api/forms/create.ts`) and per-form permissions (the `form_permissions` table, `pages/api/forms/[id]/permissions.ts`, `FormPermissionsDialog`, `permissionsService`). Keep schema versions and rollback.

Reason: the SOW has one form, so per-form grants add an access model nobody uses. Dropping `form_permissions` needs a forward migration and RLS policies rewritten without it (it appears in migrations `20260915151259`, `20260915151262`, `20260921120000` and `20260922120000`).

### D3. Clients sign in with a magic link; staff keep passwords

Clients sign in with a magic link only. Staff (the `admin` and `developer` roles) keep password sign-in.

This is an exception to the SOW, which specifies only the email link. Staff keep passwords for operational access: they need to sign in to administer the portal without depending on email delivery for every session. Clients get the SOW behaviour in full.

Implementation notes: password sign-in for a client is refused in two places. In Supabase, a Custom Access Token hook (`reject_client_password_sign_in`, migration `20261112130000`) runs on every sign-in and refresh. It refuses to issue a token to a client unless the session came from an email-link sign-in, and it fails closed when the `amr` claim is missing. The same migration clears existing client passwords, which is irreversible. This stops a password session from reaching Supabase REST and Storage directly. The hook must be enabled by hand on each hosted project (Authentication > Hooks). In the app, `resolveUser` applies the same check to the verified token, also failing closed for clients; `/api/auth/me` returns 403 `password_not_allowed`, and the login page tells the client to use the email link. Admins can no longer set a password on a client account. `/auth/signup` stays: it is not a public sign-up page but the "complete your account" step for admin-provisioned clients (`routeAccess.ts` sends an incomplete client profile there). Accounts are created by admins (`MagicLinkLoginForm` uses `shouldCreateUser: false`). QA E2E helpers sign clients in through an admin-API magic-link session.

### D4. PDF storage, one email module and one API key layer are missing deliverables

Generating the PDF on submit and storing it in Supabase, the email sending, and API key authentication are not cleanup. They become follow-up issues, each built behind a single shared seam:

- One email module that confirmations, QP notifications and question routing all call.
- One API key auth layer that the public API goes through.
- One PDF-on-submit step that stores the file and serves the stored copy.

Reason: wiring each feature separately would repeat the provider, retry and error handling three times.

### D5. Stryker and docs cleanup are tracked elsewhere

Stryker mutation testing is decided in #176. Stale docs cleanup overlaps #174 and #175. This ADR links to them and does not decide or duplicate them.

### ITAR

ITAR stays out of scope. ITAR-marked content is sent outside the portal, and nothing here reintroduces ITAR handling, marking or field encryption.

## Missing

Candidate follow-up issues, one per gap:

- Generate and store the PDF on submit: render at submit, write to a Supabase bucket, serve the stored copy, keep a fallback for older submissions.
- Add one email module: provider, templating, retries and a test double, used by all email features.
- Send customer confirmation emails on submit through the email module.
- Send QP notification emails on submit through the email module.
- Route in-form technical and sales questions by email: a question field or action, recipient mapping, through the email module.
- Add API key authentication: key issue, hash storage, revoke, and one guard that sits beside `requireRole`.
- Publish the REST API with API key documentation: define the public routes, an OpenAPI description and a usage guide.
- Duplicate a past sheet: create a new draft from a submitted sheet, for the owning client.
- Client submission history: a page where a client lists and opens their own past sheets and PDFs.
- Map FM015, FM013, FM046 and FM183 to the build sheet fields, and confirm the combined sheet covers all four. Module and step level done (`lib/flows/sourceForms/`, `docs/source-form-coverage.md`); field level waits for the blank PDFs.
- Add the Cloudflare deploy pipeline: wrangler config, environments and a CI deploy step.
- Add performance testing: budgets and a Lighthouse or load check in CI.
- Extend security and cross-browser testing: a dynamic scan, and a defined browser and mobile matrix for the QA suite.
- Audit help text across the 14 modules and fill the gaps.
- Write the end-user wiki (`wiki/`) and record or link the training videos.

## Consequences

- Removals (D1, D2, D3) happen in separate PRs after this decision is merged, each deleting its own tests and keeping unit coverage at 100%.
- The follow-up issues above are opened and linked from #181.
- The portal after cleanup has one fill runtime, one editable form, one client sign-in path and a short list of missing SOW deliverables with named owners.
