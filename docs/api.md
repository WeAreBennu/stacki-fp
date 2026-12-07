# REST API (v1)

The portal has a read-only REST API for QP systems, such as QP's ERP, to read
build sheet submissions. It lives under `/api/v1` and is authenticated only by
API key. The machine-readable description is OpenAPI 3.1 at
`GET /api/v1/openapi.json` (no key needed).

Clients of QP never use this API: it returns the staff view of every
submission, including the QP-only (internal) answers and review notes.

## Getting a key

Only a portal admin can issue keys.

1. Sign in as an admin and open **API keys** (`/admin/api-keys`).
2. Choose **Issue key** and name it after the system that will use it, e.g.
   `QP ERP`.
3. Copy the key from the dialog and store it in that system's secret store.
   The key is shown once only: the portal keeps just a SHA-256 hash of it and
   cannot show it again. The list shows the first characters (`qpk_xxxxxxxx...`)
   so you can tell keys apart, and when each was last used.

Every issue and revoke is written to the audit log (resource type `api_key`).
Keys never expire on their own; revoke them when no longer needed.

A key looks like `qpk_` followed by 43 characters. Treat it like a password:
never commit it, put it in a URL, or send it by email.

## Authentication

Send the key in the `Authorization` header of every request:

```
Authorization: Bearer qpk_...
```

Session cookies from the portal do not work on `/api/v1`, and keys do not work
on the portal's internal `/api/*` routes.

## Endpoints

| Method and path | What it returns |
| --- | --- |
| `GET /api/v1/submissions` | One page of submissions (summary fields) |
| `GET /api/v1/submissions/{reference}` | One submission: answers, internal answers, review fields |
| `GET /api/v1/submissions/{reference}/pdf` | The internal (QP) PDF of one submission |
| `GET /api/v1/openapi.json` | The OpenAPI 3.1 description (no key needed) |

A submission is identified by its **reference**, the same value the portal
shows, e.g. `BS-1A2B3C4D` or a document number with revision such as
`QP-F-001-C`. Responses never contain database ids; companies are named by
slug and name, people by email.

### List submissions

Query parameters (all optional):

- `status`: comma-separated, any of `draft`, `submitted`, `under_review`,
  `approved`, `rejected`.
- `updated_since`: ISO 8601 date-time with offset, e.g.
  `2026-12-01T00:00:00Z`. Only submissions changed at or after it.
- `page`: from 1 (default 1).
- `limit`: 1 to 100 (default 50).

Results are ordered by `updated_at`, oldest first, then by reference. To keep
a system in sync, remember the newest `updated_at` you have seen and pass it as
`updated_since` on the next run (you will see that submission again; skip it
by `reference` and `version`).

```json
{
  "data": [
    {
      "reference": "BS-1A2B3C4D",
      "status": "submitted",
      "document_number": "QP-F-001",
      "document_revision": "C",
      "company": { "slug": "acme-inc", "name": "Acme Inc" },
      "submitted_by": "buyer@acme.example",
      "version": 3,
      "created_at": "2026-12-01T10:00:00.000Z",
      "updated_at": "2026-12-02T10:00:00.000Z"
    }
  ],
  "page": 1,
  "limit": 50,
  "total": 1,
  "total_pages": 1
}
```

### Get one submission

The summary fields plus `form_data` (the client's answers), `internal_data`
(QP-only answers by section, step and field), `review_notes`, `reviewed_by`
(email), `rule_warnings` and `flow_version`.

### Download the PDF

`application/pdf`, sent as an attachment. It is the internal copy, the same as
**Download PDF (internal copy)** in the admin submission view.

## Errors

Every error has the same body:

```json
{ "error": { "code": "invalid_api_key", "message": "The API key is not valid or has been revoked." } }
```

| Status | Code | When |
| --- | --- | --- |
| 400 | `invalid_request` | A query or path parameter is not valid |
| 401 | `missing_api_key` | No `Authorization: Bearer` header |
| 401 | `invalid_api_key` | The key is unknown or revoked |
| 404 | `not_found` | No submission has that reference |
| 500 | `internal_error` | Unexpected server error; retry later |

## Examples

```sh
export QP_API_KEY='qpk_...'
BASE=https://<portal-host>/api/v1

# Submitted or under review, changed since 1 December
curl -H "Authorization: Bearer $QP_API_KEY" \
  "$BASE/submissions?status=submitted,under_review&updated_since=2026-12-01T00:00:00Z&limit=100"

# One submission
curl -H "Authorization: Bearer $QP_API_KEY" "$BASE/submissions/BS-1A2B3C4D"

# Its internal PDF
curl -H "Authorization: Bearer $QP_API_KEY" -o BS-1A2B3C4D.pdf "$BASE/submissions/BS-1A2B3C4D/pdf"

# The OpenAPI description
curl "$BASE/openapi.json"
```

## Rotating and revoking keys

To rotate a key without downtime:

1. Issue a new key for the same system (e.g. `QP ERP 2026-12`).
2. Put the new key in the system and check it works (its **Last used** time
   appears in the list).
3. Revoke the old key.

**Revoke** stops a key from the next request on. It cannot be undone; issue a
new key instead. If a key may have leaked, revoke it at once, then issue a
replacement, and check the audit log and the key's last use.

## Versioning

The `v1` contract only changes in backwards-compatible ways (new optional
fields or endpoints). Anything that would break a caller goes to `/api/v2`.
The response shapes are defined once in
`frontend/src/lib/publicApi/schemas.ts` and the OpenAPI description is
generated from them.
