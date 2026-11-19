// What the staff submission page shows of a build sheet: every section with
// the internal (QP only) values in place, and the internal sections QP can
// edit with their current values and version (#121).
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { flowSectionsView, type FlowSectionView } from '@/lib/flows/flowSectionsView';
import { internalSectionsOf, withInternalData } from '@/lib/flows/internalData';
import type { FlowAnswers, ModuleSchemas } from '@/lib/flows/types';
import type { InternalDetail, InternalRecord } from './internalDetail';

export interface StaffFlowView {
  flow_sections: FlowSectionView[];
  internal: InternalDetail;
}

export function staffFlowView(modules: ModuleSchemas, answers: FlowAnswers, internal: InternalRecord): StaffFlowView {
  const sections = internalSectionsOf(BUILD_SHEET_FLOW, modules, answers).map(({ path, title, build, steps }) => ({
    path,
    title,
    ...(build ? { group: build.name } : {}),
    steps,
  }));
  return {
    flow_sections: flowSectionsView(BUILD_SHEET_FLOW, modules, withInternalData(answers, internal.data)),
    internal: { ...internal, sections },
  };
}
