// Types for code-defined multi-section flows (build sheet). Type-only module.
import type { FormStep, ShowIfCondition } from '@/lib/forms/types';

export type StepData = Record<string, Record<string, unknown>>;
export type BuildType = 'standard' | 'overmold' | 'bgaFcCob';
export type DieArrival = 'waffle_pack' | 'gel_pak' | 'tape' | 'wafer_prep';
export type DieFrom = 'wafer_prep' | 'client';

export interface Build {
  id: string; type: BuildType; name: string;
  dieArrival: DieArrival | null;
  modules: Record<string, StepData>;
}
export interface FlowAnswers {
  start: StepData; services: { waferPrep: boolean }; furnished: StepData;
  waferPrep: StepData | null; builds: Build[]; ending: StepData;
}
export type FixedSectionPath = 'start' | 'services' | 'furnished' | 'waferPrep' | 'ending';
export type SectionPath = FixedSectionPath | `build:${string}:${string}`;
export type PositionSection = SectionPath | 'addBuild' | 'review';
export interface FlowPosition { section: PositionSection; step: number }

export interface LayoutEntry { key: string; module: string; showIf?: ShowIfCondition }
export interface GuardedField {
  module: string; stepId: string; fieldId: string; label: string;
  type: string; optionValues?: string[];
}
export interface FlowDefinition {
  slug: 'build-sheet'; version: number;
  start: string; furnished: string; waferPrep: string; ending: string;
  layouts: Record<BuildType, LayoutEntry[]>;
  guarded: GuardedField[];
}

// How many of a build's sealing configurations use a glass lid.
export type GlassLids = 'none' | 'some' | 'all';
export interface BuildMeta {
  type: BuildType; name: string; dieArrival: DieArrival | null; dieFrom: DieFrom; glassLids: GlassLids;
}
export interface FlowScope {
  start: StepData; furnished: StepData; waferPrep: StepData | null;
  build?: { meta: BuildMeta; modules: Record<string, StepData> };
  // Every build's module answers, for order-wide totals (#200: shipping).
  builds?: Array<Record<string, StepData>>;
}

export interface ModuleSchema { slug: string; name: string; revision: number; steps: FormStep[] }
export type ModuleSchemas = Record<string, ModuleSchema>;
export type ModulePins = Record<string, number>;
export interface ModuleSeed { slug: string; name: string; description: string; steps: FormStep[] }

export interface Section {
  path: SectionPath; title: string; module: string | null;
  build?: { id: string; name: string };
  steps: FormStep[]; scope: FlowScope;
}
export type SectionStatus = 'not_started' | 'in_progress' | 'complete' | 'needs_attention';
