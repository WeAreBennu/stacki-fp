import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const QA_DIR = resolve(process.cwd(), 'tests/e2e/qa');
const ORIGINAL_PW_QA = process.env.PW_QA;

afterEach(() => {
  if (ORIGINAL_PW_QA === undefined) delete process.env.PW_QA;
  else process.env.PW_QA = ORIGINAL_PW_QA;
  vi.resetModules();
});

async function loadConfig(pwQa?: '1' | 'browsers') {
  vi.resetModules();
  if (pwQa === undefined) delete process.env.PW_QA;
  else process.env.PW_QA = pwQa;
  const mod = await import('../../../playwright.config');
  return mod.default;
}

type Project = { name?: string; testMatch?: unknown; dependencies?: string[]; use?: { contextOptions?: object } };
const named = (projects: Project[]) => new Map(projects.map((project) => [project.name, project]));

const SPECS = ['13-build-sheet-flow.spec.ts', '19-submission-history.spec.ts'];

describe('playwright.config.ts QA projects (#172)', () => {
  it('runs the core customer specs in Firefox, WebKit and on two phones, one at a time', async () => {
    const config = await loadConfig('browsers');
    const projects = named(config.projects as Project[]);

    expect([...projects.keys()]).toEqual(['qa-setup', 'qa-firefox', 'qa-webkit', 'qa-mobile-chrome', 'qa-mobile-safari']);
    expect(config.workers).toBe(1);
    for (const [name, { testMatch, dependencies, use }] of projects) {
      if (name === 'qa-setup') continue;
      expect(dependencies).toEqual(['qa-setup']);
      expect(use?.contextOptions).toEqual({ reducedMotion: 'reduce' });
      const files = readdirSync(QA_DIR).filter((file) => (testMatch as RegExp[]).some((pattern) => pattern.test(file)));
      expect(files.sort()).toEqual(SPECS);
    }
  });

  it('keeps the full QA run in Desktop Chrome, with email links last', async () => {
    const projects = named((await loadConfig('1')).projects as Project[]);
    expect([...projects.keys()]).toEqual(['qa-setup', 'qa', 'qa-email-link']);
    expect(projects.get('qa-email-link')?.dependencies).toEqual(['qa']);
  });

  it('leaves the QA projects out of the default run', async () => {
    const names = [...named((await loadConfig()).projects as Project[]).keys()];
    expect(names).toEqual(['chromium', 'firefox', 'webkit', 'Mobile Chrome', 'Mobile Safari']);
  });
});
