import { describe, it, expect } from 'vitest';
import { groupPages } from '@/lib/flows/pages';
import { buildReviewErrors } from '@/lib/flows/reviewErrors';
import { formatFieldValue, formatFileSize, normalizeFiles } from '@/lib/flows/reviewFormat';
import { buildReviewModel, sectionDisplayTitle } from '@/lib/flows/reviewView';
import type { Section } from '@/lib/flows/types';
import type { FormField, UploadedFileRef } from '@/lib/forms/types';
import { unsureKeyOf, UNSURE_LABEL } from '@/lib/forms/unsure';
import { answersWith } from './fixtures';

const fileA: UploadedFileRef = { path: 'u/f/a.pdf', name: 'bond-diagram.pdf', size: 2048 };
const fileB: UploadedFileRef = { path: 'u/f/b.dxf', name: 'wafer-map.dxf', size: 2 * 1024 * 1024 };

const scope = { start: {}, furnished: {}, waferPrep: null };

describe('reviewFormat', () => {
  it('formats byte, kilobyte, and megabyte file sizes', () => {
    expect(formatFileSize(500)).toBe('500 B');
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe('1.5 MB');
  });

  it('normalizes single, array, nullish, and malformed file values', () => {
    expect(normalizeFiles(null)).toEqual([]);
    expect(normalizeFiles(fileA)).toEqual([fileA]);
    expect(normalizeFiles([fileA, null, { path: 'x' }, fileB])).toEqual([fileA, fileB]);
  });

  it('formats empty, text, unsure, unit, pin1, checkbox, option, file, and group values', () => {
    const textField: FormField = { id: 'note', type: 'text', label: 'Note', allowUnsure: true };
    expect(formatFieldValue(textField, undefined)).toEqual({ kind: 'empty' });
    expect(formatFieldValue(textField, { note: '' })).toEqual({ kind: 'empty' });
    expect(formatFieldValue(textField, { note: 'Hello' })).toEqual({ kind: 'text', text: 'Hello' });
    expect(formatFieldValue(textField, { [unsureKeyOf('note')]: true })).toEqual({ kind: 'text', text: UNSURE_LABEL });

    const fileField: FormField = { id: 'doc', type: 'file', label: 'Doc' };
    expect(formatFieldValue(fileField, { doc: [] })).toEqual({ kind: 'empty' });
    expect(formatFieldValue(fileField, { doc: [fileA] })).toEqual({ kind: 'files', files: [fileA] });

    const groupField: FormField = { id: 'rows', type: 'group', label: 'Rows', children: [] };
    expect(formatFieldValue(groupField, { rows: 'invalid' })).toEqual({ kind: 'empty' });
    expect(formatFieldValue(groupField, { rows: [{}] })).toEqual({ kind: 'empty' });
    expect(formatFieldValue(groupField, { rows: [{ lot: 'L1' }, {}] })).toEqual({ kind: 'group', rows: [{ lot: 'L1' }] });

    const unitField: FormField = {
      id: 'thick',
      type: 'unit',
      label: 'Thickness',
      units: [{ value: 'um', label: 'µm' }],
    };
    expect(formatFieldValue(unitField, { thick: { value: '', unit: 'um' } })).toEqual({ kind: 'empty' });
    expect(formatFieldValue(unitField, { thick: { value: 250, unit: 'um' } })).toEqual({ kind: 'text', text: '250 µm' });
    expect(formatFieldValue(unitField, { thick: { value: 10, unit: 'mil' } })).toEqual({ kind: 'text', text: '10 mil' });

    const pin1Field: FormField = { id: 'pin1', type: 'pin1_orientation', label: 'Pin 1' };
    expect(formatFieldValue(pin1Field, { pin1: { corner: 'top_left', rotation: '0' } })).toEqual({
      kind: 'text',
      text: expect.stringContaining('Top-left'),
    });

    const boolField: FormField = { id: 'agree', type: 'checkbox', label: 'Agree' };
    expect(formatFieldValue(boolField, { agree: true })).toEqual({ kind: 'text', text: 'Yes' });
    expect(formatFieldValue(boolField, { agree: false })).toEqual({ kind: 'text', text: 'No' });

    const selectField: FormField = {
      id: 'pkg',
      type: 'select',
      label: 'Package',
      options: [{ value: 'qfn', label: 'QFN' }],
    };
    expect(formatFieldValue(selectField, { pkg: 'qfn' })).toEqual({ kind: 'text', text: 'QFN' });
    expect(formatFieldValue(selectField, { pkg: 'other' })).toEqual({ kind: 'text', text: 'other' });
    expect(formatFieldValue(selectField, { pkg: [] })).toEqual({ kind: 'empty' });
    expect(formatFieldValue(selectField, { pkg: ['qfn', 'custom'] })).toEqual({ kind: 'text', text: 'QFN, custom' });
  });
});

describe('buildReviewModel', () => {
  it('excludes internal, disabled, info, and conditionally hidden steps/fields, and groups attachments', () => {
    const start: Section = {
      path: 'start',
      title: 'Start',
      module: 'shared-start',
      scope,
      steps: [
        {
          id: 'main',
          title: 'Main',
          fields: [
            { id: 'mode', type: 'text', label: 'Mode' },
            { id: 'hidden_field', type: 'text', label: 'Hidden', showIf: [{ field: 'main.mode', operator: 'eq', value: 'show' }] },
            { id: 'internal_field', type: 'text', label: 'QP only', internal: true },
            { id: 'disabled_field', type: 'text', label: 'Disabled', disabled: true },
            { id: 'info_block', type: 'info', label: 'Note' },
            { id: 'drawing', type: 'file', label: 'Drawing', multiple: true },
          ],
        },
        {
          id: 'internal_step',
          title: 'Internal',
          internal: true,
          fields: [{ id: 'secret', type: 'text', label: 'Secret' }],
        },
        {
          id: 'hidden_step',
          title: 'Hidden step',
          showIf: [{ field: 'main.mode', operator: 'eq', value: 'show' }],
          fields: [{ id: 'later', type: 'text', label: 'Later' }],
        },
      ],
    };
    const services: Section = { path: 'services', title: 'Services', module: null, scope, steps: [] };
    const die: Section = {
      path: 'build:b1:dieInfo',
      title: 'Die info',
      module: 'die',
      build: { id: 'b1', name: 'Overmold 1' },
      scope,
      steps: [{ id: 'die', title: 'Die', fields: [{ id: 'die_name', type: 'text', label: 'Die name' }] }],
    };
    const marking: Section = {
      path: 'build:b1:marking',
      title: 'Marking',
      module: 'marking',
      build: { id: 'b1', name: 'Overmold 1' },
      scope,
      steps: [{ id: 'mark', title: 'Mark', fields: [{ id: 'line1', type: 'text', label: 'Line 1' }] }],
    };

    const sections = [start, services, die, marking];
    const pages = groupPages(sections);
    const answers = answersWith({
      start: {
        main: { mode: 'hide', hidden_field: 'nope', internal_field: 'secret', drawing: [fileA, fileB] },
        internal_step: { secret: 'nope' },
      },
      services: { waferPrep: true },
      builds: [
        { id: 'b1', type: 'overmold', name: 'Overmold 1', dieArrival: 'tape', modules: { dieInfo: { die: { die_name: 'D1' } }, marking: {} } },
        { id: 'b2', type: 'standard', name: 'Standard 1', dieArrival: null, modules: {} },
      ],
    });

    const model = buildReviewModel(sections, pages, answers);
    expect(sectionDisplayTitle(start)).toBe('Start');
    expect(sectionDisplayTitle(marking)).toBe('Overmold 1, Marking');

    const startView = model.sections[0];
    expect(startView.fields.map((f) => f.label)).toEqual(['Mode', 'Drawing']);
    expect(startView.firstFieldId).toBeUndefined();

    const servicesView = model.sections[1];
    expect(servicesView.fields.map((f) => [f.label, f.value])).toEqual([
      ['Wafer prep', { kind: 'text', text: 'Yes' }],
      ['Overmold 1: type', { kind: 'text', text: 'Overmold' }],
      ['Overmold 1: die arrival', { kind: 'text', text: 'Tape' }],
      ['Standard 1: type', { kind: 'text', text: 'Standard assembly' }],
      ['Standard 1: die arrival', { kind: 'empty' }],
    ]);

    const markingView = model.sections[3];
    expect(markingView.pageKey).toBe('build:b1:dieInfo');
    expect(markingView.firstFieldId).toBe('line1');
    expect(markingView.group).toBe('Overmold 1');

    expect(model.attachments).toEqual([
      {
        key: 'start.main.drawing',
        pageKey: 'start',
        sectionTitle: 'Start',
        fieldId: 'drawing',
        fieldLabel: 'Drawing',
        files: [fileA, fileB],
      },
    ]);
  });

  it('shows Wafer prep as No when unselected', () => {
    const services: Section = { path: 'services', title: 'Services', module: null, scope, steps: [] };
    const model = buildReviewModel([services], groupPages([services]), answersWith({}));
    expect(model.sections[0].fields[0].value).toEqual({ kind: 'text', text: 'No' });
  });
});

describe('buildReviewErrors', () => {
  it('maps section blocking errors, envelope errors, services errors, and pending linked fields', () => {
    const linkedScope = { start: {}, furnished: { main: { note: 'From materials' } }, waferPrep: null };
    const start: Section = {
      path: 'start',
      title: 'Start',
      module: 'shared-start',
      scope: linkedScope,
      steps: [
        {
          id: 'main',
          title: 'Main',
          fields: [{ id: 'note', type: 'text', label: 'Note', linkedTo: { ref: 'furnished.main.note', source: 'Materials' } }],
        },
      ],
    };
    const services: Section = { path: 'services', title: 'Services', module: null, scope: linkedScope, steps: [] };
    const sections = [start, services];
    const pages = groupPages(sections);
    const answers = answersWith({
      start: { main: { note: 'Typed value' } },
      furnished: { main: { note: 'From materials' } },
    });

    const errors = buildReviewErrors(sections, pages, answers, 'f1', {
      start: { 'main.mode': 'Mode is required' },
      services: { builds: 'Pick a service' },
      envelope: { 'builds.0.name': 'Too long' },
    });

    expect(errors).toEqual([
      { key: 'start:main.mode', pageKey: 'start', fieldId: 'mode', sectionTitle: 'Start', message: 'Mode is required' },
      { key: 'services:builds', pageKey: 'services', sectionTitle: 'Services', message: 'Pick a service' },
      { key: 'envelope:builds.0.name', pageKey: null, sectionTitle: 'Build sheet', message: 'Too long' },
      expect.objectContaining({ key: 'pending:start/main:note', pageKey: 'start', fieldId: 'note', sectionTitle: 'Start' }),
    ]);
  });
});
