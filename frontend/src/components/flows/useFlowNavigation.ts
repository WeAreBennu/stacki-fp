// Navigation for the build sheet runner: next, back, outline jumps and adding a build.
import { addBuild } from '@/lib/flows/builds';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { nextPosition, previousPosition } from '@/lib/flows/navigation';
import { carryOverProjectName } from '@/lib/flows/projectNamePrefill';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import type {
  BuildType,
  FlowAnswers,
  FlowPosition,
  ModuleSchemas,
  PositionSection,
  SectionPath,
} from '@/lib/flows/types';

interface NavigationArgs {
  modules: ModuleSchemas;
  answers: FlowAnswers;
  setAnswers(next: FlowAnswers): void;
  order: PositionSection[];
  current: PositionSection;
  setPosition(next: FlowPosition): void;
}

export function useFlowNavigation({
  modules, answers, setAnswers, order, current, setPosition,
}: NavigationArgs) {
  const goNext = () => {
    const next = nextPosition(order, current);
    if (!next) return;
    const carried = carryOverProjectName(answers, next.section, modules);
    if (carried !== answers) setAnswers(carried);
    setPosition(next);
  };

  const goBack = () => {
    const previous = previousPosition(order, current);
    if (previous) setPosition(previous);
  };

  const jump = (path: SectionPath) => {
    const carried = carryOverProjectName(answers, path, modules);
    if (carried !== answers) setAnswers(carried);
    setPosition({ section: path, step: 0 });
  };

  // Adds a build of the given type and opens its page (keyed by its first section).
  const addAndOpen = (type: BuildType) => {
    const next = addBuild(answers, type);
    const build = next.builds[next.builds.length - 1];
    const [first] = resolveFlow(BUILD_SHEET_FLOW, modules, next).filter(
      (s) => s.build?.id === build.id,
    );
    setAnswers(carryOverProjectName(next, first.path, modules));
    setPosition({ section: first.path, step: 0 });
  };

  return { goNext, goBack, jump, addAndOpen };
}
