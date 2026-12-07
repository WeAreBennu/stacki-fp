import { describe, it, expect } from 'vitest';
import { buildDuplicateDraft } from '@/lib/flows/duplicate/buildDuplicateDraft';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { testModules, answersWith } from '../fixtures';

function modulesWithInternal() {
  const modules = testModules();
  modules['shared-start'] = {
    ...modules['shared-start'],
    steps: [
      {
        id: 'main',
        title: 'Main',
        fields: [
          { id: 'note', type: 'text', label: 'Note' },
          { id: 'qp_note', type: 'text', label: 'QP note', internal: true },
          { id: 'old', type: 'text', label: 'Old', disabled: true },
        ],
      },
      { id: 'review', title: 'QP review', internal: true, fields: [{ id: 'signed', type: 'text', label: 'Signed' }] },
    ],
  } as any;
  return modules;
}

describe('buildDuplicateDraft', () => {
  it('copies the client answers and opens at the start of the flow', () => {
    const stored = answersWith({ start: { main: { note: 'hello' } }, ending: { main: { note: 'bye' } } });

    const draft = buildDuplicateDraft(BUILD_SHEET_FLOW, testModules(), {
      answers: stored,
      flowVersion: BUILD_SHEET_FLOW.version,
    });

    expect(draft).toEqual({ answers: stored, position: { section: 'start', step: 0 } });
  });

  it('never copies internal or switched-off answers', () => {
    const stored = answersWith({
      start: { main: { note: 'keep', qp_note: 'staff only', old: 'off' }, review: { signed: 'QP' } },
    });

    const draft = buildDuplicateDraft(BUILD_SHEET_FLOW, modulesWithInternal(), {
      answers: stored,
      flowVersion: BUILD_SHEET_FLOW.version,
    });

    expect(draft?.answers.start).toEqual({ main: { note: 'keep' } });
  });

  it('migrates answers from an older flow version (legacy rows count as version 1)', () => {
    // Version 1 kept the assembly type in the BGA package section (#250).
    const modules = { package: { package: { assembly_type: ['wire_bond'] } } };
    const stored = answersWith({
      builds: [{ id: 'b_abcdefghij', type: 'bgaFcCob', name: 'Board', dieArrival: 'tape', modules }] as any,
    });

    const draft = buildDuplicateDraft(BUILD_SHEET_FLOW, testModules(), { answers: stored, flowVersion: null });

    expect(draft?.answers.builds[0].modules.assemblyType).toEqual({ assembly: { assembly_type: ['wire_bond'] } });
  });

  it('returns null when the stored answers are not a build sheet order', () => {
    const draft = buildDuplicateDraft(BUILD_SHEET_FLOW, testModules(), {
      answers: { step1: { field: 'value' } },
      flowVersion: BUILD_SHEET_FLOW.version,
    });

    expect(draft).toBeNull();
  });

  it('returns a fresh position object each time', () => {
    const source = { answers: answersWith({}), flowVersion: BUILD_SHEET_FLOW.version };
    const first = buildDuplicateDraft(BUILD_SHEET_FLOW, testModules(), source);
    const second = buildDuplicateDraft(BUILD_SHEET_FLOW, testModules(), source);
    expect(first?.position).not.toBe(second?.position);
  });
});
