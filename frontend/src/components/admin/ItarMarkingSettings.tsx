// Admin editor for the ITAR marking shown on controlled forms and
// submissions, with a live preview of the banner.

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ItarBanner } from '@/components/confidential/ItarBanner';
import { DEFAULT_ITAR_MARKING } from '@/lib/confidential/markingText';
import { authFetch } from '@/lib/db/authFetch';

const URL = '/api/settings/itar-marking';

export function ItarMarkingSettings() {
  const [value, setValue] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    authFetch(URL)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error())))
      .then((body: { value: string }) => setValue(body.value))
      .catch(() => {
        setValue(DEFAULT_ITAR_MARKING);
        setStatus({ ok: false, message: 'Could not load the saved marking; showing the standard wording' });
      });
  }, []);

  const save = async () => {
    setSaving(true);
    setStatus(null);
    const response = await authFetch(URL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value }),
    }).catch(() => null);
    const body = await response?.json().catch(() => ({}));
    setSaving(false);
    if (response?.ok) {
      setValue(body.value);
      setStatus({ ok: true, message: 'Marking saved' });
    } else {
      setStatus({ ok: false, message: body?.error || 'Failed to save marking' });
    }
  };

  if (value === null) return <p className="text-muted-foreground">Loading...</p>;

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="itar-marking">ITAR marking text</Label>
        <p id="itar-marking-help" className="text-sm text-muted-foreground">
          Shown on every form with a confidential field, and on its submissions.
        </p>
        <Textarea
          id="itar-marking"
          aria-describedby="itar-marking-help"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          rows={6}
          maxLength={4000}
          className="mt-2"
        />
      </div>

      <div className="flex gap-2">
        <Button onClick={save} disabled={saving || !value.trim()}>{saving ? 'Saving...' : 'Save'}</Button>
        <Button variant="outline" onClick={() => setValue(DEFAULT_ITAR_MARKING)}>Use standard wording</Button>
      </div>

      {status && (
        <p role="status" className={status.ok ? 'text-sm text-green-800' : 'text-sm text-red-700'}>
          {status.message}
        </p>
      )}

      <div>
        <p className="mb-2 text-sm font-medium">Preview</p>
        <ItarBanner marking={value} />
      </div>
    </div>
  );
}
