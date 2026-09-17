// Visual password strength indicator, extracted from CreateUserDialog

import { useMemo } from 'react';
import { checkPasswordStrength } from '@/lib/users/validation';

interface PasswordStrengthMeterProps {
  password: string;
}

function getStrengthColor(score: number): string {
  if (score < 3) return 'bg-red-500';
  if (score < 5) return 'bg-yellow-500';
  return 'bg-green-500';
}

function getStrengthLabel(score: number): string {
  if (score < 3) return 'Weak';
  if (score < 5) return 'Medium';
  return 'Strong';
}

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const strength = useMemo(() => (password ? checkPasswordStrength(password) : null), [password]);

  if (!strength) return null;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${getStrengthColor(strength.score)}`}
            style={{ width: `${(strength.score / 6) * 100}%` }}
          />
        </div>
        <span className="text-xs font-medium">{getStrengthLabel(strength.score)}</span>
      </div>
      {strength.feedback.length > 0 && (
        <ul className="text-xs text-gray-600 space-y-0.5">
          {strength.feedback.map((item, index) => (
            <li key={index}>• {item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
