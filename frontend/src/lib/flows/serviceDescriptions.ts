// One line under each service on the start page (#200). Drafts for the user
// and QP to approve; QP's own wording replaces them when it arrives.
import type { BuildType } from '@/lib/flows/types';

export const WAFER_PREP_DESCRIPTION = 'Back grinding to a final thickness and dicing the wafers into die.';

export const BUILD_TYPE_DESCRIPTIONS: Record<BuildType, string> = {
  standard: 'Die attach, wire bond and sealing in an open-cavity ceramic or plastic package (OCPP / OMPP).',
  overmold: 'Die attach and wire bond, then molded into a package such as QFN, DFN or SOIC.',
  bgaFcCob: 'Wire bond, flip chip or SMT assembly on a BGA, chip on board or other substrate.',
};
