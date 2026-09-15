import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { checkEnvironment, checkDatabase, getOverallHealth } from '@/lib/health/healthCheck';
import { createClient } from '@supabase/supabase-js';

describe('Health Check', () => {
  describe('checkEnvironment', () => {
    let originalEnv: NodeJS.ProcessEnv;

    beforeEach(() => {
      originalEnv = { ...process.env };
    });

    afterEach(() => {
      process.env = originalEnv;
    });

    it('should return healthy when required env vars are present', () => {
      const result = checkEnvironment();

      expect(result.status).toBe('healthy');
      expect(result.responseTime).toBeGreaterThanOrEqual(0);
      expect(result.error).toBeUndefined();
    });

    it('should return unhealthy when SUPABASE_URL is missing', () => {
      delete process.env.SUPABASE_URL;

      const result = checkEnvironment();

      expect(result.status).toBe('unhealthy');
      expect(result.responseTime).toBeGreaterThanOrEqual(0);
      expect(result.error).toContain('SUPABASE_URL');
    });

    it('should return unhealthy when SUPABASE_ANON_KEY is missing', () => {
      delete process.env.SUPABASE_ANON_KEY;

      const result = checkEnvironment();

      expect(result.status).toBe('unhealthy');
      expect(result.responseTime).toBeGreaterThanOrEqual(0);
      expect(result.error).toContain('SUPABASE_ANON_KEY');
    });

    it('should return unhealthy when multiple env vars are missing', () => {
      delete process.env.SUPABASE_URL;
      delete process.env.SUPABASE_ANON_KEY;

      const result = checkEnvironment();

      expect(result.status).toBe('unhealthy');
      expect(result.responseTime).toBeGreaterThanOrEqual(0);
      expect(result.error).toContain('SUPABASE_URL');
      expect(result.error).toContain('SUPABASE_ANON_KEY');
    });
  });

  describe('checkDatabase', () => {
    it('should return healthy when database is connected', async () => {
      const mockClient = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue({
              data: [],
              error: null,
            }),
          }),
        }),
      } as any;

      const result = await checkDatabase(mockClient);

      expect(result.status).toBe('healthy');
      expect(result.responseTime).toBeGreaterThanOrEqual(0);
      expect(result.error).toBeUndefined();
    });

    it('should return unhealthy when database connection fails', async () => {
      const mockClient = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue({
              data: null,
              error: { message: 'Connection failed' },
            }),
          }),
        }),
      } as any;

      const result = await checkDatabase(mockClient);

      expect(result.status).toBe('unhealthy');
      expect(result.responseTime).toBeGreaterThanOrEqual(0);
      expect(result.error).toBe('Connection failed');
    });

    it('should return unhealthy when database throws exception', async () => {
      const mockClient = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            limit: vi.fn().mockRejectedValue(new Error('Network error')),
          }),
        }),
      } as any;

      const result = await checkDatabase(mockClient);

      expect(result.status).toBe('unhealthy');
      expect(result.responseTime).toBeGreaterThanOrEqual(0);
      expect(result.error).toBe('Network error');
    });
  });

  describe('getOverallHealth', () => {
    it('should return healthy when all checks pass', async () => {
      const mockClient = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue({
              data: [],
              error: null,
            }),
          }),
        }),
      } as any;

      const result = await getOverallHealth(mockClient, false);

      expect(result.status).toBe('healthy');
      expect(result.timestamp).toBeDefined();
      expect(result.checks).toBeDefined();
      expect(result.checks?.database.status).toBe('healthy');
      expect(result.checks?.environment.status).toBe('healthy');
    });

    it('should return unhealthy when database check fails', async () => {
      const mockClient = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue({
              data: null,
              error: { message: 'DB error' },
            }),
          }),
        }),
      } as any;

      const result = await getOverallHealth(mockClient, false);

      expect(result.status).toBe('unhealthy');
      expect(result.checks?.database.status).toBe('unhealthy');
      expect(result.checks?.environment.status).toBe('healthy');
    });

    it('should return unhealthy when environment check fails', async () => {
      delete process.env.SUPABASE_URL;

      const mockClient = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue({
              data: [],
              error: null,
            }),
          }),
        }),
      } as any;

      const result = await getOverallHealth(mockClient, false);

      expect(result.status).toBe('unhealthy');
      expect(result.checks?.environment.status).toBe('unhealthy');
    });

    it('should use cache when enabled and cache is valid', async () => {
      const mockClient = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue({
              data: [],
              error: null,
            }),
          }),
        }),
      } as any;

      const result1 = await getOverallHealth(mockClient, true);
      const result2 = await getOverallHealth(mockClient, true);

      expect(result1.timestamp).toBe(result2.timestamp);
      expect(mockClient.from).toHaveBeenCalledTimes(1);
    });

    it('should bypass cache when useCache is false', async () => {
      const mockClient = {
        from: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue({
              data: [],
              error: null,
            }),
          }),
        }),
      } as any;

      const result1 = await getOverallHealth(mockClient, false);
      const result2 = await getOverallHealth(mockClient, false);

      expect(mockClient.from).toHaveBeenCalledTimes(2);
    });
  });
});
