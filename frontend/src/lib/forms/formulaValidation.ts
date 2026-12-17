// Live validation, dependency discovery, and inline testing for auto-calculation formulas.

import { evaluateFormula, formulaRefs, parseFormula, type FormulaNode } from './formula';
import type { FormField, FormStep } from './types';

export interface FormulaFieldOption {
  ref: string;
  label: string;
  stepTitle: string;
  fieldLabel: string;
  type: 'number' | 'unit';
}

export type FormulaValidationResult =
  | { valid: true; refs: string[]; tree: FormulaNode }
  | { valid: false; error: string; refs: string[]; tree: null };

export type FormulaTestResult =
  | { status: 'incomplete' }
  | { status: 'error'; message: string }
  | { status: 'ok'; value: number };

export function isCalculableField(field: Pick<FormField, 'type'>): field is { type: 'number' | 'unit' } {
  return field.type === 'number' || field.type === 'unit';
}

export function getFormulaFields(allSteps: readonly FormStep[], selfRef: string): FormulaFieldOption[] {
  const multiStep = allSteps.length > 1;
  const options: FormulaFieldOption[] = [];
  for (const step of allSteps) {
    for (const field of step.fields) {
      if (field.disabled || !isCalculableField(field)) continue;
      const ref = `${step.id}.${field.id}`;
      if (ref === selfRef) continue;
      const name = multiStep ? `${step.title} / ${field.label}` : field.label;
      options.push({ ref, label: `${name} (${ref})`, stepTitle: step.title, fieldLabel: field.label, type: field.type });
    }
  }
  return options;
}

function safeRefs(source: string): string[] {
  try {
    return formulaRefs(parseFormula(source));
  } catch {
    return [];
  }
}

function findCycle(selfRef: string, directRefs: readonly string[], fieldMap: Map<string, FormField>): string[] | null {
  const visited = new Set<string>();
  const dfs = (current: string, path: string[]): string[] | null => {
    if (current === selfRef) return path;
    if (visited.has(current)) return null;
    visited.add(current);
    const target = fieldMap.get(current);
    const nextRefs = target?.calculate ? safeRefs(target.calculate.formula) : [];
    for (const next of nextRefs) {
      const cycle = dfs(next, [...path, next]);
      if (cycle) return cycle;
    }
    return null;
  };
  for (const ref of directRefs) {
    const cycle = dfs(ref, [selfRef, ref]);
    if (cycle) return cycle;
  }
  return null;
}

export function validateFormula(
  source: string,
  allSteps: readonly FormStep[],
  selfRef: string
): FormulaValidationResult {
  let tree: FormulaNode;
  try {
    tree = parseFormula(source);
  } catch (error) {
    return { valid: false, error: (error as Error).message, refs: [], tree: null };
  }

  const refs = formulaRefs(tree);
  if (refs.includes(selfRef)) {
    return { valid: false, error: 'Formula cannot reference this field itself.', refs, tree: null };
  }

  const fieldMap = new Map<string, FormField>();
  const stepIds = new Set<string>();
  for (const step of allSteps) {
    stepIds.add(step.id);
    for (const field of step.fields) fieldMap.set(`${step.id}.${field.id}`, field);
  }

  for (const ref of refs) {
    const parts = ref.split('.');
    const looksLocal = stepIds.has(parts[0]) || (parts.length === 2 && parts[0] !== 'row');
    if (!looksLocal) continue;
    const target = fieldMap.get(ref);
    if (!target) return { valid: false, error: `Unknown field reference "${ref}".`, refs, tree: null };
    if (!isCalculableField(target)) {
      return { valid: false, error: `Field "${ref}" is not a number or unit field.`, refs, tree: null };
    }
  }

  const cycle = findCycle(selfRef, refs, fieldMap);
  if (cycle) return { valid: false, error: `Circular dependency detected: ${cycle.join(' -> ')}.`, refs, tree: null };

  return { valid: true, refs, tree };
}

export function testFormula(
  tree: FormulaNode,
  refs: readonly string[],
  samples: Record<string, string>
): FormulaTestResult {
  const values = new Map<string, number>();
  for (const ref of refs) {
    const raw = (samples[ref] ?? '').trim();
    if (raw === '') return { status: 'incomplete' };
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return { status: 'error', message: `Enter a valid number for ${ref}.` };
    values.set(ref, parsed);
  }
  const result = evaluateFormula(tree, (ref) => values.get(ref) as number);
  if (result === null) return { status: 'error', message: 'Cannot compute result (for example, division by zero).' };
  return { status: 'ok', value: Number(result.toPrecision(12)) };
}

export function insertFormulaToken(
  formula: string,
  token: string,
  start: number,
  end: number,
  cursorOffset = token.length
): { value: string; cursor: number } {
  const before = formula.slice(0, start);
  const after = formula.slice(end);
  return { value: `${before}${token}${after}`, cursor: start + cursorOffset };
}
