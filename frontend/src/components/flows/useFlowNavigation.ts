// Navigation for the build sheet runner: next, back, outline jumps and adding a build.
import { addBuild } from '@/lib/flows/builds';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { nextPosition, previousPosition } from '@/lib/flows/navigation';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import type {
  BuildType,
  FlowAnswers,
  FlowPosition,
  ModuleSchemas,
  PositionSection,
  Section,
  SectionPath,
} from '@/lib/flows/types';

// Last step index of a section; services and addBuild each have a single screen.
export function lastStepOf(sections: Section[], path: PositionSection): number {
  if (path === 'services' || path === 'addBuild') return 0;
  const section = sections.find((s) => s.path === path);
  return Math.max((section?.steps.length ?? 1) - 1, 0);
}

interface NavigationArgs {
  modules: ModuleSchemas;
  answers: FlowAnswers;
  setAnswers(next: FlowAnswers): void;
  sections: Section[];
  order: PositionSection[];
  current: PositionSection;
  setPosition(next: FlowPosition): void;
}

export function useFlowNavigation({
  modules, answers, setAnswers, sections, order, current, setPosition,
}: NavigationArgs) {
  const goNext = () => {
    const next = nextPosition(order, current);
    if (next) setPosition(next);
  };

  const goBack = () => {
    const previous = previousPosition(order, current, (path) => lastStepOf(sections, path));
    if (previous) setPosition(previous);
  };

  const jump = (path: SectionPath) => setPosition({ section: path, step: 0 });

  // Adds a build of the given type and opens its first visible section.
  const addAndOpen = (type: BuildType) => {
    const next = addBuild(answers, type);
    const build = next.builds[next.builds.length - 1];
    const [first] = resolveFlow(BUILD_SHEET_FLOW, modules, next).filter(
      (s) => s.build?.id === build.id,
    );
    setAnswers(next);
    setPosition({ section: first.path, step: 0 });
  };

  return { goNext, goBack, jump, addAndOpen };
}
