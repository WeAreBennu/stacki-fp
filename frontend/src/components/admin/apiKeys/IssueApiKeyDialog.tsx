// Issues an API key: the admin names the system that will use it (e.g.
// "QP ERP"). The secret comes back once and is shown by IssuedKeyDialog.

import { useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eyebrow, fieldClass } from '@/components/ui/traveler';
import { authFetch } from '@/lib/db/authFetch';
import { cn } from '@/lib/utils';
import { issueApiKeyRequest } from '@/lib/apiKeys/apiKeyRequests';
import type { IssuedApiKey } from '@/lib/apiKeys/types';
import { API_KEY_NAME_MAX } from '@/lib/apiKeys/validation';
import { alertDestructive, dialogFooter, dialogHeader, dialogTitle, fieldLabel, outlineButton, primaryButton } from '../adminStyles';

interface IssueApiKeyDialogProps {
  onCancel: () => void;
  onIssued: (issued: IssuedApiKey) => void;
}

export function IssueApiKeyDialog({ onCancel, onIssued }: IssueApiKeyDialogProps) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return setMessage('Name is required');
    setMessage(null);
    setSaving(true);
    const result = await issueApiKeyRequest(authFetch, name.trim());
    setSaving(false);
    if (result.ok) return onIssued(result.data);
    setMessage(result.errors.name ?? result.message);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader className={dialogHeader}>
          <p className={eyebrow}>API keys · New</p>
          <DialogTitle className={dialogTitle}>Issue API key</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-sm text-foreground">
          The key gives read-only access to every submission through the API. Name it after the system that will use it.
        </DialogDescription>
        {message && (
          <div role="alert" className={alertDestructive}>
            <CircleAlert aria-hidden="true" />
            <span className="min-w-0 flex-1">{message}</span>
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="api-key-name" className={fieldLabel}>
              Name
            </label>
            <input
              id="api-key-name"
              className={cn(fieldClass, 'w-full')}
              value={name}
              maxLength={API_KEY_NAME_MAX}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <DialogFooter className={dialogFooter}>
            <button type="button" className={outlineButton} onClick={onCancel} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className={primaryButton} disabled={saving}>
              {saving ? 'Issuing...' : 'Issue key'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
