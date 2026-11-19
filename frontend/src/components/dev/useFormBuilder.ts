// Form Builder Hook
// Loads a saved form (a build sheet module) and saves edits to it.

import { useState, useEffect } from 'react';
import type { FormSchema, FormStep } from '@/lib/forms/types';
import { collectFieldIds } from '@/lib/forms/fieldUtils';
import { supabase } from '@/lib/db/supabase';
import { authFetch } from '@/lib/db/authFetch';
import type { FormKind } from '@/lib/forms/types';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { checkFlowGuard, formatGuardViolations } from '@/lib/flows/flowGuard';
import { flowUsagesOf } from '@/lib/flows/flowUsages';
import { brokenReferences, describeReferences } from '@/lib/forms/fieldReferences';

export function useFormBuilder(formId: string) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [documentRevision, setDocumentRevision] = useState('');
  const [steps, setSteps] = useState<FormStep[]>([]);
  const [kind, setKind] = useState<FormKind>();
  const [slug, setSlug] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    loadForm();
  }, [formId]);

  const loadForm = async () => {
    try {
      const response = await authFetch(`/api/forms/${formId}`);
      if (!response.ok) throw new Error('Failed to load form');
      
      const schema: FormSchema = await response.json();
      setName(schema.name);
      setDescription(schema.description || '');
      setDocumentNumber(schema.documentNumber || '');
      setDocumentRevision(schema.documentRevision || '');
      setSteps(schema.steps);
      setKind(schema.kind);
      setSlug(schema.slug);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load form');
    }
  };

  const saveForm = async () => {
    if (!name.trim()) {
      setError('Form name is required');
      return false;
    }

    if (steps.length === 0) {
      setError('At least one step is required');
      return false;
    }

    // Field ids must be unique within this form (other forms may reuse them).
    const ids = collectFieldIds(steps);
    const duplicate = ids.find((id, i) => ids.indexOf(id) !== i);
    if (duplicate) {
      setError(`Field ID "${duplicate}" is used more than once in this form`);
      return false;
    }

    // idAuto is builder-only: saved ids are fixed from here on.
    const savedSteps = steps.map((step) => ({ ...step, fields: step.fields.map(({ idAuto: _idAuto, ...field }) => field) }));

    // Conditions, calculations, links and rules must read fields that exist (#123).
    const broken = brokenReferences(savedSteps);
    if (broken.length > 0) {
      setError(`Broken references: ${describeReferences(broken)}`);
      return false;
    }

    // A module the build sheet flow reads must keep the fields it depends on.
    if (kind === 'module' && slug) {
      const violations = checkFlowGuard(BUILD_SHEET_FLOW, slug, savedSteps);
      if (violations.length > 0) {
        setError(formatGuardViolations(violations));
        return false;
      }
    }

    try {
      setSaving(true);
      setError(null);

      const schema = {
        name,
        description,
        documentNumber: documentNumber || undefined,
        documentRevision: documentRevision || undefined,
        version: 1,
        steps: savedSteps,
      };

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setError('You must be signed in to save forms');
        return false;
      }

      const response = await fetch(`/api/forms/${formId}/update`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(schema),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(typeof body.error === 'string' ? body.error : 'Failed to save form');
      }

      setSteps(savedSteps);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save form');
      return false;
    } finally {
      setSaving(false);
    }
  };

  // Other sections of the build sheet that read a field of this module.
  const flowUsages = (stepId: string, fieldId: string) =>
    kind === 'module' && slug ? flowUsagesOf(BUILD_SHEET_FLOW, slug, stepId, fieldId) : [];

  return {
    flowUsages,
    name,
    description,
    documentNumber,
    documentRevision,
    steps,
    saving,
    error,
    success,
    setName,
    setDescription,
    setDocumentNumber,
    setDocumentRevision,
    setSteps,
    setError,
    saveForm,
  };
}
