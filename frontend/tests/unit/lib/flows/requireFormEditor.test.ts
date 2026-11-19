import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  getFormSchema: vi.fn(),
}));

import { canEditForm, requireFormEditor, flowGuardError, flowRowError } from '@/lib/flows/requireFormEditor';
import { getFormSchema } from '@/lib/forms/formService';

const admin = { id: 'adm-1', email: 'adm@example.com', role: 'admin' };
const developer = { id: 'dev-1', email: 'dev@example.com', role: 'developer' };
const client = { id: 'cli-1', email: 'cli@example.com', role: 'client' };

const schema = (kind: string) => ({ id: 'form-1', slug: 'my-form', kind }) as any;

describe('requireFormEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated, without loading the schema', async () => {
    const result = await requireFormEditor({ user: null } as any, 'form-1');
    expect(result).toBeInstanceOf(Response);
    expect((result as Response).status).toBe(401);
    expect(getFormSchema).not.toHaveBeenCalled();
  });

  it('returns 403 for a client', async () => {
    const result = await requireFormEditor({ user: client } as any, 'form-1');
    expect((result as Response).status).toBe(403);
    expect(getFormSchema).not.toHaveBeenCalled();
  });

  it('returns 404 Form not found when the schema does not exist', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(null);
    const result = (await requireFormEditor({ user: developer } as any, 'form-1')) as Response;
    expect(result.status).toBe(404);
    expect(await result.json()).toEqual({ error: 'Form not found' });
  });

  it('returns 403 for a developer on an ordinary form row', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema('form'));
    const result = (await requireFormEditor({ user: developer } as any, 'form-1')) as Response;
    expect(result.status).toBe(403);
    expect(getFormSchema).toHaveBeenCalledWith('form-1');
  });

  it('treats a row without a kind as an ordinary form', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema(undefined as any));
    const result = (await requireFormEditor({ user: developer } as any, 'form-1')) as Response;
    expect(result.status).toBe(403);
  });

  it('lets a developer edit a module or flow row', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema('module'));
    expect(await requireFormEditor({ user: developer } as any, 'form-1')).toMatchObject({ user: developer });
    vi.mocked(getFormSchema).mockResolvedValue(schema('flow'));
    expect(await requireFormEditor({ user: developer } as any, 'form-1')).toMatchObject({ user: developer });
  });

  it('lets an admin edit a module', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema('module'));
    const result = await requireFormEditor({ user: admin } as any, 'form-1');
    expect(result).toEqual({ user: admin, schema: schema('module') });
  });

  it('returns 403 Forbidden for an admin on a form row', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema('form'));
    const result = (await requireFormEditor({ user: admin } as any, 'form-1')) as Response;
    expect(result.status).toBe(403);
    expect(await result.json()).toEqual({ error: 'Forbidden: insufficient role' });
  });

  it('returns 403 for an admin on a flow row', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema('flow'));
    const result = (await requireFormEditor({ user: admin } as any, 'form-1')) as Response;
    expect(result.status).toBe(403);
  });
});

describe('canEditForm', () => {
  it.each([
    ['developer', 'module', true],
    ['developer', 'flow', true],
    ['developer', 'form', false],
    ['admin', 'module', true],
    ['admin', 'flow', false],
    ['admin', 'form', false],
    ['client', 'module', false],
    ['client', 'flow', false],
  ] as const)('%s on a %s row: %s', (role, kind, expected) => {
    expect(canEditForm(role, kind)).toBe(expected);
  });
});

describe('flowRowError', () => {
  it('is a JSON 400 for the flow row', async () => {
    const response = flowRowError({ kind: 'flow' }) as Response;
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'The build sheet flow is defined in code' });
  });

  it.each(['module', 'form', undefined] as const)('is null for a %s row', (kind) => {
    expect(flowRowError({ kind })).toBeNull();
  });
});

describe("flowGuardError", () => {
  const steps = [{ id: "package", title: "Package", fields: [] }] as any;

  it("is null for a form row, even one with a flow slug", () => {
    expect(flowGuardError({ kind: "form", slug: "bga-package" } as any, steps)).toBeNull();
  });

  it("is null for a module the flow does not guard", () => {
    expect(flowGuardError({ kind: "module", slug: "custom-module" } as any, steps)).toBeNull();
  });

  it("is null for a guarded module whose fields are all still present", () => {
    const kept = [
      {
        id: "package",
        title: "Package",
        fields: [
          { id: "assembly_type", type: "checkbox", options: [{ value: "wire_bond" }, { value: "flip_chip" }, { value: "smt" }] },
          { id: "provider", type: "radio", options: [{ value: "qp" }, { value: "customer" }] },
          { id: "decapsulation", type: "radio", options: [{ value: "yes" }, { value: "no" }] },
          { id: "package_quantity", type: "number" },
        ],
      },
    ] as any;
    expect(flowGuardError({ kind: "module", slug: "bga-package" } as any, kept)).toBeNull();
  });

  it("returns a 400 listing the violations for a guarded module", async () => {
    const response = flowGuardError({ kind: "module", slug: "bga-package" } as any, steps) as Response;
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.violations).toHaveLength(4);
    expect(body.error).toMatch(/^Used by the build sheet flow: /);
  });
});
