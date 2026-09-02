import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('Supabase client', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('client initialization', () => {
    it('should throw error when SUPABASE_URL is missing', async () => {
      delete process.env.PUBLIC_SUPABASE_URL;
      process.env.PUBLIC_SUPABASE_ANON_KEY = 'test-key';

      await expect(async () => {
        const { createClient } = await import('@/lib/db/supabase');
        createClient();
      }).rejects.toThrow();
    });

    it('should throw error when SUPABASE_ANON_KEY is missing', async () => {
      process.env.PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
      delete process.env.PUBLIC_SUPABASE_ANON_KEY;

      await expect(async () => {
        const { createClient } = await import('@/lib/db/supabase');
        createClient();
      }).rejects.toThrow();
    });

    it('should create client with valid credentials', async () => {
      process.env.PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
      process.env.PUBLIC_SUPABASE_ANON_KEY = 'test-key';

      const { createClient } = await import('@/lib/db/supabase');
      const client = createClient();

      expect(client).toBeDefined();
      expect(client.auth).toBeDefined();
      expect(client.from).toBeDefined();
    });
  });

  describe('createServerClient', () => {
    it('should throw error when SERVICE_ROLE_KEY is missing', async () => {
      process.env.PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;

      await expect(async () => {
        const { createServerClient } = await import('@/lib/db/supabase');
        createServerClient();
      }).rejects.toThrow();
    });

    it('should create server client without session persistence', async () => {
      process.env.PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key';

      const { createServerClient } = await import('@/lib/db/supabase');
      const client = createServerClient();

      expect(client).toBeDefined();
      expect(client.auth).toBeDefined();
      expect(client.from).toBeDefined();
    });
  });
});
