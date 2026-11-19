// Types for a build sheet's internal (QP only) answers (#121), shared by the
// server and the staff submission page. Type-only module.
import type { InternalData } from '@/lib/flows/internalData';
import type { SectionPath } from '@/lib/flows/types';
import type { FormStep } from '@/lib/forms/types';

// version 0: nothing saved yet.
export interface InternalRecord {
  data: InternalData;
  version: number;
}

// A section with internal parts: only its internal steps and fields.
export interface InternalSectionView {
  path: SectionPath;
  title: string;
  group?: string;
  steps: FormStep[];
}

export interface InternalDetail extends InternalRecord {
  sections: InternalSectionView[];
}
