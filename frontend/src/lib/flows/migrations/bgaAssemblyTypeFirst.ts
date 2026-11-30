// Flow version 1 to 2 (#250). In BGA builds, project name and assembly type
// move from the package section to the new assembly type section, the bump
// answers move to flip chip, and the dropped questions (metallization,
// "Bumped die?", die attach pad and package height) go. Pure: returns a copy.
import type { Build, FlowAnswers, StepData } from '@/lib/flows/types';

type Answers = Record<string, unknown>;

const TO_ASSEMBLY = ['project_name', 'assembly_type'];
const TO_FLIP_CHIP = ['bump_metallurgy', 'bump_diameter', 'bump_height'];
const DROPPED = ['pad_length', 'pad_width', 'package_height'];

function pick(from: Answers, keys: string[]): Answers {
  return Object.fromEntries(keys.filter((key) => key in from).map((key) => [key, from[key]]));
}

function omit(from: Answers, keys: string[]): Answers {
  return Object.fromEntries(Object.entries(from).filter(([key]) => !keys.includes(key)));
}

function migrateBgaModules(modules: Record<string, StepData>): Record<string, StepData> {
  const { die = {}, package: pkg = {}, ...otherSteps } = modules.package ?? {};
  const flipChip = modules.flipChip?.flip_chip ?? {};
  return {
    ...modules,
    assemblyType: { assembly: { ...pick(pkg, TO_ASSEMBLY), ...modules.assemblyType?.assembly } },
    package: { ...otherSteps, package: omit(pkg, [...TO_ASSEMBLY, ...DROPPED]) },
    flipChip: { ...modules.flipChip, flip_chip: { ...pick(die, TO_FLIP_CHIP), ...flipChip } },
  };
}

function migrateBuild(build: Build): Build {
  if (build.type !== 'bgaFcCob') return build;
  return { ...build, modules: migrateBgaModules(build.modules) };
}

export function bgaAssemblyTypeFirst(answers: unknown): unknown {
  const order = answers as FlowAnswers | null;
  if (!order?.builds) return answers;
  return { ...order, builds: order.builds.map(migrateBuild) };
}
