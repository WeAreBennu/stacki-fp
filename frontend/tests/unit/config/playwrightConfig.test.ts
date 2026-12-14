import { afterEach, describe, expect, it, vi } from 'vitest';

const ORIGINAL_PW_QA = process.env.PW_QA;

afterEach(() => {
  if (ORIGINAL_PW_QA === undefined) delete process.env.PW_QA;
  else process.env.PW_QA = ORIGINAL_PW_QA;
  vi.resetModules();
});

async function loadConfig(pwQa?: string) {
  vi.resetModules();
  if (pwQa === undefined) delete process.env.PW_QA;
  else process.env.PW_QA = pwQa;
  const mod = await import('../../../playwright.config');
  return mod.default;
}

describe('playwright.config.ts QA cross-browser and mobile coverage (#172)', () => {
  it('defines Firefox, WebKit, Pixel 5, and iPhone 12 QA projects for core customer flows', async () => {
    const config = await loadConfig('1');
    const projects = config.projects ?? [];
    const byName = new Map(projects.map((p) => [p.name, p]));

    const crossBrowserNames = ['qa-firefox', 'qa-webkit', 'qa-mobile-chrome', 'qa-mobile-safari'];
    for (const name of crossBrowserNames) {
      const project = byName.get(name);
      expect(project, `missing project ${name}`).toBeDefined();
      expect(project?.dependencies).toEqual(['qa-setup']);
      const matches = Array.isArray(project?.testMatch) ? project.testMatch : [project?.testMatch];
      const testFiles = ['05-fill-submit.spec.ts', '13-build-sheet-flow.spec.ts', '19-submission-history.spec.ts'];
      for (const file of testFiles) {
        expect(matches.some((pattern) => pattern instanceof RegExp && pattern.test(file))).toBe(true);
      }
    }

    const emailLink = byName.get('qa-email-link');
    expect(emailLink?.dependencies).toEqual(['qa', ...crossBrowserNames]);
  });
});
