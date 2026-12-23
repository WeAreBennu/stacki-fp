# Changelog

All notable changes to the QP Build Sheet Portal are documented here, grouped by
release. This file is written for QP, not as a list of commits; the full commit
history and the running per-change log are on the [wiki Changelog](https://github.com/WeAreBennu/stacki-fp/wiki/Changelog).

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versioning is documented on the wiki's
[Versioning and Releases](https://github.com/WeAreBennu/stacki-fp/wiki/Versioning-and-Releases)
page.

## [Unreleased]

Merged after the staging delivery; not part of v0.1.0.

### Added

- A visual rule editor inside the module builder to add, edit, delete, and test
  cross-sheet validation rules with sample values and units.
- A visual formula editor on numeric and unit fields in the form builder, with a
  field picker, operator and function buttons, live checks for broken or circular
  references, and inline sample testing.
- An admin-only Analytics page showing submission totals, completion rate,
  average time to complete, common validation errors by field, and top
  submitting customers across 7, 30, or 90 days or all time.
- Duplicate any past build sheet into a new draft. Answers that no longer fit
  the current questions are left out.
- A PDF of each submission, generated and stored automatically on submit.
- A documented, API-key-authenticated v1 REST API for integration use.
- A visual selector for the Pin 1 corner and marking orientation.
- Expedite and premium delivery now say that additional charges will apply.
- Shipping addresses are entered as street, city, state, ZIP and country.
- A "Whole numbers only" option on number fields in the form builder. Quantities
  and counts on the build sheet use it.
- A default unit of measurement in Start. It fills in the unit on every
  measurement not entered yet, except wafer diameter, and can be changed on any
  field.
- The client company's contact details fill in on the build sheet, including on
  drafts already started. A value the customer typed is never replaced.
- Sales rep contact on the build sheet, and clearer guidance after submitting on
  how to view a build sheet or ask for a change.
- A review screen before submit showing every active section, attached files
  grouped by field, blocking errors, and warnings, with Edit links back to each
  section.
- Drag-and-drop reordering for steps and fields in the form builder, including
  moving fields between steps, with keyboard and screen-reader support.

### Changed

- Glass lids can no longer be given a marking. The marking page offers only a
  scribe of the gelpack location and an outside label, and customer supplied
  lids are asked whether they are glass.
- Wafer prep blocks a final thickness above the initial thickness, and a street
  width that is not less than the index.
- Die thicker than 12 mil in an OmPP package are flagged for QP review, with a
  button to add back grinding.
- "Wafer material" is now "Wafer technology/material".
- Diced wafers are returned on a frame and ring by default. The question about
  it, and the jelly jar or ESD bag choice, are gone.
- Assembly sheets ask about die traceability whenever wafer prep did not. The
  traceability type is one choice from a dropdown, and "Other" asks for a
  description.
- "Portion to process" is asked only when the quantity is counted in whole
  wafers, halves or quarters.
- The sales rep note asks customers with a non-standard process to get in touch
  before they start.
- The build sheet questions follow QP's published forms FM015, FM013, FM046 and
  FM183.
- Question wording, options and logic updated from QP's feedback, including
  wafer prep, die picking, shipping and assembly.
- Back buttons return beside Save Draft, and fields that need attention are
  highlighted and scrolled into view.

## [v0.1.0] - 2026-12-01

Staging delivery. Everything shipped from project start through this release.

### Added

- Customer sign-in (password, with magic-link email sign-in available as a mode
  switch) and self-service account management, including password change and
  forgot-password.
- One unified build sheet covering wafer prep (back grinding and dicing),
  standard assembly, overmold, and BGA / flip chip / COB, with one page per
  service or build.
- Service selection, so only the sections a customer needs appear.
- Cross-sheet validation (for example, die thickness consistency across
  sheets), auto-calculated fields (for example, X index and street width
  producing final dimension), branching questions driven by earlier answers
  (for example, package supplier), and unit-aware fields that pair a number
  with a unit dropdown to prevent mixed-unit errors.
- Repeatable row groups for build sheets that need more than one of the same
  item.
- Draft autosave with resume, and conflict handling when a submission is
  edited from two places at once.
- Submission history per customer, with the option to start a new build sheet
  from a past one.
- PDF export of a submitted build sheet.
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
- Health check endpoints and error monitoring for operational visibility.

### Changed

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
