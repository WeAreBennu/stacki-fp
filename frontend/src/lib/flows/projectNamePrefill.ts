// Carries Project name from wafer prep or an earlier build onto a build whose
// Project name has not been entered yet (#278, #221). Stored as an ordinary
// answer so customers can still override it per build.
import { parseBuildPath } from '@/lib/flows/answers';
import type { Build, BuildType, FlowAnswers, PositionSection, SectionPath } from '@/lib/flows/types';

interface ProjectNameTarget {
  moduleKey: string;
  stepId: string;
}

function projectNameTarget(type: BuildType): ProjectNameTarget {
  return type === 'bgaFcCob'
    ? { moduleKey: 'assemblyType', stepId: 'assembly' }
    : { moduleKey: 'package', stepId: 'package' };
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

export function carryOverProjectName(answers: FlowAnswers, section: PositionSection): FlowAnswers {
  if (section === 'start' || section === 'services' || section === 'furnished' || section === 'waferPrep' || section === 'ending') {
    return answers;
  }
  const ref = parseBuildPath(section as SectionPath);
  if (!ref) return answers;
  const buildIndex = answers.builds.findIndex((b) => b.id === ref.buildId);
  if (buildIndex < 0) return answers;

  const build = answers.builds[buildIndex];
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
