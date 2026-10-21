import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useFlowNavigation, lastStepOf } from '@/components/flows/useFlowNavigation';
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
    useFlowNavigation({ modules, answers, setAnswers, sections, order, current, setPosition }),
  );
  return { hook, setPosition, setAnswers, sections };
}

describe('lastStepOf', () => {
  it('uses the last step of a module section and zero for services, addBuild and unknown paths', () => {
    const sections = resolveFlow(BUILD_SHEET_FLOW, modules, answersWith({}));
    expect(lastStepOf(sections, 'start')).toBe(0);
    expect(lastStepOf(sections, 'services')).toBe(0);
    expect(lastStepOf(sections, 'addBuild')).toBe(0);
    expect(lastStepOf(sections, 'build:none:dieInfo')).toBe(0);
  });
});

describe('useFlowNavigation', () => {
  it('moves to the next section with step zero', () => {
    const { hook, setPosition } = setup('start');
    hook.result.current.goNext();
    expect(setPosition).toHaveBeenCalledWith({ section: 'services', step: 0 });
  });

  it('does nothing past the last section', () => {
    const { hook, setPosition } = setup('ending');
    hook.result.current.goNext();
    expect(setPosition).not.toHaveBeenCalled();
  });

  it('moves back to the previous section at its last step', () => {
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
});
