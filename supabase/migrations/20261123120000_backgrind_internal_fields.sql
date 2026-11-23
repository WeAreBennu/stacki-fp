-- QP only processing checkboxes in the wafer prep Backgrind step (#230).
--
-- The wafer-prep seed gains an internal (QP only, #121) checkbox field,
-- "QP processing": laser groove needed, backside metallization needed.
-- Clients never receive it; QP staff fill it in on the submission page.
--
-- scripts/seed-build-sheet-modules.ts only creates missing modules, so an
-- existing database gets the field here, appended to the end of the step,
-- as a new wafer-prep revision (update_form_schema_with_version, as a
-- builder save). Drafts keep the revisions they are pinned to. A missing or
-- deleted module, a missing step, or a step that already has a field with
-- this id is skipped, so the migration is safe to run anywhere (data only:
-- no schema change, no CI probe change).
--
-- tests/unit/migrations/backgrindInternalFieldsMigration.test.ts keeps the
-- row equal to the seed.

DO $migration$
DECLARE
  r RECORD;
  f form_schemas;
  new_schema JSONB;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
    ('wafer-prep', 'backgrind', '{"id":"qp_processing","type":"checkbox","label":"QP processing","options":[{"value":"laser_groove","label":"Laser groove needed"},{"value":"backside_metallization","label":"Backside metallization needed"}],"multiple":true,"validation":{"required":false},"internal":true}'::jsonb)
    ) AS t(slug, step_id, field)
  LOOP
    SELECT * INTO f FROM form_schemas
    WHERE slug = r.slug AND kind = 'module' AND deleted_at IS NULL;
    CONTINUE WHEN NOT FOUND;

    SELECT jsonb_set(f.schema, '{steps}', COALESCE(jsonb_agg(
      CASE
        WHEN step->>'id' = r.step_id AND NOT EXISTS (
          SELECT 1 FROM jsonb_array_elements(step->'fields') AS fe(field)
          WHERE fe.field->>'id' = r.field->>'id'
        )
        THEN jsonb_set(step, '{fields}', COALESCE(step->'fields', '[]'::jsonb) || jsonb_build_array(r.field))
        ELSE step
      END
      ORDER BY ord
    ), '[]'::jsonb))
    INTO new_schema
    FROM jsonb_array_elements(f.schema->'steps') WITH ORDINALITY AS e(step, ord);

    CONTINUE WHEN new_schema = f.schema;

    PERFORM update_form_schema_with_version(
      f.id, f.name, f.description, f.version, new_schema, f.created_by,
      'Add QP only processing checkboxes to Backgrind (#230)', f.document_number, f.document_revision
    );
  END LOOP;
END
$migration$;
