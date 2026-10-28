// Form fields for CreateUserDialog: email, password, role, company name

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import type { CreateUserInput } from '@/lib/users/types';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

interface CreateUserFieldsProps {
  formData: CreateUserInput;
  onChange: (formData: CreateUserInput) => void;
  loading: boolean;
}

export function CreateUserFields({ formData, onChange, loading }: CreateUserFieldsProps) {
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="off"
          value={formData.email}
          onChange={e => onChange({ ...formData, email: e.target.value })}
          required
          disabled={loading}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          aria-describedby="password-rules"
          value={formData.password}
          onChange={e => onChange({ ...formData, password: e.target.value })}
          required
          disabled={loading}
        />
        <p id="password-rules" className="text-xs text-muted-foreground">
          At least 12 characters, with uppercase, lowercase, a number and a special character
        </p>
        <PasswordStrengthMeter password={formData.password} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="role">Role</Label>
        <NativeSelect
          id="role"
          value={formData.role}
          onChange={e => onChange({ ...formData, role: e.target.value as CreateUserInput['role'] })}
          disabled={loading}
        >
          <option value="client">Client</option>
          <option value="admin">Admin</option>
          <option value="developer">Developer</option>
        </NativeSelect>
      </div>

      <div className="space-y-2">
        <Label htmlFor="company">
          Company name <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="company"
          type="text"
          value={formData.company_name}
          onChange={e => onChange({ ...formData, company_name: e.target.value })}
          disabled={loading}
        />
      </div>
    </>
  );
}
