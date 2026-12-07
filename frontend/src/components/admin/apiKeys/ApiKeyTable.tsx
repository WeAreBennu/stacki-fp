// The API keys table on /admin/api-keys: name, visible prefix, when it was
// issued and last used, and its status, with Revoke on active keys.

import { cn } from '@/lib/utils';
import { isoDateTime } from '@/lib/format/isoDate';
import type { ApiKey } from '@/lib/apiKeys/types';
import { MarkDot, markClass } from '../StatusMark';
import { emptyBlock, mono, outlineButton, smallButton, table, td, th, tr } from '../adminStyles';

interface ApiKeyTableProps {
  keys: readonly ApiKey[];
  onRevoke: (key: ApiKey) => void;
}

const COLUMNS = ['Name', 'Key', 'Issued', 'Last used', 'Status', 'Actions'];

export function ApiKeyTable({ keys, onRevoke }: ApiKeyTableProps) {
  if (keys.length === 0) return <p className={emptyBlock}>No API keys yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className={table}>
        <caption className="sr-only">API keys</caption>
        <thead>
          <tr>
            {COLUMNS.map((label) => (
              <th key={label} scope="col" className={th}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {keys.map((key) => (
            <tr key={key.id} className={tr}>
              <td className={cn(td, 'font-semibold')}>{key.name}</td>
              <td className={cn(td, mono)}>{key.prefix}...</td>
              <td className={cn(td, mono)}>{isoDateTime(key.created_at)}</td>
              <td className={cn(td, mono)}>{key.last_used_at ? isoDateTime(key.last_used_at) : 'Never'}</td>
              <td className={td}>
                <span className={cn(markClass, key.revoked_at ? 'text-muted-foreground' : 'text-success')}>
                  <MarkDot />
                  {key.revoked_at ? `Revoked ${isoDateTime(key.revoked_at)}` : 'Active'}
                </span>
              </td>
              <td className={td}>
                {!key.revoked_at && (
                  <button type="button" className={cn(outlineButton, smallButton)} onClick={() => onRevoke(key)}>
                    Revoke<span className="sr-only"> {key.name}</span>
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
