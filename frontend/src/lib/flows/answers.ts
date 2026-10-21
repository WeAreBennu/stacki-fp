// Pure helpers over the order-shaped answer envelope (FlowAnswers).
// Every function returns a new object and never mutates its input.
import type { FlowAnswers, SectionPath, StepData } from '@/lib/flows/types';

export function emptyAnswers(): FlowAnswers {
  return {
    start: {},
    services: { waferPrep: false },
    furnished: {},
    waferPrep: null,
    builds: [],
    ending: {},
  };
}

// True when a step data object holds at least one real answer.
export function hasAnswers(data: StepData | null | undefined): boolean {
  if (!data) return false;
  return Object.values(data).some((step) =>
    Object.values(step).some(
      (value) =>
        value !== undefined &&
        value !== null &&
        value !== '' &&
        !(Array.isArray(value) && value.length === 0),
    ),
  );
}

export function parseBuildPath(path: SectionPath): { buildId: string; key: string } | null {
  if (!path.startsWith('build:')) return null;
  const rest = path.slice('build:'.length);
  const split = rest.indexOf(':');
  if (split < 0) return null;
  return { buildId: rest.slice(0, split), key: rest.slice(split + 1) };
}

export function sectionData(answers: FlowAnswers, path: SectionPath): StepData {
  if (path === 'services') return {};
  if (path === 'waferPrep') return answers.waferPrep ?? {};
  if (path === 'start') return answers.start;
  if (path === 'furnished') return answers.furnished;
  if (path === 'ending') return answers.ending;
  const ref = parseBuildPath(path);
  if (!ref) return {};
  const build = answers.builds.find((b) => b.id === ref.buildId);
  return build?.modules[ref.key] ?? {};
}

export function setSectionData(
  answers: FlowAnswers,
  path: SectionPath,
  data: StepData,
): FlowAnswers {
  if (path === 'services') return answers;
  if (path === 'waferPrep') return { ...answers, waferPrep: data };
  if (path === 'start') return { ...answers, start: data };
  if (path === 'furnished') return { ...answers, furnished: data };
  if (path === 'ending') return { ...answers, ending: data };
  const ref = parseBuildPath(path);
  if (!ref || !answers.builds.some((b) => b.id === ref.buildId)) return answers;
  return {
    ...answers,
    builds: answers.builds.map((b) =>
      b.id === ref.buildId ? { ...b, modules: { ...b.modules, [ref.key]: data } } : b,
    ),
  };
}
