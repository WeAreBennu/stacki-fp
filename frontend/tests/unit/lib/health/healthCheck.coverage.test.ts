import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const getEnvVarMock = vi.fn();
vi.mock('@/lib/env/validate', () => ({
  getEnvVar: (...args: unknown[]) => getEnvVarMock(...args),
}));

const createClientMock = vi.fn();
vi.mock('@supabase/supabase-js', () => ({
  createClient: (...args: unknown[]) => createClientMock(...args),
}));

type QueryResult = { error: { message?: string } | null };

function fakeClient(result: QueryResult | (() => never)) {
  const limit = vi.fn(() => {
    if (typeof result === 'function') return result();
    return Promise.resolve(result);
  });
  const select = vi.fn(() => ({ limit }));
  const from = vi.fn(() => ({ select }));
  return { client: { from } as never, from, select, limit };
}

describe('healthCheck (coverage)', () => {
  let mod: typeof import('@/lib/health/healthCheck');

  beforeEach(async () => {
    vi.resetModules();
    getEnvVarMock.mockReset();
    createClientMock.mockReset();
    mod = await import('@/lib/health/healthCheck');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('checkEnvironment', () => {
    it('is healthy when both required variables are set', () => {
      getEnvVarMock.mockImplementation((key: string) => `value-of-${key}`);
      const result = mod.checkEnvironment();
      expect(result.status).toBe('healthy');
      expect(result.error).toBeUndefined();
      expect(typeof result.responseTime).toBe('number');
    });

    it('lists every missing variable', () => {
      getEnvVarMock.mockReturnValue('');
      const result = mod.checkEnvironment();
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe(
        'Missing environment variables: PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY'
      );
    });

    it('reports a missing service role key, the one runtime secret', () => {
      getEnvVarMock.mockImplementation((key: string) =>
        key === 'SUPABASE_SERVICE_ROLE_KEY' ? '' : 'set'
      );
      expect(mod.checkEnvironment().error).toBe(
        'Missing environment variables: SUPABASE_SERVICE_ROLE_KEY'
      );
    });

    it('reports only the variable that is missing', () => {
      getEnvVarMock.mockImplementation((key: string) =>
        key === 'PUBLIC_SUPABASE_ANON_KEY' ? '' : 'set'
      );
      expect(mod.checkEnvironment().error).toBe(
        'Missing environment variables: PUBLIC_SUPABASE_ANON_KEY'
      );
    });

    it('returns unhealthy with the error message when reading env throws', () => {
      getEnvVarMock.mockImplementation(() => {
        throw new Error('env exploded');
      });
      const result = mod.checkEnvironment();
      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('env exploded');
    });

    it('returns a generic message when a non-Error is thrown', () => {
      getEnvVarMock.mockImplementation(() => {
        throw 'boom';
      });
      expect(mod.checkEnvironment().error).toBe('Unknown error');
    });
  });

  describe('checkDatabase', () => {
    it('uses the supplied client and reports healthy', async () => {
      const { client, from, select, limit } = fakeClient({ error: null });
      const result = await mod.checkDatabase(client);
      expect(result.status).toBe('healthy');
      expect(from).toHaveBeenCalledWith('build_sheets');
      expect(select).toHaveBeenCalledWith('id');
      expect(limit).toHaveBeenCalledWith(1);
      expect(createClientMock).not.toHaveBeenCalled();
    });

    it('creates a client from env when none is supplied', async () => {
      getEnvVarMock.mockImplementation((key: string) => `v-${key}`);
      const { client } = fakeClient({ error: null });
      createClientMock.mockReturnValue(client);
      const result = await mod.checkDatabase();
      expect(createClientMock).toHaveBeenCalledWith(
        'v-PUBLIC_SUPABASE_URL',
        'v-PUBLIC_SUPABASE_ANON_KEY'
      );
      expect(result.status).toBe('healthy');
    });

    it('reports the query error message', async () => {
      const { client } = fakeClient({ error: { message: 'relation missing' } });
      const result = await mod.checkDatabase(client);
      expect(result).toMatchObject({ status: 'unhealthy', error: 'relation missing' });
    });

    it('falls back to a default message when the query error has none', async () => {
      const { client } = fakeClient({ error: {} });
      const result = await mod.checkDatabase(client);
      expect(result).toMatchObject({ status: 'unhealthy', error: 'Database query failed' });
    });

    it('reports thrown Error messages', async () => {
      const { client } = fakeClient(() => {
        throw new Error('socket hang up');
      });
      const result = await mod.checkDatabase(client);
      expect(result).toMatchObject({ status: 'unhealthy', error: 'socket hang up' });
    });

    it('reports a default message when a non-Error is thrown', async () => {
      const { client } = fakeClient(() => {
        throw 'nope';
      });
      const result = await mod.checkDatabase(client);
      expect(result).toMatchObject({
        status: 'unhealthy',
        error: 'Database connection failed',
      });
    });
  });

  describe('getOverallHealth', () => {
    beforeEach(() => {
      getEnvVarMock.mockImplementation((key: string) => `v-${key}`);
    });

    it('is healthy when environment and database are healthy', async () => {
      const { client } = fakeClient({ error: null });
      const result = await mod.getOverallHealth(client, false);
      expect(result.status).toBe('healthy');
      expect(result.checks?.database.status).toBe('healthy');
      expect(result.checks?.environment.status).toBe('healthy');
      expect(new Date(result.timestamp).toString()).not.toBe('Invalid Date');
    });

    it('is unhealthy when the database fails', async () => {
      const { client } = fakeClient({ error: { message: 'down' } });
      const result = await mod.getOverallHealth(client, false);
      expect(result.status).toBe('unhealthy');
      expect(result.checks?.database.error).toBe('down');
    });

    it('is unhealthy when the environment is missing variables', async () => {
      getEnvVarMock.mockReturnValue('');
      const { client } = fakeClient({ error: null });
      const result = await mod.getOverallHealth(client, false);
      expect(result.status).toBe('unhealthy');
      expect(result.checks?.environment.status).toBe('unhealthy');
    });

    it('serves the cached result on the second call within the TTL', async () => {
      const { client, from } = fakeClient({ error: null });
      const first = await mod.getOverallHealth(client);
      const second = await mod.getOverallHealth(client);
      expect(second).toBe(first);
      expect(from).toHaveBeenCalledTimes(1);
    });

    it('bypasses the cache when useCache is false', async () => {
      const { client, from } = fakeClient({ error: null });
      await mod.getOverallHealth(client);
      await mod.getOverallHealth(client, false);
      expect(from).toHaveBeenCalledTimes(2);
    });

    it('recomputes once the cache has expired', async () => {
      const now = vi.spyOn(Date, 'now');
      now.mockReturnValue(1_000_000);
      const { client, from } = fakeClient({ error: null });
      await mod.getOverallHealth(client);
      now.mockReturnValue(1_000_000 + 31_000);
      await mod.getOverallHealth(client);
      expect(from).toHaveBeenCalledTimes(2);
    });
  });
});
