// Build operations over FlowAnswers: add, remove, rename, die arrival and wafer prep.
// Every function returns a new object and never mutates its input.
import { hasAnswers } from '@/lib/flows/answers';
import { BUILD_TYPE_LABELS, MAX_BUILDS } from '@/lib/flows/buildSheet';
import type { Build, BuildType, DieArrival, DieFrom, FlowAnswers } from '@/lib/flows/types';

const ID_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const NAME_MAX = 60;

export function newBuildId(random: () => number = Math.random): string {
  let id = 'b_';
  for (let i = 0; i < 10; i++) id += ID_CHARS[Math.floor(random() * 36)];
  return id;
}

export function dieFromOf(build: Pick<Build, 'dieArrival'>): DieFrom {
  return build.dieArrival === 'wafer_prep' ? 'wafer_prep' : 'client';
}

export function addBuild(
  answers: FlowAnswers,
  type: BuildType,
  random: () => number = Math.random,
): FlowAnswers {
  if (answers.builds.length >= MAX_BUILDS) throw new Error('At most 10 builds per order');
  const build: Build = {
    id: newBuildId(random),
    type,
    name: '',
    dieArrival: null,
    modules: {},
  };
  return { ...answers, builds: [...answers.builds, build] };
}

// What to call a build on screen: its name, or its type and number while the
// customer has not named it yet.
export function buildDisplayName(builds: readonly Build[], build: Build): string {
  if (build.name.trim() !== '') return build.name;
  const position = builds.filter((b) => b.type === build.type).findIndex((b) => b.id === build.id) + 1;
  return `${BUILD_TYPE_LABELS[build.type]} build ${position}`;
}

export function removeBuild(answers: FlowAnswers, id: string): FlowAnswers {
  return { ...answers, builds: answers.builds.filter((b) => b.id !== id) };
}

export function removeBuildsOfType(answers: FlowAnswers, type: BuildType): FlowAnswers {
  return { ...answers, builds: answers.builds.filter((b) => b.type !== type) };
}

export function renameBuild(answers: FlowAnswers, id: string, name: string): FlowAnswers {
  return {
    ...answers,
    builds: answers.builds.map((b) => (b.id === id ? { ...b, name } : b)),
  };
}

export function buildNameError(answers: FlowAnswers, id: string): string | null {
  const name = answers.builds.find((b) => b.id === id)?.name ?? '';
  const trimmed = name.trim();
  if (trimmed === '') return 'Enter a build name';
  if (trimmed.length > NAME_MAX) return 'Use 60 characters or fewer';
  const key = trimmed.toLowerCase();
  const clash = answers.builds.some((b) => b.id !== id && b.name.trim().toLowerCase() === key);
  return clash ? 'Another build already has this name' : null;
}

export function setDieArrival(
  answers: FlowAnswers,
  id: string,
  arrival: DieArrival | null,
): FlowAnswers {
  return {
    ...answers,
    builds: answers.builds.map((b) => (b.id === id ? { ...b, dieArrival: arrival } : b)),
  };
}

// Keeps services.waferPrep (read by validators and resolveFlow) in step with the answers.
export function setWaferPrep(answers: FlowAnswers, on: boolean): FlowAnswers {
  if (on) {
    return {
      ...answers,
      services: { ...answers.services, waferPrep: true },
      waferPrep: answers.waferPrep ?? {},
    };
  }
  return {
    ...answers,
    services: { ...answers.services, waferPrep: false },
    waferPrep: null,
    builds: answers.builds.map((b) =>
      b.dieArrival === 'wafer_prep' ? { ...b, dieArrival: null } : b,
    ),
  };
}

export function buildHasAnswers(build: Build): boolean {
  return Object.values(build.modules).some((data) => hasAnswers(data));
}

export function needsConfirmToDisableWaferPrep(answers: FlowAnswers): boolean {
  return (
    hasAnswers(answers.waferPrep) || answers.builds.some((b) => b.dieArrival === 'wafer_prep')
  );
}
