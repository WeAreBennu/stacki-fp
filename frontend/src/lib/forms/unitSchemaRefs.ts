// Saved-form checks for a unit field: its units measure one thing (no
// microns next to grams), and the units its limits and result are written
// in are units of the field.

import type { z } from 'zod';
import { mixedUnitFamilies } from './unitCatalog';

interface UnitFieldLike {
  label: string;
  units?: Array<{ value: string }>;
  validation?: { minUnit?: string; maxUnit?: string };
  calculate?: { unit?: string };
}

export function checkUnitRefs(field: UnitFieldLike, ctx: z.RefinementCtx): void {
  const units = field.units ?? [];
  const families = mixedUnitFamilies(units);
  if (families.length > 0) {
    ctx.addIssue({
      code: 'custom',
      message: `${field.label} mixes unit families (${families.join(', ')}). All units of a field must measure the same thing.`,
    });
  }

  const listed = new Set(units.map(unit => unit.value));
  const refs: Array<[string, string | undefined]> = [
    ['min', field.validation?.minUnit],
    ['max', field.validation?.maxUnit],
    ['result', field.calculate?.unit],
  ];
  for (const [name, unit] of refs) {
    if (unit !== undefined && !listed.has(unit)) {
      ctx.addIssue({ code: 'custom', message: `${field.label}: the ${name} unit "${unit}" is not one of its units` });
    }
  }
}
