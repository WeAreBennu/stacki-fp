// Seed content for the build sheet modules, in flow order (moduleSlugsOf).
// Transcribed from the FigJam board "QP build sheet Flows". After the first
// seed the database is the source of truth: scripts/seed-build-sheet-modules.ts
// only creates modules that are missing.
import type { ModuleSeed } from '../types';
import { bgaFlipChip, bgaSealing, bgaSmt } from './bgaAssembly';
import { bgaAssemblyType } from './bgaAssemblyType';
import { bgaPackage } from './bgaPackage';
import { dieInfo } from './dieInfo';
import { furnishedMaterials } from './furnishedMaterials';
import { marking } from './marking';
import { overmoldPackage } from './overmoldPackage';
import { sharedEnding } from './sharedEnding';
import { sharedStart } from './sharedStart';
import { standardPackage } from './standardPackage';
import { standardSealing } from './standardSealing';
import { waferPrep } from './waferPrep';
import { wireBond } from './wireBond';

export const BUILD_SHEET_MODULES: ModuleSeed[] = [
  sharedStart,
  furnishedMaterials,
  waferPrep,
  dieInfo,
  standardPackage,
  wireBond,
  standardSealing,
  marking,
  overmoldPackage,
  bgaAssemblyType,
  bgaPackage,
  bgaFlipChip,
  bgaSmt,
  bgaSealing,
  sharedEnding,
];
