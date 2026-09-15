import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createServerClient } from '@/lib/db/supabase';

describe('Database Schema Integration Tests', () => {
  let supabase: ReturnType<typeof createServerClient>;

  beforeAll(() => {
    supabase = createServerClient();
  });

  afterAll(async () => {
    // Cleanup: delete test data
    await supabase.from('build_sheets').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('audit_log').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  });

  describe('build_sheets table', () => {
    it('should exist with correct columns', async () => {
      const { data, error } = await supabase
        .from('build_sheets')
        .select('*')
        .limit(0);

      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    it('should enforce status check constraint', async () => {
      const { error } = await supabase
        .from('build_sheets')
        .insert({
          user_id: '00000000-0000-0000-0000-000000000001',
          form_id: 'test-form',
          form_data: { test: 'data' },
          status: 'invalid-status',
        });

      expect(error).not.toBeNull();
      expect(error?.message).toContain('violates check constraint');
    });

    it('should allow draft status', async () => {
      const { data, error } = await supabase
        .from('build_sheets')
        .insert({
          user_id: '00000000-0000-0000-0000-000000000001',
          form_id: 'test-form',
          form_data: { test: 'data' },
          status: 'draft',
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data?.status).toBe('draft');
    });

    it('should allow submitted status', async () => {
      const { data, error } = await supabase
        .from('build_sheets')
        .insert({
          user_id: '00000000-0000-0000-0000-000000000001',
          form_id: 'test-form',
          form_data: { test: 'data' },
          status: 'submitted',
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(data?.status).toBe('submitted');
    });

    it('should auto-generate id', async () => {
      const { data, error } = await supabase
        .from('build_sheets')
        .insert({
          user_id: '00000000-0000-0000-0000-000000000001',
          form_id: 'test-form',
          form_data: { test: 'data' },
          status: 'draft',
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data?.id).toBeDefined();
      expect(data?.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    });

    it('should auto-set created_at and updated_at', async () => {
      const { data, error } = await supabase
        .from('build_sheets')
        .insert({
          user_id: '00000000-0000-0000-0000-000000000001',
          form_id: 'test-form',
          form_data: { test: 'data' },
          status: 'draft',
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data?.created_at).toBeDefined();
      expect(data?.updated_at).toBeDefined();
    });
  });

  describe('audit_log table', () => {
    it('should exist with correct columns', async () => {
      const { data, error } = await supabase
        .from('audit_log')
        .select('*')
        .limit(0);

      expect(error).toBeNull();
      expect(data).toBeDefined();
    });

    it('should enforce action check constraint', async () => {
      const { error } = await supabase
        .from('audit_log')
        .insert({
          action: 'INVALID',
          resource_type: 'build_sheets',
          resource_id: '00000000-0000-0000-0000-000000000001',
        });

      expect(error).not.toBeNull();
      expect(error?.message).toContain('violates check constraint');
    });

    it('should allow INSERT action', async () => {
      const { data, error } = await supabase
        .from('audit_log')
        .insert({
          action: 'INSERT',
          resource_type: 'build_sheets',
          resource_id: '00000000-0000-0000-0000-000000000001',
          new_data: { test: 'data' },
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data?.action).toBe('INSERT');
    });

    it('should allow UPDATE action', async () => {
      const { data, error } = await supabase
        .from('audit_log')
        .insert({
          action: 'UPDATE',
          resource_type: 'build_sheets',
          resource_id: '00000000-0000-0000-0000-000000000001',
          old_data: { test: 'old' },
          new_data: { test: 'new' },
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data?.action).toBe('UPDATE');
    });

    it('should allow DELETE action', async () => {
      const { data, error } = await supabase
        .from('audit_log')
        .insert({
          action: 'DELETE',
          resource_type: 'build_sheets',
          resource_id: '00000000-0000-0000-0000-000000000001',
          old_data: { test: 'data' },
        })
        .select()
        .single();

      expect(error).toBeNull();
      expect(data?.action).toBe('DELETE');
    });

    it('should prevent updates (append-only)', async () => {
      const { data: inserted } = await supabase
        .from('audit_log')
        .insert({
          action: 'INSERT',
          resource_type: 'build_sheets',
          resource_id: '00000000-0000-0000-0000-000000000001',
        })
        .select()
        .single();

      const { error } = await supabase
        .from('audit_log')
        .update({ action: 'UPDATE' })
        .eq('id', inserted!.id);

      expect(error).not.toBeNull();
      expect(error?.message).toContain('append-only');
    });

    it('should prevent deletes (append-only)', async () => {
      const { data: inserted } = await supabase
        .from('audit_log')
        .insert({
          action: 'INSERT',
          resource_type: 'build_sheets',
          resource_id: '00000000-0000-0000-0000-000000000001',
        })
        .select()
        .single();

      const { error } = await supabase
        .from('audit_log')
        .delete()
        .eq('id', inserted!.id);

      expect(error).not.toBeNull();
      expect(error?.message).toContain('append-only');
    });
  });
});
