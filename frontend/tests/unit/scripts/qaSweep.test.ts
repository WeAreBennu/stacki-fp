import { describe, expect, it } from 'vitest';
import {
  QA_VERSIONED_FIXTURE, isSweptFormName, isSweptUserEmail, uploadsToSweep,
} from '../../../../scripts/lib/qaSweep';

describe('isSweptUserEmail', () => {
  it.each([
    'e2e-mvsobfx1v0k-client@example.com', // runEmail() in tests/e2e/qa/support/provision.ts
    'E2E-MVSOBFX1V0K-Admin@Example.com',
    'api-muh6yew8@api-test.example.com', // old API integration tests
  ])('sweeps the throwaway account %s', email => expect(isSweptUserEmail(email)).toBe(true));

  it.each([
    'client1@acme.example.com', 'dev1@qp.local', 'admin1@qp.local', // seeded QA accounts
    'e2e-mvsobfx1v0k-client@acme.com', 'someone@example.com', 'e2e@example.com', 'api-x@example.com', '',
  ])('keeps %s', email => expect(isSweptUserEmail(email)).toBe(false));
});

describe('isSweptFormName', () => {
  it.each([
    'e2e-mvsobfx1v0k cross', 'e2e-muf4onsxs7y-versions form', 'API api-muh9zecq renamed',
  ])('sweeps the run-tagged form "%s"', name => expect(isSweptFormName(name)).toBe(true));

  it.each([
    QA_VERSIONED_FIXTURE, 'QP Build Sheet', 'Start', 'All Field Types', 'e2e-', 'my e2e-abc form', 'API docs',
  ])('keeps "%s"', name => expect(isSweptFormName(name)).toBe(false));
});

describe('uploadsToSweep', () => {
  const forms = new Set(['form-a']);
  const users = new Set(['user-gone']);

  it('removes uploads for a form that no longer exists', () => {
    expect(uploadsToSweep(['u1/form-gone/f1/a.png'], forms, users)).toEqual(['u1/form-gone/f1/a.png']);
  });

  it('removes every upload of a swept user, even on a live form', () => {
    expect(uploadsToSweep(['user-gone/form-a/f1/a.png'], forms, users)).toEqual(['user-gone/form-a/f1/a.png']);
  });

  it('removes builder preview uploads, which belong to no form', () => {
    expect(uploadsToSweep(['u1/preview/f1/a.svg'], forms, users)).toEqual(['u1/preview/f1/a.svg']);
  });

  it('keeps uploads on a live form by a kept user, and paths it does not understand', () => {
    expect(uploadsToSweep(['u1/form-a/f1/a.png', 'loose.png'], forms, users)).toEqual([]);
  });
});
