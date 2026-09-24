import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';
import { createServerClient } from '@/lib/db/supabase';

// form_schemas.created_by and form_drafts.user_id have real foreign
// keys to profiles(id) -> auth.users(id). CI only starts db/kong/rest
// (no auth service) and PostgREST doesn't expose the auth schema, so
// there's no way to create a real user through the REST client alone.
// Connect directly to Postgres just to seed one auth.users + profiles
// row these tests can reference.
const sql = postgres('postgresql://postgres:postgres@localhost:5432/postgres');

const TEST_USER_ID = '11111111-1111-1111-1111-111111111111';

describe('form_schemas and form_drafts Integration Tests', () => {
  let supabase: ReturnType<typeof createServerClient>;
  let testFormId: string;

  beforeAll(async () => {
    supabase = createServerClient();

    await sql`
      INSERT INTO auth.users (id, email)
      VALUES (${TEST_USER_ID}, 'test-developer@qp.local')
      ON CONFLICT (id) DO NOTHING
    `;
    await sql`
      INSERT INTO profiles (id, role, email)
      VALUES (${TEST_USER_ID}, 'developer', 'test-developer@qp.local')
      ON CONFLICT (id) DO NOTHING
    `;
  });

  afterAll(async () => {
    // Dependency order: build_sheets/form_drafts reference form_schemas,
    // form_schemas.created_by and form_drafts.user_id reference profiles.
    // Scoped to this suite's user: an unscoped delete here wiped every form
    // and draft in whatever database the suite ran against (local dev data).
    await supabase.from('build_sheets').delete().eq('user_id', TEST_USER_ID);
    await supabase.from('form_drafts').delete().eq('user_id', TEST_USER_ID);
    await supabase.from('form_schemas').delete().eq('created_by', TEST_USER_ID);
    await sql`DELETE FROM profiles WHERE id = ${TEST_USER_ID}`;
    await sql`DELETE FROM auth.users WHERE id = ${TEST_USER_ID}`;
    await sql.end();
  });

  describe('form_schemas table', () => {
    it('should exist with correct columns', async () => {
      const { data, error } = await supabase.from('form_schemas').select('*').limit(0);

      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    it('should create a schema with a JSONB steps payload', async () => {
      const { data, error } = await supabase
        .from('form_schemas')
        .insert({
          name: 'Test Form',
          slug: `test-form-${crypto.randomUUID()}`,
          description: 'A test form schema',
          version: 1,
          schema: { steps: [{ id: 'step_1', title: 'Step 1', fields: [] }] },
          created_by: TEST_USER_ID,
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data?.id).toBeDefined();
      expect(data?.schema.steps).toHaveLength(1);

      testFormId = data!.id;
    });

    it('should auto-set created_at and updated_at', async () => {
      const { data, error } = await supabase
        .from('form_schemas')
        .select('created_at, updated_at')
        .eq('id', testFormId)
        .single();

      expect(error).toBeNull();
      expect(data?.created_at).toBeDefined();
      expect(data?.updated_at).toBeDefined();
    });

    it('should reject a created_by that has no matching profile', async () => {
      const { error } = await supabase.from('form_schemas').insert({
        name: 'Orphan Form',
        slug: `orphan-form-${crypto.randomUUID()}`,
        version: 1,
        schema: { steps: [] },
        created_by: '00000000-0000-0000-0000-000000000099',
      });

      expect(error).not.toBeNull();
      expect(error?.message).toContain('foreign key constraint');
    });

    it('should require a non-null schema', async () => {
      const { error } = await supabase.from('form_schemas').insert({
        name: 'No Schema Form',
        slug: `no-schema-form-${crypto.randomUUID()}`,
        version: 1,
        created_by: TEST_USER_ID,
      });

      expect(error).not.toBeNull();
      expect(error?.message).toContain('null value');
    });

    it('should soft-delete via deleted_at', async () => {
      const { data: created } = await supabase
        .from('form_schemas')
        .insert({
          name: 'Soft Delete Test',
          slug: `soft-delete-test-${crypto.randomUUID()}`,
          version: 1,
          schema: { steps: [] },
          created_by: TEST_USER_ID,
        })
        .select()
        .single();

      const { error } = await supabase
        .from('form_schemas')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', created!.id);

      expect(error).toBeNull();

      const { data: fetched } = await supabase
        .from('form_schemas')
        .select('deleted_at')
        .eq('id', created!.id)
        .single();

      expect(fetched?.deleted_at).not.toBeNull();
    });
  });

  describe('form_drafts table', () => {
    it('should exist with correct columns', async () => {
      const { data, error } = await supabase.from('form_drafts').select('*').limit(0);

      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    it('should create a draft linked to a form and user', async () => {
      const { data, error } = await supabase
        .from('form_drafts')
        .insert({
          form_id: testFormId,
          user_id: TEST_USER_ID,
          current_step: 0,
          completed_steps: [],
          data: { step_1: { field_1: 'value' } },
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data?.form_id).toBe(testFormId);
      expect(data?.last_saved_at).toBeDefined();
    });

    it('should enforce one draft per (form, user)', async () => {
      const { error } = await supabase.from('form_drafts').insert({
        form_id: testFormId,
        user_id: TEST_USER_ID,
        current_step: 0,
        completed_steps: [],
        data: {},
      });

      expect(error).not.toBeNull();
      expect(error?.message).toContain('duplicate key');
    });

    it('should update last_saved_at on save', async () => {
      const { data: before } = await supabase
        .from('form_drafts')
        .select('last_saved_at')
        .eq('form_id', testFormId)
        .eq('user_id', TEST_USER_ID)
        .single();

      await new Promise((resolve) => setTimeout(resolve, 10));

      const { error } = await supabase
        .from('form_drafts')
        .update({ current_step: 1 })
        .eq('form_id', testFormId)
        .eq('user_id', TEST_USER_ID);

      expect(error).toBeNull();

      const { data: after } = await supabase
        .from('form_drafts')
        .select('last_saved_at')
        .eq('form_id', testFormId)
        .eq('user_id', TEST_USER_ID)
        .single();

      expect(new Date(after!.last_saved_at).getTime()).toBeGreaterThan(
        new Date(before!.last_saved_at).getTime()
      );
    });

    it('should cascade-delete drafts when the form schema is deleted', async () => {
      const { data: form } = await supabase
        .from('form_schemas')
        .insert({
          name: 'Cascade Test Form',
          slug: `cascade-test-form-${crypto.randomUUID()}`,
          version: 1,
          schema: { steps: [] },
          created_by: TEST_USER_ID,
        })
        .select()
        .single();

      await supabase.from('form_drafts').insert({
        form_id: form!.id,
        user_id: TEST_USER_ID,
        current_step: 0,
        completed_steps: [],
        data: {},
      });

      await supabase.from('form_schemas').delete().eq('id', form!.id);

      const { data: orphanedDrafts } = await supabase
        .from('form_drafts')
        .select('*')
        .eq('form_id', form!.id);

      expect(orphanedDrafts).toHaveLength(0);
    });
  });

  describe('build_sheets.form_schema_id', () => {
    it('should accept a form_schema_id referencing form_schemas', async () => {
      const { data, error } = await supabase
        .from('build_sheets')
        .insert({
          user_id: TEST_USER_ID,
          form_id: 'test-form',
          form_data: { test: 'data' },
          status: 'draft',
          form_schema_id: testFormId,
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data?.form_schema_id).toBe(testFormId);
    });
  });
});
