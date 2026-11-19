import { describe, expect, it, vi } from 'vitest';
import {
  createCompanyRequest,
  deleteCompanyRequest,
  listCompaniesRequest,
  updateCompanyRequest,
} from '@/lib/companies/companyRequests';

const reply = (body: unknown, ok = true, status = ok ? 200 : 400) => vi.fn(async () => ({ ok, status, json: async () => body }));

describe('company requests', () => {
  it('posts a new company as JSON and answers the saved row', async () => {
    const fetcher = reply({ id: 'c1' });
    expect(await createCompanyRequest(fetcher, { name: 'Acme' })).toEqual({ ok: true, data: { id: 'c1' } });
    expect(fetcher).toHaveBeenCalledWith('/api/companies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"name":"Acme"}',
    });
  });

  it('patches only the changes', async () => {
    const fetcher = reply({ id: 'c1' });
    await updateCompanyRequest(fetcher, 'c1', { is_active: false });
    expect(fetcher).toHaveBeenCalledWith('/api/companies/c1', expect.objectContaining({ method: 'PATCH', body: '{"is_active":false}' }));
  });

  it('answers a refusal with its message and the error of each named field', async () => {
    const fetcher = reply({ error: 'Another company already has that name', details: [{ path: ['name'], message: 'Taken' }] }, false, 409);
    expect(await createCompanyRequest(fetcher, { name: 'Acme' })).toEqual({
      ok: false,
      message: 'Another company already has that name',
      errors: { name: 'Taken' },
    });
  });

  it('falls back to a general message when the server gave none', async () => {
    expect(await updateCompanyRequest(reply({}, false), 'c1', { name: 'X' })).toEqual({
      ok: false,
      message: 'Could not save the company.',
      errors: {},
    });
  });

  it('deletes, answering nothing on success', async () => {
    const fetcher = reply(null, true, 204);
    expect(await deleteCompanyRequest(fetcher, 'c1')).toEqual({ ok: true, data: undefined });
    expect(fetcher).toHaveBeenCalledWith('/api/companies/c1', { method: 'DELETE' });
  });

  it('lists the companies, and says when the server cannot be reached', async () => {
    expect(await listCompaniesRequest(reply([{ id: 'c1' }]))).toEqual({ ok: true, data: [{ id: 'c1' }] });
    const down = vi.fn(async () => {
      throw new Error('offline');
    });
    expect(await listCompaniesRequest(down)).toEqual({ ok: false, message: 'Could not reach the server. Try again.', errors: {} });
  });
});
