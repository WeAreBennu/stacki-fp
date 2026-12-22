// Navigation for the build sheet runner: next, back, outline jumps and adding a build.
import { addBuild } from '@/lib/flows/builds';
import { nextPosition, previousPosition } from '@/lib/flows/navigation';
import { carryOverProjectName } from '@/lib/flows/projectNamePrefill';
import type {
  BuildType,
  FlowAnswers,
  FlowPosition,
  ModuleSchemas,
  PositionSection,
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

  const jump = (path: PositionSection) => {
    const carried = carryOverProjectName(answers, path, modules);
    if (carried !== answers) setAnswers(carried);
    setPosition({ section: path, step: 0 });
  };

  // Adds a build of the given type and opens Services, which asks for its name
  // and die arrival; its own page depends on the die arrival.
  const addAnother = (type: BuildType) => {
    setAnswers(addBuild(answers, type));
    setPosition({ section: 'services', step: 0 });
  };

  return { goNext, goBack, jump, addAnother };
}
