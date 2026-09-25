import { describe, it, expect, vi, beforeEach } from 'vitest';

const { getItarMarking, setItarMarking } = vi.hoisted(() => ({ getItarMarking: vi.fn(), setItarMarking: vi.fn() }));
vi.mock('@/lib/confidential/marking', () => ({ getItarMarking, setItarMarking }));

import { GET, PUT } from '@/pages/api/settings/itar-marking';

const admin = { id: 'admin-1', email: 'a@b.com', role: 'admin', usPerson: true };

const ctx = (user: unknown, body?: unknown) =>
  ({
    locals: { user },
    request: new Request('http://localhost/api/settings/itar-marking', {
      method: 'PUT',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  }) as any;

describe('GET /api/settings/itar-marking', () => {
  beforeEach(() => vi.clearAllMocks());

  it('requires a signed-in user', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns the marking to any signed-in user', async () => {
    getItarMarking.mockResolvedValue('MARKING');
    const response = await GET(ctx({ ...admin, role: 'client' }));
    expect(await response.json()).toEqual({ value: 'MARKING' });
  });
});

describe('PUT /api/settings/itar-marking', () => {
  beforeEach(() => vi.clearAllMocks());

  it('is for admins only', async () => {
    expect((await PUT(ctx(null, { value: 'x' }))).status).toBe(401);
    expect((await PUT(ctx({ ...admin, role: 'developer' }, { value: 'x' }))).status).toBe(403);
    expect(setItarMarking).not.toHaveBeenCalled();
  });

  it('rejects empty, oversized, extra or malformed input', async () => {
    const empty = await PUT(ctx(admin, { value: '   ' }));
    expect(empty.status).toBe(400);
    expect((await empty.json()).error).toBe('Marking text is required');
    expect((await PUT(ctx(admin, { value: 'x'.repeat(4001) }))).status).toBe(400);
    expect((await PUT(ctx(admin, { value: 'x', key: 'other' }))).status).toBe(400);
    expect((await PUT(ctx(admin, '{bad'))).status).toBe(400);
    expect(setItarMarking).not.toHaveBeenCalled();
  });

  it('saves the trimmed text as the calling admin', async () => {
    setItarMarking.mockResolvedValue('New marking');
    const response = await PUT(ctx(admin, { value: '  New marking  ' }));
    expect(await response.json()).toEqual({ value: 'New marking' });
    expect(setItarMarking).toHaveBeenCalledWith('New marking', 'admin-1');
  });

  it('returns 500 without leaking the error', async () => {
    setItarMarking.mockRejectedValue(new Error('db: secret'));
    const response = await PUT(ctx(admin, { value: 'x' }));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('secret');
  });
});
