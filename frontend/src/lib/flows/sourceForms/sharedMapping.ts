// Source forms of the modules every order or every build type uses.
import { EVIDENCE as E, evidenced, inferred } from './evidence';
import type { SourceForm, SourceFormMapping } from './types';

const ALL: readonly SourceForm[] = ['FM015', 'FM013', 'FM046', 'FM183'];
const ASSEMBLY: readonly SourceForm[] = ['FM013', 'FM046', 'FM183'];
const WAFER_PREP = [evidenced(['FM015'], E.sheet4)];

export const SHARED_SOURCE_FORMS: SourceFormMapping = {
  'shared-start': {
    contacts: [evidenced(ALL, E.header)],
    order: [inferred(ALL, E.header)],
    delivery: [evidenced(['FM013'], E.sheet2), inferred(['FM015', 'FM046', 'FM183'], E.header)],
    measurements: [inferred(ALL, E.defaultUnit)],
  },
  'furnished-materials': {
    materials: [inferred(ASSEMBLY, E.board)],
  },
  'wafer-prep': {
    wafer: WAFER_PREP,
    ids: WAFER_PREP,
    features: WAFER_PREP,
    backgrind: WAFER_PREP,
    dicing: WAFER_PREP,
    picking: WAFER_PREP,
    acknowledge: [inferred(['FM015'], E.board)],
  },
  'die-info': {
    die: [evidenced(['FM013', 'FM183'], E.sheet1, E.sheet2, E.sheet3), inferred(['FM046'], E.layouts)],
    ids: [inferred(ASSEMBLY, E.layouts)],
    condition: [inferred(ASSEMBLY, E.layouts)],
    traceability: [inferred(ASSEMBLY, E.layouts)],
  },
  'wire-bond': {
    bonding: [evidenced(ASSEMBLY, E.sheet2, E.sheet3, E.sheet5and6, E.bgaTypeFirst)],
  },
  marking: {
    marking: [evidenced(['FM046'], E.sheet6), inferred(['FM013', 'FM183'], E.layouts)],
  },
  'shared-ending': {
    instructions: [inferred(ALL, E.board)],
    shipping: [evidenced(['FM013', 'FM046'], E.sheet2, E.sheet6), inferred(['FM015', 'FM183'], E.board)],
  },
};
