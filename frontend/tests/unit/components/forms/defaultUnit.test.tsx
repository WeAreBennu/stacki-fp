// The order's default unit of measurement on empty unit fields.
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldRenderer } from '@/components/forms/FieldRenderer';
import { defaultUnitFor } from '@/lib/flows/defaultUnit';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { LENGTH_UNITS } from '@/lib/flows/modules/fields';
import type { EvaluationContext, FormField } from '@/lib/forms/types';

const width: FormField = { id: 'width', type: 'unit', label: 'Width', units: LENGTH_UNITS };
const startWith = (unit?: string) => ({ measurements: { default_unit: unit } });
const contextWith = (unit?: string): EvaluationContext => ({
  formData: {}, currentStep: 0, scope: { start: startWith(unit), furnished: {}, waferPrep: null },
});

interface HarnessProps { unit?: string; saved?: unknown; field?: FormField; onSave?: (value: unknown) => void }

function Harness({ unit, saved, field = width, onSave }: HarnessProps) {
  const [value, setValue] = useState(saved);
  const save = (next: unknown) => {
    setValue(next);
    onSave?.(next);
  };
  return <FieldRenderer field={field} value={value} onChange={save} context={contextWith(unit)} />;
}

const number = () => screen.getByRole('spinbutton', { name: 'Width value' });
const unit = () => screen.getByRole('combobox', { name: 'Width unit' });

describe('defaultUnitFor', () => {
  it('gives the picked unit only to fields that offer it and accept a default', () => {
    expect(defaultUnitFor(width, startWith('mil'))).toBe('mil');
    expect(defaultUnitFor(width, startWith())).toBeUndefined();
    expect(defaultUnitFor(width, undefined)).toBeUndefined();
    expect(defaultUnitFor(width, startWith('inch'))).toBeUndefined();
    expect(defaultUnitFor({ ...width, ownUnit: true }, startWith('mil'))).toBeUndefined();
  });
});

describe('unit fields with a default unit', () => {
  it('saves the default unit with the number, and nothing before that', async () => {
    const onSave = vi.fn();
    render(<Harness unit="mil" onSave={onSave} />);
    expect(unit()).toHaveTextContent('mil');
    expect(onSave).not.toHaveBeenCalled();
    await userEvent.type(number(), '5');
    expect(onSave).toHaveBeenLastCalledWith({ value: 5, unit: 'mil' });
  });

  it('asks for the unit when there is no default', async () => {
    const onSave = vi.fn();
    render(<Harness onSave={onSave} />);
    expect(unit()).toHaveTextContent('Unit');
    await userEvent.type(number(), '5');
    expect(onSave).toHaveBeenLastCalledWith({ value: 5, unit: '' });
  });

  it('keeps the unit of an entered number when the default changes', () => {
    const { rerender } = render(<Harness unit="um" saved={{ value: 10, unit: 'um' }} />);
    rerender(<Harness unit="mm" saved={{ value: 10, unit: 'um' }} />);
    expect(unit()).toHaveTextContent('µm');
    expect(number()).toHaveValue(10);
  });

  it('moves an empty field to the new default, unless a unit was picked on it', () => {
    const { rerender, unmount } = render(<Harness unit="um" />);
    rerender(<Harness unit="mm" />);
    expect(unit()).toHaveTextContent('mm');
    unmount();
    render(<Harness unit="mm" saved={{ value: '', unit: 'mil' }} />);
    expect(unit()).toHaveTextContent('mil');
  });

  it('fills in a field that was emptied before a default was picked', () => {
    render(<Harness unit="mm" saved={{ value: '', unit: '' }} />);
    expect(unit()).toHaveTextContent('mm');
  });

  it('never gives a unit to a number saved without one', () => {
    render(<Harness unit="mm" saved={{ value: 10, unit: '' }} />);
    expect(unit()).toHaveTextContent('Unit');
  });

  it('clears the answer when a number in the default unit is deleted, and keeps another unit', async () => {
    const onSave = vi.fn();
    const { unmount } = render(<Harness unit="mm" saved={{ value: 1, unit: 'mm' }} onSave={onSave} />);
    await userEvent.clear(number());
    expect(onSave).toHaveBeenLastCalledWith(undefined);
    expect(unit()).toHaveTextContent('mm');
    unmount();
    render(<Harness unit="mm" saved={{ value: 1, unit: 'mil' }} onSave={onSave} />);
    await userEvent.clear(number());
    expect(onSave).toHaveBeenLastCalledWith({ value: '', unit: 'mil' });
  });

  it('shows no default on a read-only field', () => {
    render(<FieldRenderer field={{ ...width, allowUnsure: true }} value={undefined} onChange={vi.fn()} unsure context={contextWith('mm')} />);
    expect(unit()).toHaveTextContent('Unit');
  });
});

describe('the build sheet questions', () => {
  const fields = BUILD_SHEET_MODULES.flatMap((module) =>
    module.steps.flatMap((step) => step.fields.map((field) => ({ path: `${module.slug}/${step.id}.${field.id}`, field }))));

  it('asks for the default unit in Start, optionally, with the units every measurement offers', () => {
    const { field } = fields.find(({ path }) => path === 'shared-start/measurements.default_unit')!;
    expect(field.options).toEqual(LENGTH_UNITS);
    expect(field.validation?.required).toBe(false);
  });

  it('leaves only wafer diameter out of the default', () => {
    expect(fields.filter(({ field }) => field.ownUnit).map(({ path }) => path)).toEqual(['wafer-prep/wafer.diameter']);
  });
});
