-- URL slugs for forms
--
-- Page URLs never reference database ids (AGENTS.md): a form is routed at
-- /forms/<slug>. The slug is generated from the name when the form is
-- created (src/lib/forms/slug.ts) and not changed by renames, so shared
-- links stay valid. Unique across every row, including soft-deleted forms,
-- so a deleted form's old link can never start pointing at a different one.

ALTER TABLE form_schemas ADD COLUMN slug TEXT;

-- Backfill existing forms from their names, numbering duplicates.
WITH base AS (
  SELECT
    id,
    COALESCE(
      NULLIF(left(trim(both '-' FROM lower(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'))), 80), ''),
      'form'
    ) AS slug,
    created_at
  FROM form_schemas
),
numbered AS (
  SELECT id, slug, row_number() OVER (PARTITION BY slug ORDER BY created_at, id) AS n FROM base
)
UPDATE form_schemas f
SET slug = CASE WHEN numbered.n = 1 THEN numbered.slug ELSE numbered.slug || '-' || numbered.n END
FROM numbered
WHERE f.id = numbered.id;

ALTER TABLE form_schemas
  ALTER COLUMN slug SET NOT NULL,
  ADD CONSTRAINT form_schemas_slug_unique UNIQUE (slug),
  ADD CONSTRAINT form_schemas_slug_format CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 90);

COMMENT ON COLUMN form_schemas.slug IS 'URL slug: /forms/<slug>. Set at creation, stable across renames.';
