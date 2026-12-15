// Status of the signed-in customer's own edit requests on this submission
// (issue #88: "the client can see the status of their own edit requests").

import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import { eyebrow } from '@/components/ui/traveler';
import { isoDateTime } from '@/lib/format/isoDate';
import type { EditRequest } from '@/lib/editRequests/types';

interface MyEditRequestsListProps {
  reference: string;
  refreshKey: number;
}

export function MyEditRequestsList({ reference, refreshKey }: MyEditRequestsListProps) {
  const [requests, setRequests] = useState<EditRequest[] | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const response = await authFetch(`/api/submissions/mine/${reference}/edit-requests`);
        if (!response.ok) return;
        const body = await response.json();
        setRequests(Array.isArray(body) ? body : []);
      } catch {
        // Status is a convenience; a failed fetch just leaves the section empty.
      }
    })();
  }, [reference, refreshKey]);

  if (!requests || requests.length === 0) return null;

  return (
    <section aria-label="Your edit requests" className="space-y-2">
      <h2 className={eyebrow}>Your edit requests</h2>
      <ul className="space-y-1 text-sm">
        {requests.map((request) => (
          <li key={request.id} className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {isoDateTime(request.created_at)}
            </span>
            <span>{request.message}</span>
            <span className="font-mono text-xs uppercase tracking-wide">{request.status}</span>
            {request.resolution_note && (
              <p className="basis-full whitespace-pre-line text-muted-foreground">Note from QP: {request.resolution_note}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
