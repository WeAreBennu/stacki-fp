# Changelog

All notable changes to the QP Build Sheet Portal are documented here, grouped by
release. This file is written for QP, not as a list of commits; the full commit
history and the running per-change log are on the [wiki Changelog](https://github.com/WeAreBennu/stacki-fp/wiki/Changelog).

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versioning is documented on the wiki's
[Versioning and Releases](https://github.com/WeAreBennu/stacki-fp/wiki/Versioning-and-Releases)
page.

## [v0.1.0] - 2026-12-01

Staging delivery. Everything shipped from project start through this release.

### Added

- Customer sign-in (password, with magic-link email sign-in available as a mode
  switch) and self-service account management, including password change and
  forgot-password.
- One unified build sheet form covering all five service types: back grinding,
  dicing, the three assembly types, and OCPP/OMPP, each laid out one page per
  service.
- Service type selection so only the sheets a customer needs appear.
- Cross-sheet validation (for example, die thickness consistency across
  sheets), auto-calculated fields (for example, X index and street width
  producing final dimension), branching questions driven by earlier answers
  (for example, package supplier), and unit-aware fields that pair a number
  with a unit dropdown to prevent mixed-unit errors.
- Repeatable row groups for build sheets that need more than one of the same
  item.
- Draft autosave with resume, and conflict handling when a submission is
  edited from two places at once.
- Submission history per customer, with the ability to duplicate a past
  build sheet into a new draft.
- PDF export generated and stored automatically on submission.
- Email notifications to the QP team on submission.
- QP internal/staff-only fields and processing checkboxes that customers never
  see.
- QP team access to review, search, and edit customer submissions, including
  client-initiated edit requests and locking a submission after it is
  submitted.
- Company and contact management: client companies with addresses, a company
  picker, and per-company contact lists, editable by QP admins.
- Admin user management: inviting, editing, deactivating and reactivating
  users.
- A versioned build sheet module builder, with dependency checks, safe
  deletes, and the ability to switch parts of a form off without deleting
  them.
- Audit logging of submissions and administrative changes.
- A documented, API-key-authenticated v1 REST API for integration use.
- Health check endpoints and error monitoring for operational visibility.

### Changed

- The build sheet now maps directly to QP's published forms FM015, FM013,
  FM046 and FM183.
- Build sheets are addressed by a human-readable slug rather than a database
  id in any URL a user sees.
- Save Draft replaces Back as the primary exit action while filling out a
  build sheet, and section navigation focuses the right field on jump.
- The portal is hosted as a Cloudflare Worker against a hosted Supabase
  project.

### Fixed

- Numerous accessibility fixes across the form builder and admin pages
  (keyboard navigation, labelling, focus handling, and screen-reader
  announcements).
- Conditional field logic, including conditions on checkbox-group fields and
  validation of fields hidden by a later answer, now evaluates correctly.
- Submission search and admin list filtering no longer flash, fail silently,
  or match incorrectly.

## Out of scope for this release

ITAR-controlled data handling (confidential fields, encryption, US-person
verification, and export-control marking) was built and then removed from
scope on 2026-10-21. ITAR-controlled information is sent to QP separately,
outside this portal. See the wiki's
[Out of Scope](https://github.com/WeAreBennu/stacki-fp/wiki/Out-of-Scope) page.

[v0.1.0]: https://github.com/WeAreBennu/stacki-fp/releases/tag/v0.1.0
