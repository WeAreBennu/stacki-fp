// Service changes that may ask for confirmation first. When the user cancels,
// each returns the same answers object so the caller can skip onChange.
import {
  addBuild,
  buildDisplayName,
  buildHasAnswers,
  needsConfirmToDisableWaferPrep,
  removeBuild,
  removeBuildsOfType,
  setWaferPrep,
} from '@/lib/flows/builds';
import { BUILD_TYPE_LABELS } from '@/lib/flows/buildSheet';
import type { Build, BuildType, FlowAnswers } from '@/lib/flows/types';

export type Confirm = (message: string, label?: string) => Promise<boolean>;

// setWaferPrep keeps both the services flag and the waferPrep answers in step.
export async function changeWaferPrep(
  answers: FlowAnswers,
  on: boolean,
  confirm: Confirm,
): Promise<FlowAnswers> {
  if (!on && needsConfirmToDisableWaferPrep(answers)) {
    const message =
      'Turn off wafer prep? Its answers will be removed, and builds using wafer prep die will need a new die arrival.';
    if (!(await confirm(message, 'Turn off'))) return answers;
  }
  return setWaferPrep(answers, on);
}

export async function changeBuildType(
  answers: FlowAnswers,
  type: BuildType,
  on: boolean,
  confirm: Confirm,
): Promise<FlowAnswers> {
  if (on) return addBuild(answers, type);
  const typed = answers.builds.filter((b) => b.type === type);
  if (typed.some((b) => buildHasAnswers(b))) {
    const message = `Remove all ${BUILD_TYPE_LABELS[type]} builds and their answers?`;
    if (!(await confirm(message))) return answers;
  }
  return removeBuildsOfType(answers, type);
}

export async function changeRemoveBuild(
  answers: FlowAnswers,
  build: Build,
  confirm: Confirm,
): Promise<FlowAnswers> {
  if (buildHasAnswers(build)) {
    if (!(await confirm(`Remove ${buildDisplayName(answers.builds, build)}? Its answers will be deleted.`))) return answers;
  }
  return removeBuild(answers, build.id);
}
