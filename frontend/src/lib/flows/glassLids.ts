// Which of a build's packages get a glass lid. Glass lids cannot be marked, so
// the marking section reads this as build.meta.glassLids.
import { isRowEmpty } from '@/lib/forms/rowEmpty';
import type { GlassLids, StepData } from '@/lib/flows/types';

type Row = Record<string, unknown>;

// The method and lid are checked first: answers given before they changed stay in the row.
function isGlassLid(row: Row): boolean {
  if (row.method !== 'lid') return false;
  return row.lid === 'glass' || (row.lid === 'customer' && row.customer_lid_glass === 'yes');
}

export function glassLidsOf(modules: Record<string, StepData>): GlassLids {
  const rows = modules.sealing?.sealing?.configurations;
  if (!Array.isArray(rows)) return 'none';
  const filled = (rows as Row[]).filter((row) => !isRowEmpty(row));
  const glass = filled.filter(isGlassLid);
  if (glass.length === 0) return 'none';
  return glass.length === filled.length ? 'all' : 'some';
}
