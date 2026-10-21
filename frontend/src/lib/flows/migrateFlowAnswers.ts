// Upgrades saved flow answers one version at a time. Version 1 has no migrations yet.
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';

export type FlowMigration = (answers: unknown) => unknown;

export const FLOW_MIGRATIONS: Record<number, FlowMigration> = {};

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
