// Saved-form checks that a group's toggles, row rules and column total name
// child fields that exist, and that the total equals a field of the same
// step. A stale reference would make a rule that can never pass.

import type { z } from 'zod';

type Ctx = z.RefinementCtx;
interface GroupLike {
  label: string;
  children?: Array<{ id: string }>;
  rowToggles?: Array<{ label: string; childId: string }>;
  validation?: {
    sumOf?: { child: string; equalsField: string };
    rows?: Array<{ aggregate: { child: string } }>;
  };
}

export function checkGroupRefs(field: GroupLike, ctx: Ctx): void {
  const ids = new Set((field.children ?? []).map((child) => child.id));
  const missing = (id: string) => !ids.has(id);
  for (const toggle of field.rowToggles ?? []) {
    if (missing(toggle.childId)) {
      ctx.addIssue({
        code: 'custom',
        message: `Row toggle "${toggle.label}" uses a child field that does not exist: ${toggle.childId}`,
      });
    }
  }
  (field.validation?.rows ?? []).forEach((rule, index) => {
    if (missing(rule.aggregate.child)) {
      ctx.addIssue({
        code: 'custom',
        message: `Row rule ${index + 1} uses a child field that does not exist: ${rule.aggregate.child}`,
      });
    }
  });
  const sumOf = field.validation?.sumOf;
  if (sumOf && missing(sumOf.child)) {
    ctx.addIssue({ code: 'custom', message: `The column total uses a child field that does not exist: ${sumOf.child}` });
  }
}

export function checkSumTargets(step: { fields: GroupLike[] & Array<{ id: string }> }, ctx: Ctx): void {
  const ids = new Set(step.fields.map((field) => field.id));
  for (const field of step.fields) {
    const target = field.validation?.sumOf?.equalsField;
    if (target !== undefined && !ids.has(target)) {
      ctx.addIssue({ code: 'custom', message: `${field.label} must add up to a field of the same step: ${target}` });
    }
  }
}
