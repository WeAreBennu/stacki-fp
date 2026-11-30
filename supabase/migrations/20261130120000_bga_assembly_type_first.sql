-- BGA build asks assembly type first and branches from it (#250).
--
-- Flow version 2 reads the assembly type from a new first section,
-- bga-assembly-type, and the BGA package, flip chip and SMT modules change
-- shape (bumps move to flip chip, the package branches on package type, SMT
-- asks for a layout diagram). Wire bond asks die attach for COB / PCB and
-- Other boards. Existing databases get:
--   1. the bga-assembly-type module, created by the same profile that owns
--      bga-package (skipped when bga-package is missing: a fresh database is
--      seeded by scripts/seed-build-sheet-modules.ts, or when the slug exists);
--   2. the seed steps for bga-package, bga-flip-chip and bga-smt, as a new
--      revision (update_form_schema_with_version, as a builder save). This
--      replaces builder edits to those three modules;
--   3. the seed die attach fields in wire-bond (die_attach_decap and
--      die_attach), as one new revision.
-- A missing or deleted module, or one already equal to the seed, is skipped.
-- tests/unit/migrations/bgaAssemblyTypeFirstMigration.test.ts keeps these
-- rows equal to the seeds.

DO $migration$
DECLARE
  m RECORD;
  r RECORD;
  f form_schemas;
  owner UUID;
  new_schema JSONB;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
    ('bga-assembly-type', 'Assembly type', 'Project name and assembly type for the build; the assembly type opens its own sections.', '{"steps":[{"id":"assembly","title":"Assembly type","fields":[{"id":"project_name","type":"text","label":"Project name","validation":{"required":true},"helpText":"Each build has its own project name. One wafer can feed several devices, so names do not need to match."},{"id":"assembly_type","type":"checkbox","label":"Assembly type","options":[{"value":"wire_bond","label":"Wire bond"},{"value":"flip_chip","label":"Flip chip"},{"value":"smt","label":"SMT"}],"multiple":true,"validation":{"required":true},"helpText":"Pick any. Each one adds its own section to this build."}]}]}'::jsonb)
    ) AS t(slug, name, description, schema)
  LOOP
    CONTINUE WHEN EXISTS (SELECT 1 FROM form_schemas WHERE slug = r.slug);
    SELECT created_by INTO owner FROM form_schemas
    WHERE slug = 'bga-package' AND kind = 'module' AND deleted_at IS NULL;
    CONTINUE WHEN owner IS NULL;
    INSERT INTO form_schemas (name, slug, description, kind, schema, version, created_by)
    VALUES (r.name, r.slug, r.description, 'module', r.schema, 1, owner);
  END LOOP;

  FOR r IN
    SELECT * FROM (VALUES
    ('bga-package', 'Package', 'BGA / LGA, COB / PCB or other package. Left out for now: picking the package and size from QP''s list, bump info prefilled from wafer prep and lead-free set automatically for Cu pillar (prefill and rules layer).', '{"steps":[{"id":"package","title":"Package","fields":[{"id":"package_type","type":"radio","label":"Package type","options":[{"value":"bga","label":"BGA / LGA"},{"value":"cob","label":"COB / PCB"},{"value":"other","label":"Other"}],"validation":{"required":true}},{"id":"package_type_other","type":"text","label":"Describe the package","validation":{"required":true},"showIf":[{"field":"package.package_type","operator":"eq","value":"other"}]},{"id":"package_drawing","type":"file","label":"Package drawing","accept":".pdf,.doc,.docx,.png,.jpg","validation":{"required":false},"showIf":[{"field":"package.package_type","operator":"eq","value":"other"}]},{"id":"backside_components","type":"radio","label":"Are there components on the backside of the board?","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}],"validation":{"required":true},"showIf":[{"field":"package.package_type","operator":"eq","value":"cob"}]},{"id":"provider","type":"radio","label":"Who provides the substrates?","options":[{"value":"qp","label":"QP"},{"value":"customer","label":"Customer"}],"validation":{"required":true},"showIf":[{"field":"package.package_type","operator":"eq","value":"bga"}]},{"id":"decapsulation","type":"radio","label":"Requires decapsulation?","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}],"validation":{"required":true},"showIf":[{"field":"package.package_type","operator":"eq","value":"bga"},{"field":"package.provider","operator":"eq","value":"customer"}]},{"id":"outline_drawing_number","type":"text","label":"Outline drawing number","validation":{"required":true},"showIf":[{"field":"package.package_type","operator":"eq","value":"bga"}]},{"id":"outline_drawing","type":"file","label":"Outline drawing","accept":".pdf,.doc,.docx,.png,.jpg","validation":{"required":true},"showIf":[{"field":"package.package_type","operator":"eq","value":"bga"}]},{"id":"package_size","type":"unit","label":"Package size","units":[{"value":"um","label":"µm"},{"value":"mm","label":"mm"},{"value":"mil","label":"mil"}],"validation":{"required":true},"showIf":[{"field":"package.package_type","operator":"eq","value":"bga"}]},{"id":"bga_balling","type":"radio","label":"Balling required?","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}],"validation":{"required":true},"showIf":[{"field":"package.package_type","operator":"eq","value":"bga"}]},{"id":"ball_composition","type":"text","label":"Ball composition","validation":{"required":true},"showIf":[{"field":"package.package_type","operator":"eq","value":"bga"},{"field":"package.bga_balling","operator":"eq","value":"yes"}]},{"id":"ball_size","type":"unit","label":"Ball size","units":[{"value":"um","label":"µm"},{"value":"mm","label":"mm"},{"value":"mil","label":"mil"}],"validation":{"required":true},"showIf":[{"field":"package.package_type","operator":"eq","value":"bga"},{"field":"package.bga_balling","operator":"eq","value":"yes"}]},{"id":"pitch","type":"unit","label":"Bump or lead pitch","units":[{"value":"um","label":"µm"},{"value":"mm","label":"mm"},{"value":"mil","label":"mil"}],"validation":{"required":true}},{"id":"die_per_package","type":"number","label":"Die per package","validation":{"required":true,"min":1}},{"id":"connection_count","type":"number","label":"Bump or wire count","validation":{"required":true,"min":1}},{"id":"package_quantity","type":"number","label":"Quantity","validation":{"required":true,"min":1}},{"id":"package_description","type":"text","label":"Package description","validation":{"required":true}},{"id":"photos","type":"radio","label":"Photos during assembly?","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}],"validation":{"required":true}},{"id":"first_article","type":"radio","label":"First article approval?","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}],"validation":{"required":true}}]}]}'::jsonb),
    ('bga-flip-chip', 'Flip chip', 'Flip chip details. Left out for now: checking the method against bump metal, temperature limit and delivery speed (rules layer; QP to say warning or block).', '{"steps":[{"id":"flip_chip","title":"Flip chip","fields":[{"id":"bump_metallurgy","type":"radio","label":"Bump metallurgy","options":[{"value":"leaded","label":"Leaded"},{"value":"lead_free","label":"Lead-free"},{"value":"gold","label":"Gold"},{"value":"cu_pillar","label":"Cu pillar with SAC tip"},{"value":"other","label":"Other"}],"validation":{"required":true}},{"id":"bump_diameter","type":"unit","label":"Bump diameter","units":[{"value":"um","label":"µm"},{"value":"mm","label":"mm"},{"value":"mil","label":"mil"}],"validation":{"required":true}},{"id":"bump_height","type":"unit","label":"Bump height","units":[{"value":"um","label":"µm"},{"value":"mm","label":"mm"},{"value":"mil","label":"mil"}],"validation":{"required":true}},{"id":"orientation_drawing","type":"file","label":"Drawing with bumped die orientation and pin 1","accept":".pdf,.doc,.docx,.png,.jpg","validation":{"required":true}},{"id":"underfill","type":"radio","label":"Underfill required?","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}],"validation":{"required":true}},{"id":"temperature_limit","type":"radio","label":"Temperature constraints?","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}],"validation":{"required":true}},{"id":"max_temperature","type":"number","label":"Maximum temperature (°C)","validation":{"required":true,"min":1},"showIf":[{"field":"flip_chip.temperature_limit","operator":"eq","value":"yes"}]},{"id":"flip_chip_method","type":"radio","label":"Flip chip method","options":[{"value":"thermocompression","label":"Thermocompression (280 °C or more, gold bumps)"},{"value":"thermosonic","label":"Thermosonic (150 to 180 °C, gold bumps, 4 to 6 weeks)"},{"value":"eutectic","label":"Eutectic (solder balls)"}],"validation":{"required":true}}]}]}'::jsonb),
    ('bga-smt', 'SMT', 'Surface mount components for the build.', '{"steps":[{"id":"smt","title":"SMT","fields":[{"id":"components_provider","type":"radio","label":"Components provided by","options":[{"value":"qp","label":"QP"},{"value":"customer","label":"Customer"}],"validation":{"required":true}},{"id":"bill_of_materials","type":"file","label":"Bill of materials","accept":".pdf,.doc,.docx,.png,.jpg","validation":{"required":true}},{"id":"layout_diagram","type":"file","label":"Layout diagram","accept":".pdf,.doc,.docx,.png,.jpg","validation":{"required":true}}]}]}'::jsonb)
    ) AS t(slug, name, description, schema)
  LOOP
    SELECT * INTO f FROM form_schemas
    WHERE slug = r.slug AND kind = 'module' AND deleted_at IS NULL;
    CONTINUE WHEN NOT FOUND;
    CONTINUE WHEN f.schema = r.schema AND f.description IS NOT DISTINCT FROM r.description;

    PERFORM update_form_schema_with_version(
      f.id, f.name, r.description, f.version, r.schema, f.created_by,
      'Assembly type first, package type branches (#250)', f.document_number, f.document_revision
    );
  END LOOP;

  -- Every listed field of a module goes into one new revision.
  FOR m IN SELECT DISTINCT slug FROM (VALUES ('wire-bond')) AS t(slug) LOOP
    SELECT * INTO f FROM form_schemas
    WHERE slug = m.slug AND kind = 'module' AND deleted_at IS NULL;
    CONTINUE WHEN NOT FOUND;
    new_schema := f.schema;

    FOR r IN
      SELECT * FROM (VALUES
    ('wire-bond', 'bonding', 'die_attach_decap', '{"id":"die_attach_decap","type":"radio","label":"Die attach","options":[{"value":"qmi_529ht","label":"QMI 529HT"},{"value":"epoxy_84_3","label":"84-3"}],"validation":{"required":true},"helpText":"Decapsulated packages allow these two die attach materials only.","showIf":{"logic":"OR","rules":[{"logic":"AND","rules":[{"field":"build.package.package.decapsulation","operator":"eq","value":"yes"},{"field":"build.meta.type","operator":"neq","value":"bgaFcCob"}]},{"logic":"AND","rules":[{"field":"build.package.package.decapsulation","operator":"eq","value":"yes"},{"field":"build.package.package.package_type","operator":"eq","value":"bga"}]}]}}'::jsonb),,
    ('wire-bond', 'bonding', 'die_attach', '{"id":"die_attach","type":"radio","label":"Die attach","options":[{"value":"qmi_529ht","label":"QMI 529HT"},{"value":"epoxy_84_3","label":"84-3"},{"value":"atrox_800hts","label":"Atrox 800HTS"},{"value":"atrox_800ht2v","label":"Atrox 800HT2V"}],"validation":{"required":true},"showIf":{"logic":"OR","rules":[{"field":"build.package.package.decapsulation","operator":"eq","value":"no"},{"field":"build.package.package.provider","operator":"eq","value":"qp"},{"field":"build.meta.type","operator":"eq","value":"overmold"},{"logic":"AND","rules":[{"field":"build.meta.type","operator":"eq","value":"bgaFcCob"},{"field":"build.package.package.package_type","operator":"in","value":["cob","other"]}]}]}}'::jsonb)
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
      'Die attach for COB / PCB and Other boards (#250)', f.document_number, f.document_revision
    );
  END LOOP;
END
$migration$;
