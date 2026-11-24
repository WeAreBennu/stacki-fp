// Adds a new client account already in this company (#199), by the same
// rules as User management: in `password` mode the admin sets a temporary
// password and shares it; in `email_link` mode the client gets an invite
// email. The server checks the email and password and audits the account.

import { useState } from 'react';
import { fieldLabel, fieldStack } from '@/components/forms/fieldStyles';
import { fieldClass } from '@/components/ui/traveler';
import type { ClientSignInMode } from '@/lib/auth/clientSignInMode';
import { authFetch } from '@/lib/db/authFetch';
import { createClientRequest } from '@/lib/companies/clients/clientRequests';
import { PasswordStrengthMeter } from '../../PasswordStrengthMeter';
import { ClientDialog } from './ClientDialog';
import { useClientAction } from './useClientAction';

interface AddClientDialogProps {
  companyId: string;
  companyName: string;
  mode: ClientSignInMode;
  onCancel: () => void;
  onAdded: (notice: string) => void;
}

const HOW: Record<ClientSignInMode, string> = {
  password: 'Set a temporary password and share it with them yourself: no email is sent. They choose their own when they first sign in.',
  email_link: 'They get an invite email with a link to sign in. They have no password.',
};

export function AddClientDialog({ companyId, companyName, mode, onCancel, onAdded }: AddClientDialogProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { busy, error, run } = useClientAction();

  const submit = () =>
    run(
      () => createClientRequest(authFetch, companyId, { email, password }, mode),
      () => onAdded(mode === 'password' ? `Added ${email.trim()}` : `Added ${email.trim()}. An invite email is on its way.`),
    );

  return (
    <ClientDialog
      title="Add client"
      description={`A new client account in ${companyName}. ${HOW[mode]}`}
      error={error}
      busy={busy}
      submitLabel="Add client"
      busyLabel="Adding..."
      onCancel={onCancel}
      onSubmit={submit}
    >
      <div className={fieldStack}>
        <label htmlFor="client-email" className={fieldLabel}>Email</label>
        <input id="client-email" type="email" autoComplete="off" required className={fieldClass} value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} />
      </div>
      {mode === 'password' && (
        <div className={fieldStack}>
          <label htmlFor="client-password" className={fieldLabel}>Temporary password</label>
          <input
            id="client-password"
            type="password"
            autoComplete="new-password"
            required
            aria-describedby="client-password-rules"
            className={fieldClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
          />
          <p id="client-password-rules" className="text-xs text-muted-foreground">
            At least 12 characters, with uppercase, lowercase, a number and a special character
          </p>
          <PasswordStrengthMeter password={password} />
        </div>
      )}
    </ClientDialog>
  );
}
