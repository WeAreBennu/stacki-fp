import { describe, it, expect } from 'vitest';
import { checkDatabase, checkEnvironment } from '@/lib/health/healthCheck';
import { createClient } from '@supabase/supabase-js';

describe('Health Check Integration Tests', () => {
  describe('checkDatabase with real Supabase', () => {
    it('should return healthy when connected to local Supabase', async () => {
      const supabase = createClient(
        process.env.SUPABASE_URL || 'http://localhost:8000',
        process.env.SUPABASE_ANON_KEY || ''
      );

      const result = await checkDatabase(supabase);

      expect(result.status).toBe('healthy');
      expect(result.responseTime).toBeGreaterThanOrEqual(0);
      expect(result.error).toBeUndefined();
    });
  });

  describe('checkEnvironment with real env', () => {
    it('should return healthy with actual environment variables', () => {
      const result = checkEnvironment();

      expect(result.status).toBe('healthy');
      expect(result.responseTime).toBeGreaterThanOrEqual(0);
      expect(result.error).toBeUndefined();
    });
  });
});
