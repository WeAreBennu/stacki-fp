// Form fields for CreateUserDialog: email, role, password and company (picked
// from the active companies, #198: required for a client, optional for staff).
// Who gets a password follows the client sign-in mode: staff always, clients
// only in `password` mode (a temporary one). In `email_link` mode a client
// gets an invite email instead.

import { fieldClass } from '@/components/ui/traveler';
import { cn } from '@/lib/utils';
import { fieldLabel } from './adminStyles';
import type { CreateUserInput } from '@/lib/users/types';
import { usesPassword, type ClientSignInMode } from '@/lib/auth/clientSignInMode';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import { CompanyPicker } from './CompanyPicker';
import { useCompanyOptions } from './useCompanyOptions';

interface CreateUserFieldsProps {
  formData: CreateUserInput;
  onChange: (formData: CreateUserInput) => void;
  loading: boolean;
  mode: ClientSignInMode;
}

const label = fieldLabel;
const field = cn(fieldClass, 'w-full disabled:cursor-not-allowed disabled:opacity-50');

// A role without a password (a client in email_link mode) drops any typed one.
function withRole(formData: CreateUserInput, role: CreateUserInput['role'], mode: ClientSignInMode): CreateUserInput {
  return usesPassword(role, mode) ? { ...formData, role } : { ...formData, role, password: undefined };
}

export function CreateUserFields({ formData, onChange, loading, mode }: CreateUserFieldsProps) {
  const hasPassword = usesPassword(formData.role, mode);
  const companies = useCompanyOptions();
  return (
    <>
      <div className="space-y-1.5">
        <label htmlFor="email" className={label}>Email</label>
        <input
          id="email"
          type="email"
          autoComplete="off"
          className={field}
          value={formData.email}
          onChange={e => onChange({ ...formData, email: e.target.value })}
          required
          disabled={loading}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="role" className={label}>Role</label>
        <select
          id="role"
          className={field}
          value={formData.role}
          onChange={e => onChange(withRole(formData, e.target.value as CreateUserInput['role'], mode))}
          disabled={loading}
        >
          <option value="client">Client</option>
          <option value="admin">Admin</option>
          <option value="developer">Developer</option>
        </select>
      </div>

      {!hasPassword && (
        <p className="text-xs text-muted-foreground">
          Clients have no password. Creating the account emails them an invite link: they open it, add their details and land on their build sheets. Later they sign in with a one-time email link.
        </p>
      )}

      {hasPassword && (
        <div className="space-y-1.5">
          <label htmlFor="password" className={label}>Password</label>
          <p id="password-temporary" className="text-xs text-muted-foreground">
            A temporary password. No email is sent: share it with them yourself. They choose their own when they
            first sign in.
          </p>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-describedby="password-temporary password-rules"
            className={field}
            value={formData.password ?? ''}
            onChange={e => onChange({ ...formData, password: e.target.value })}
            required
            disabled={loading}
          />
          <p id="password-rules" className="text-xs text-muted-foreground">
            At least 12 characters, with uppercase, lowercase, a number and a special character
          </p>
          <PasswordStrengthMeter password={formData.password ?? ''} />
        </div>
      )}

      <CompanyPicker
        id="company"
        value={formData.company_id ?? ''}
        options={companies.options}
        status={companies.status}
        required={formData.role === 'client'}
        disabled={loading}
        onChange={company_id => onChange({ ...formData, company_id })}
      />
    </>
  );
}
