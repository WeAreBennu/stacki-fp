import { describe, it, expect } from 'vitest';

describe('Health API Endpoints Integration Tests', () => {
  const BASE_URL = 'http://localhost:4321';

  describe('GET /api/health', () => {
    it('should return 200 and healthy status when all checks pass', async () => {
      const response = await fetch(`${BASE_URL}/api/health`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.status).toBe('healthy');
      expect(data.timestamp).toBeDefined();
      expect(data.checks).toBeUndefined();
    });

    it('should return JSON content type', async () => {
      const response = await fetch(`${BASE_URL}/api/health`);

      expect(response.headers.get('content-type')).toContain('application/json');
    });
  });

  // Staff only (see src/pages/api/health/detailed.ts); a signed-out caller is refused.
  describe('GET /api/health/detailed', () => {
    it('refuses a signed-out caller with 401 and no report', async () => {
      const response = await fetch(`${BASE_URL}/api/health/detailed`);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.checks).toBeUndefined();
    });
  });
});
