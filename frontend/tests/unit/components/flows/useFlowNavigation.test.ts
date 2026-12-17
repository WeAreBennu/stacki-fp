import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useFlowNavigation } from '@/components/flows/useFlowNavigation';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { navOrder } from '@/lib/flows/navigation';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { answersWith, testModules } from '../../lib/flows/fixtures';

const modules = testModules();

function setup(current: Parameters<typeof useFlowNavigation>[0]['current']) {
  const answers = answersWith({});
  const sections = resolveFlow(BUILD_SHEET_FLOW, modules, answers);
  const order = navOrder(sections, answers);
  const setPosition = vi.fn();
  const setAnswers = vi.fn();
  const hook = renderHook(() =>
    useFlowNavigation({ modules, answers, setAnswers, order, current, setPosition }),
  );
  return { hook, setPosition, setAnswers, sections };
}

describe('useFlowNavigation', () => {
  it('moves to the next section with step zero', () => {
    const { hook, setPosition } = setup('start');
    hook.result.current.goNext();
    expect(setPosition).toHaveBeenCalledWith({ section: 'services', step: 0 });
  });

  it('does nothing past the last section', () => {
    const { hook, setPosition } = setup('review');
    hook.result.current.goNext();
    expect(setPosition).not.toHaveBeenCalled();
  });

  it('moves back to the previous page at step zero', () => {
    const { hook, setPosition } = setup('services');
    hook.result.current.goBack();
    expect(setPosition).toHaveBeenCalledWith({ section: 'start', step: 0 });
  });

  it('does nothing before the first section', () => {
    const { hook, setPosition } = setup('start');
    hook.result.current.goBack();
    expect(setPosition).not.toHaveBeenCalled();
  });

  it('jumps to a section at step zero', () => {
    const { hook, setPosition } = setup('start');
    hook.result.current.jump('furnished');
    expect(setPosition).toHaveBeenCalledWith({ section: 'furnished', step: 0 });
  });

  it('carries over project name when moving into a build via goNext or jump', () => {
    const withProject = {
      ...modules,
      'standard-package': {
        ...modules['standard-package'],
        steps: [{ id: 'package', title: 'Package', fields: [{ id: 'project_name', type: 'text' as const, label: 'Project name' }] }],
      },
    };
    const build = { id: 'b_aaaaaaaaaa', type: 'standard' as const, name: 'Standard 1', dieArrival: 'tape' as const, modules: {} };
    const answers = answersWith({
      services: { waferPrep: true },
      waferPrep: { wafer: { project_name: 'Apollo' } },
      builds: [build],
    });
    const sections = resolveFlow(BUILD_SHEET_FLOW, withProject, answers);
    const order = navOrder(sections, answers);
    const setPosition = vi.fn();
    const setAnswers = vi.fn();
    const { result } = renderHook(() =>
      useFlowNavigation({ modules: withProject, answers, setAnswers, order, current: 'waferPrep', setPosition }),
    );
    result.current.goNext();
    result.current.jump(`build:${build.id}:dieInfo`);
    expect(setAnswers).toHaveBeenCalledTimes(2);
  });
});
