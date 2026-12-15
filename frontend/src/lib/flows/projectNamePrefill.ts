// Carries Project name from wafer prep or an earlier build onto a build whose
// Project name has not been entered yet (#278, #221). Stored as an ordinary
// answer so customers can still override it per build. Skipped when an admin
// removed or switched off the field: submit would reject it as unknown.
import { parseBuildPath } from '@/lib/flows/answers';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { activeSteps } from '@/lib/forms/activeSchema';
import type {
  Build, BuildType, FlowAnswers, ModuleSchemas, PositionSection, SectionPath,
} from '@/lib/flows/types';

interface ProjectNameTarget {
  moduleKey: string;
  stepId: string;
}

function projectNameTarget(type: BuildType): ProjectNameTarget {
  return type === 'bgaFcCob'
    ? { moduleKey: 'assemblyType', stepId: 'assembly' }
    : { moduleKey: 'package', stepId: 'package' };
}

function hasActiveProjectName(modules: ModuleSchemas, type: BuildType): boolean {
  const { moduleKey, stepId } = projectNameTarget(type);
  return BUILD_SHEET_FLOW.layouts[type]
    .filter((entry) => entry.key === moduleKey)
    .flatMap((entry) => activeSteps(modules[entry.module]?.steps ?? []))
    .some((step) => step.id === stepId && step.fields.some((field) => field.id === 'project_name'));
}

function nonBlankString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function buildProjectName(build: Build): string | undefined {
  const { moduleKey, stepId } = projectNameTarget(build.type);
  return nonBlankString(build.modules[moduleKey]?.[stepId]?.project_name);
}

function earlierProjectName(answers: FlowAnswers, buildIndex: number): string | undefined {
  for (let i = buildIndex - 1; i >= 0; i--) {
    const name = buildProjectName(answers.builds[i]);
    if (name) return name;
  }
  return nonBlankString(answers.waferPrep?.wafer?.project_name);
}

export function carryOverProjectName(
  answers: FlowAnswers,
  section: PositionSection,
  modules: ModuleSchemas,
): FlowAnswers {
  if (section === 'start' || section === 'services' || section === 'furnished' || section === 'waferPrep' || section === 'ending') {
    return answers;
  }
  const ref = parseBuildPath(section as SectionPath);
  if (!ref) return answers;
  const buildIndex = answers.builds.findIndex((b) => b.id === ref.buildId);
  if (buildIndex < 0) return answers;

  const build = answers.builds[buildIndex];
  if (!hasActiveProjectName(modules, build.type)) return answers;
  const { moduleKey, stepId } = projectNameTarget(build.type);
  const existing = build.modules[moduleKey]?.[stepId]?.project_name;
  if (existing !== undefined) return answers;

  const source = earlierProjectName(answers, buildIndex);
  if (!source) return answers;

  const currentModule = build.modules[moduleKey] ?? {};
  const currentStep = currentModule[stepId] ?? {};
  const updatedBuild: Build = {
    ...build,
    modules: {
      ...build.modules,
      [moduleKey]: { ...currentModule, [stepId]: { ...currentStep, project_name: source } },
    },
  };
  return {
    ...answers,
    builds: answers.builds.map((b, i) => (i === buildIndex ? updatedBuild : b)),
  };
}
