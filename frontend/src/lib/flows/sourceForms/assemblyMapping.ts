// Source forms of the modules only one build type uses.
import { EVIDENCE as E, evidenced, inferred } from './evidence';
import type { SourceFormMapping } from './types';

export const ASSEMBLY_SOURCE_FORMS: SourceFormMapping = {
  'standard-package': {
    package: [evidenced(['FM013'], E.sheet2, E.sheet3)],
    approvals: [evidenced(['FM013'], E.sheet2)],
  },
  'standard-sealing': {
    sealing: [evidenced(['FM013'], E.sheet2, E.sheet3)],
    leads: [inferred(['FM013'], E.board)],
  },
  'overmold-package': {
    package: [evidenced(['FM046'], E.sheet5and6)],
    approvals: [inferred(['FM046'], E.board)],
  },
  'bga-assembly-type': {
    assembly: [evidenced(['FM183'], E.sheet1, E.bgaTypeFirst)],
  },
  'bga-package': {
    package: [evidenced(['FM183'], E.sheet1, E.bgaTypeFirst)],
  },
  'bga-flip-chip': {
    flip_chip: [evidenced(['FM183'], E.sheet1, E.bgaTypeFirst)],
  },
  'bga-smt': {
    smt: [evidenced(['FM183'], E.bgaTypeFirst)],
  },
  'bga-sealing': {
    sealing: [inferred(['FM183'], E.board)],
  },
};
