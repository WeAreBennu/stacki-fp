// Form Builder Hook
// Manages form builder state and operations

import { useState, useEffect } from 'react';
import type { FormSchema, FormStep } from '@/lib/forms/types';
import { generateUniqueId } from '@/lib/forms/fieldUtils';
import { supabase } from '@/lib/db/supabase';
import { authFetch } from '@/lib/db/authFetch';

export function useFormBuilder(formId?: string) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState<FormStep[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (formId) {
      loadForm();
    } else {
      initializeNewForm();
    }
  }, [formId]);

  const initializeNewForm = () => {
    setSteps([{
      id: generateUniqueId('step'),
      title: 'Step 1',
      description: '',
      fields: [],
    }]);
  };

  const loadForm = async () => {
    try {
      const response = await authFetch(`/api/forms/${formId}`);
      if (!response.ok) throw new Error('Failed to load form');
      
      const schema: FormSchema = await response.json();
      setName(schema.name);
      setDescription(schema.description || '');
      setSteps(schema.steps);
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

    try {
      setSaving(true);
      setError(null);

      const schema = {
        name,
        description,
        version: 1,
        steps,
      };

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setError('You must be signed in to save forms');
        return false;
      }

      const url = formId ? `/api/forms/${formId}/update` : '/api/forms/create';
      const method = formId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(schema),
      });

      if (!response.ok) throw new Error('Failed to save form');

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);

      // Just created (no formId yet) - move to the edit URL for the new
      // form so a second save updates it instead of creating another one.
      if (!formId) {
        const created = await response.json();
        window.location.href = `/dev/forms/${created.id}/edit`;
      }

      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save form');
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    name,
    description,
    steps,
    saving,
    error,
    success,
    setName,
    setDescription,
    setSteps,
    setError,
    saveForm,
  };
}
