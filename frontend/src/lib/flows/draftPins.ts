// A draft keeps the module revisions it was started with, but only while its
// flow version is current: answers from an older version are migrated to the
// current layout, which needs the latest modules (#250). Null means "use the
// latest (or the posted) pins".
import type { ModulePins } from '@/lib/flows/types';

interface SavedPins {
  module_revisions: ModulePins | null;
  flow_version: number | null;
}

export function draftPins(draft: SavedPins | null, flowVersion: number): ModulePins | null {
  if (!draft?.module_revisions) return null;
  return (draft.flow_version ?? 1) === flowVersion ? draft.module_revisions : null;
}
