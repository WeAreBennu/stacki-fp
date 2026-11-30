// Tests for the code-defined build sheet flow and its definition schema.
import { describe, it, expect } from 'vitest';
import {
  BUILD_SHEET_FLOW,
  moduleSlugsOf,
} from '@/lib/flows/buildSheet';
import { flowDefinitionSchema } from '@/lib/flows/flowDefinitionSchema';
import type { FlowDefinition } from '@/lib/flows/types';

const withLayouts = (layouts: FlowDefinition['layouts']): unknown => ({
  ...BUILD_SHEET_FLOW,
  layouts,
});

describe('BUILD_SHEET_FLOW', () => {
  it('passes the definition schema', () => {
    expect(() => flowDefinitionSchema.parse(BUILD_SHEET_FLOW)).not.toThrow();
  });

  it('lists the 15 module slugs in order of first appearance', () => {
    const slugs = moduleSlugsOf(BUILD_SHEET_FLOW);
    expect(slugs).toHaveLength(15);
    expect(slugs).toEqual([
      'shared-start',
      'furnished-materials',
      'wafer-prep',
      'die-info',
      'standard-package',
      'wire-bond',
      'standard-sealing',
      'marking',
      'overmold-package',
      'bga-assembly-type',
      'bga-package',
      'bga-flip-chip',
      'bga-smt',
      'bga-sealing',
      'shared-ending',
    ]);
  });

  it('has the bgaFcCob layout keys in order', () => {
    expect(BUILD_SHEET_FLOW.layouts.bgaFcCob.map((e) => e.key)).toEqual([
      'assemblyType',
      'dieInfo',
      'package',
      'wireBond',
      'flipChip',
      'smt',
      'sealing',
      'marking',
    ]);
  });
});

describe('flowDefinitionSchema', () => {
  it('rejects a layout key named meta', () => {
    const bad = withLayouts({
      ...BUILD_SHEET_FLOW.layouts,
      standard: [{ key: 'meta', module: 'die-info' }],
    });
    expect(() => flowDefinitionSchema.parse(bad)).toThrow();
  });

  it('rejects a duplicate layout key', () => {
    const bad = withLayouts({
      ...BUILD_SHEET_FLOW.layouts,
      standard: [
        { key: 'dieInfo', module: 'die-info' },
        { key: 'dieInfo', module: 'marking' },
      ],
    });
    const result = flowDefinitionSchema.safeParse(bad);
    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('Duplicate layout key dieInfo');
  });

  it('rejects a module slug that is not kebab case', () => {
    const bad = withLayouts({
      ...BUILD_SHEET_FLOW.layouts,
      standard: [{ key: 'dieInfo', module: 'Bad Slug' }],
    });
    expect(() => flowDefinitionSchema.parse(bad)).toThrow();
  });
});
