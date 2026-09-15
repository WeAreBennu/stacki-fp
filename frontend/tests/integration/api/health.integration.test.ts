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

  describe('GET /api/health/detailed', () => {
    it('should return 200 and detailed status when all checks pass', async () => {
      const response = await fetch(`${BASE_URL}/api/health/detailed`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.status).toBe('healthy');
      expect(data.timestamp).toBeDefined();
      expect(data.checks).toBeDefined();
      expect(data.checks.database).toBeDefined();
      expect(data.checks.environment).toBeDefined();
    });

    it('should include response times for each check', async () => {
      const response = await fetch(`${BASE_URL}/api/health/detailed`);
      const data = await response.json();

      expect(data.checks.database.responseTime).toBeGreaterThanOrEqual(0);
      expect(data.checks.environment.responseTime).toBeGreaterThanOrEqual(0);
    });

    it('should return JSON content type', async () => {
      const response = await fetch(`${BASE_URL}/api/health/detailed`);

      expect(response.headers.get('content-type')).toContain('application/json');
    });
  });
});
