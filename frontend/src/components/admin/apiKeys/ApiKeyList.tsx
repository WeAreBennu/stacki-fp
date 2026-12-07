// API keys (/admin/api-keys): the read-only keys QP systems use for the
// public API (docs/api.md). Issue shows the new secret once; Revoke stops a
// key at once. Changes are announced in a status line.

import { useEffect, useState } from 'react';
import { CircleAlert, Plus } from 'lucide-react';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import { authFetch } from '@/lib/db/authFetch';
import { listApiKeysRequest, revokeApiKeyRequest } from '@/lib/apiKeys/apiKeyRequests';
import type { ApiKey, IssuedApiKey } from '@/lib/apiKeys/types';
import { alertDestructive, pageFacts, pageMain, primaryButton } from '../adminStyles';
import { ApiKeyTable } from './ApiKeyTable';
import { IssueApiKeyDialog } from './IssueApiKeyDialog';
import { IssuedKeyDialog } from './IssuedKeyDialog';
import { RevokeApiKeyDialog } from './RevokeApiKeyDialog';

export function ApiKeyList() {
  const [keys, setKeys] = useState<ApiKey[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [issuing, setIssuing] = useState(false);
  const [issued, setIssued] = useState<IssuedApiKey | null>(null);
  const [revoking, setRevoking] = useState<ApiKey | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const result = await listApiKeysRequest(authFetch);
    if (result.ok) setKeys(result.data);
    else setError(result.message);
  };

  useEffect(() => {
    load();
  }, []);

  const revoke = async (key: ApiKey) => {
    setBusy(true);
    const result = await revokeApiKeyRequest(authFetch, key.id);
    setBusy(false);
    setRevoking(null);
    if (!result.ok) return setError(result.message);
    setNotice(`Revoked ${key.name}`);
    load();
  };

  const active = (keys ?? []).filter((key) => !key.revoked_at).length;

  return (
    <main className={pageMain}>
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Admin · API keys</p>
          <h1 className={pageTitle}>API keys</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {keys && <p className={pageFacts}>{keys.length} keys · {active} active</p>}
          <button type="button" className={primaryButton} onClick={() => setIssuing(true)}>
            <Plus aria-hidden="true" />
            Issue key
          </button>
        </div>
      </header>

      <p className="max-w-2xl text-sm text-muted-foreground">
        Keys give QP systems read-only access to submissions through the API at /api/v1. See the API guide in the
        repository (docs/api.md) for how to use one.
      </p>

      <p role="status" className="text-sm font-semibold text-success empty:hidden">
        {notice}
      </p>

      {error && (
        <div role="alert" className={alertDestructive}>
          <CircleAlert aria-hidden="true" />
          <span className="min-w-0 flex-1">{error}</span>
        </div>
      )}

      {keys === null && !error ? (
        <p className="text-sm text-muted-foreground">Loading API keys...</p>
      ) : (
        <ApiKeyTable keys={keys ?? []} onRevoke={setRevoking} />
      )}

      {issuing && (
        <IssueApiKeyDialog
          onCancel={() => setIssuing(false)}
          onIssued={(result) => {
            setIssuing(false);
            setIssued(result);
            setNotice(`Issued ${result.key.name}`);
            load();
          }}
        />
      )}
      {issued && <IssuedKeyDialog issued={issued} onDone={() => setIssued(null)} />}
      {revoking && (
        <RevokeApiKeyDialog name={revoking.name} revoking={busy} onCancel={() => setRevoking(null)} onConfirm={() => revoke(revoking)} />
      )}
    </main>
  );
}
