-- Link die size and thickness in die info to wafer prep (#120).
--
-- Die info used to hide die length, width and thickness for die from wafer
-- prep. They are now linked fields: for wafer prep die they show the wafer
-- prep final die size and final thickness, read-only, and the server stores
-- those values at submit; when wafer prep has no value they are asked.
--
-- Existing databases get the new field definitions here as a new die-info
-- revision (update_form_schema_with_version, as a builder save). A missing
-- or deleted module, a missing field, or a field already equal is skipped.
-- tests/unit/migrations/dieInfoLinksMigration.test.ts keeps these rows equal
-- to the seed.

DO $migration$
DECLARE
  m RECORD;
  r RECORD;
  f form_schemas;
  new_schema JSONB;
BEGIN
  FOR m IN SELECT DISTINCT slug FROM (VALUES ('die-info')) AS t(slug) LOOP
    SELECT * INTO f FROM form_schemas
    WHERE slug = m.slug AND kind = 'module' AND deleted_at IS NULL;
    CONTINUE WHEN NOT FOUND;
    new_schema := f.schema;

    FOR r IN
      SELECT * FROM (VALUES
    ('die-info', 'die', 'die_length', '{"id":"die_length","type":"unit","label":"Die length","units":[{"value":"um","label":"µm"},{"value":"mm","label":"mm"},{"value":"mil","label":"mil"}],"validation":{"required":true},"linkedTo":{"ref":"waferPrep.dicing.die_size_x","source":"Back grinding and dicing","when":[{"field":"build.meta.dieFrom","operator":"eq","value":"wafer_prep"}],"unit":"um"}}'::jsonb),
    ('die-info', 'die', 'die_width', '{"id":"die_width","type":"unit","label":"Die width","units":[{"value":"um","label":"µm"},{"value":"mm","label":"mm"},{"value":"mil","label":"mil"}],"validation":{"required":true},"linkedTo":{"ref":"waferPrep.dicing.die_size_y","source":"Back grinding and dicing","when":[{"field":"build.meta.dieFrom","operator":"eq","value":"wafer_prep"}],"unit":"um"}}'::jsonb),
    ('die-info', 'die', 'die_thickness', '{"id":"die_thickness","type":"unit","label":"Die thickness","units":[{"value":"um","label":"µm"},{"value":"mm","label":"mm"},{"value":"mil","label":"mil"}],"validation":{"required":true},"linkedTo":{"ref":"waferPrep.backgrind.final_thickness","source":"Back grinding and dicing","when":[{"field":"build.meta.dieFrom","operator":"eq","value":"wafer_prep"}]}}'::jsonb)
      ) AS t(slug, step_id, field_id, field)
      WHERE t.slug = m.slug
    LOOP
      SELECT jsonb_set(new_schema, '{steps}', COALESCE(jsonb_agg(
        CASE WHEN step->>'id' = r.step_id THEN jsonb_set(step, '{fields}', (
          SELECT COALESCE(jsonb_agg(
            CASE WHEN field->>'id' = r.field_id THEN r.field ELSE field END ORDER BY ford
          ), '[]'::jsonb)
          FROM jsonb_array_elements(step->'fields') WITH ORDINALITY AS fe(field, ford)
        )) ELSE step END
        ORDER BY sord
      ), '[]'::jsonb))
      INTO new_schema
      FROM jsonb_array_elements(new_schema->'steps') WITH ORDINALITY AS se(step, sord);
    END LOOP;

    CONTINUE WHEN new_schema = f.schema;

    PERFORM update_form_schema_with_version(
      f.id, f.name, f.description, f.version, new_schema, f.created_by,
      'Link die size and thickness to wafer prep (#120)', f.document_number, f.document_revision
    );
  END LOOP;
END
$migration$;
