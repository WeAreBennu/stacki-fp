// Runs one Clients request at a time (#199): busy while it runs, and the
// server's message when it is refused.

import { useState } from 'react';
import type { CompanyReply } from '@/lib/companies/companyRequests';

export function useClientAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run<T>(request: () => Promise<CompanyReply<T>>, onDone: (data: T) => void): Promise<void> {
    setBusy(true);
    setError(null);
    const result = await request();
    setBusy(false);
    if (result.ok) return onDone(result.data);
    setError(result.message);
  }

  return { busy, error, run };
}
