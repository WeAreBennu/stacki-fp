import { test, expect } from '@playwright/test';

// Signed out, only /api/health answers. Every other route refuses with 401
// or 403: never data, and never a 500.
const ID = '00000000-0000-4000-8000-000000000000';

const GUARDED: [method: string, path: string][] = [
  ['GET', '/api/auth/me'],
  ['GET', '/api/profile'],
  ['PUT', '/api/profile'],
  ['GET', '/api/health/detailed'],
  ['GET', '/api/flows/build-sheet'],
  ['GET', '/api/forms'],
  ['POST', '/api/forms/create'],
  ['GET', `/api/forms/${ID}`],
  ['DELETE', `/api/forms/${ID}`],
  ['PUT', `/api/forms/${ID}/update`],
  ['GET', `/api/forms/${ID}/versions`],
  ['POST', `/api/forms/${ID}/rollback`],
  ['GET', `/api/forms/${ID}/permissions`],
  ['POST', `/api/forms/${ID}/permissions`],
  ['DELETE', `/api/forms/${ID}/permissions`],
  ['GET', `/api/forms/${ID}/draft`],
  ['POST', `/api/forms/${ID}/draft`],
  ['POST', `/api/forms/${ID}/submit`],
  ['GET', '/api/submissions'],
  ['POST', '/api/submissions/bulk'],
  ['GET', `/api/submissions/${ID}`],
  ['PATCH', `/api/submissions/${ID}`],
  ['GET', `/api/submissions/${ID}/versions`],
  ['GET', '/api/users'],
  ['POST', '/api/users'],
  ['GET', `/api/users/${ID}`],
  ['PATCH', `/api/users/${ID}`],
  ['DELETE', `/api/users/${ID}`],
  ['POST', `/api/users/${ID}/deactivate`],
  ['GET', '/api/audit'],
  ['GET', `/api/audit/${ID}`],
];

test.describe('API guards (signed out)', () => {
  test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || isMobile, 'API checks run once');

  test('GET /api/health answers without a session', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.status()).toBe(200);
  });

  for (const [method, path] of GUARDED) {
    test(`${method} ${path} refuses a signed-out caller`, async ({ request }) => {
      const res = await request.fetch(path, { method, data: method === 'GET' ? undefined : {} });
      expect([401, 403]).toContain(res.status());
    });
  }
});
