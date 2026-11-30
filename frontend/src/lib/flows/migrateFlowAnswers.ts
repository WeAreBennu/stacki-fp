// Upgrades saved flow answers one version at a time; key N migrates N to N + 1.
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { bgaAssemblyTypeFirst } from '@/lib/flows/migrations/bgaAssemblyTypeFirst';

export type FlowMigration = (answers: unknown) => unknown;

export const FLOW_MIGRATIONS: Record<number, FlowMigration> = {
  1: bgaAssemblyTypeFirst,
};

export function migrateFlowAnswers(
  answers: unknown,
  from: number,
  to: number = BUILD_SHEET_FLOW.version,
  registry: Record<number, FlowMigration> = FLOW_MIGRATIONS,
): unknown {
  if (from === to) return answers;
  if (from > to) throw new Error(`No flow migration from version ${from}`);
  let current = answers;
  for (let version = from; version < to; version++) {
    const step = registry[version];
    if (!step) throw new Error(`No flow migration from version ${version}`);
    current = step(current);
  }
  return current;
}
