# 0002. Keep ITAR-controlled data out of scope

- Status: Accepted
- Date: 2026-10-21
- Recorded: 2026-12-17 (WeAreBennu/stacki-fp#175)
- Related: #114 (ITAR controls added), #153 (ITAR controls removed), #243 (ITAR acknowledgement modal, closes #220 and #224), ADR 0001

## Context

PR #114 (2026-09-25, `supabase/migrations/20260925120000_itar_controls.sql`) added ITAR handling to the portal: confidential builder fields, server-side AES-256-GCM encryption for values and files using `CONFIDENTIAL_DATA_KEY`, US person verification on `profiles`, `itar_controlled` flags and RLS policies on `build_sheets` and `audit_log`, `VIEW` read logging for controlled submissions, and an admin-editable ITAR marking setting at `/admin/settings` (`app_settings`).

On 2026-10-21, ITAR-controlled data was removed from the project scope. Clients with ITAR-controlled information send it to QP separately, outside this portal.

## Decision

Keep ITAR-controlled data out of scope for the portal in all phases. Remove the #114 implementation in PR #153 and undo its schema changes in `supabase/migrations/20261021120000_remove_itar_controls.sql`:

- Remove confidential fields, server-side field and file encryption, US person verification (`profiles.us_person_verified`, `us_person_verified_by`, `us_person_verified_at`, `is_us_person`, `guard_us_person_columns`), `itar_controlled` columns and triggers, and the `app_settings` table.
- Restore role-only staff RLS policies (`admin` and `developer`) on `build_sheets`, `submission_versions`, and `audit_log`.
- Restore `submit_form_and_clear_draft` to three arguments without the `itar_controlled` flag.
- Do not add ITAR hosting requirements (such as GovCloud, ITAR-attested Supabase, or FIPS key management) to this project.

To prevent accidental upload of controlled data, the build sheet asks whether an order is ITAR-controlled. PR #243 (2026-11-24, `frontend/src/lib/flows/itar.ts`) replaced the always-on banner with an acknowledgement modal when a user chooses Yes, shows the ITAR notice banner, and disables file uploads across all sections with instructions to send ITAR files to QP separately.

## Consequences

- No encryption keys, ciphertext handling, or US person verification gates remain in the app.
- Nothing deployed held encrypted values on 2026-10-21, so the migration performs no decryption.
- Because `audit_log` is append-only (`prevent_audit_log_modification`), existing rows and its `VIEW` action check remain untouched.
- Sentry request-body scrubbing introduced in #114 stayed in place.
- Do not reintroduce confidential fields, field encryption, or ITAR data storage without a new decision.
