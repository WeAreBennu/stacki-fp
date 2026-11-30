// A draft keeps its module pins only while its flow version is current; a draft
// from an older version has its answers migrated, so it takes the latest modules (#250).
import { describe, it, expect } from 'vitest';
import { draftPins } from '@/lib/flows/draftPins';

const pins = { 'bga-package': 2 };

describe('draftPins', () => {
  it('keeps the pins of a draft on the current flow version', () => {
    expect(draftPins({ module_revisions: pins, flow_version: 2 }, 2)).toBe(pins);
  });

  it('drops the pins of a draft from an older flow version', () => {
    expect(draftPins({ module_revisions: pins, flow_version: 1 }, 2)).toBeNull();
  });

  it('reads a missing flow version as version 1', () => {
    expect(draftPins({ module_revisions: pins, flow_version: null }, 1)).toBe(pins);
    expect(draftPins({ module_revisions: pins, flow_version: null }, 2)).toBeNull();
  });

  it('has no pins without a draft or saved pins', () => {
    expect(draftPins(null, 2)).toBeNull();
    expect(draftPins({ module_revisions: null, flow_version: 2 }, 2)).toBeNull();
  });
});
