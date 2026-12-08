// Admin panel of client edit requests on a submission (issue #88): approve
// or decline, each through its own audited resolution. Approving does not
// edit the submission itself - the admin still makes that change below,
// with an edit reason referencing the request.

import { Button } from '@/components/ui/button';
import { isoDateTime } from '@/lib/format/isoDate';
import { useEditRequestsPanel } from '@/lib/editRequests/useEditRequestsPanel';
import type { EditRequest } from '@/lib/editRequests/types';
import { linkButton, table, td, th, tr } from './adminStyles';

interface EditRequestsPanelProps {
  submissionId: string;
  // Prefills the edit reason below with a reference to this request (#251)
  // and focuses it, so the admin's form-data edit records why it was made.
  onUseForEdit?: (request: EditRequest) => void;
}

export function EditRequestsPanel({ submissionId, onUseForEdit }: EditRequestsPanelProps) {
  const { expanded, setExpanded, requests, error, resolvingId, resolve } = useEditRequestsPanel(submissionId);
  const pendingCount = requests?.filter((r) => r.status === 'pending').length ?? 0;

  return (
    <section aria-label="Edit requests" className="space-y-2">
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)} className={linkButton}>
        {expanded ? 'Hide' : 'Show'} edit requests{pendingCount > 0 ? ` (${pendingCount} pending)` : ''}
      </button>

      {expanded && (
        <div className="space-y-2">
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {requests === null && !error && <p className="text-sm text-muted-foreground">Loading...</p>}
          {requests?.length === 0 && <p className="text-sm text-muted-foreground">No edit requests yet.</p>}
          {requests && requests.length > 0 && (
            <table className={table}>
              <thead>
                <tr>
                  <th scope="col" className={th}>Requested</th>
                  <th scope="col" className={th}>Message</th>
                  <th scope="col" className={th}>Status</th>
                  <th scope="col" className={th}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id} className={tr}>
                    <td className={`${td} whitespace-nowrap font-mono text-xs tabular-nums`}>
                      {isoDateTime(request.created_at)}
                    </td>
                    <td className={td}>{request.message}</td>
                    <td className={td}>{request.status}</td>
                    <td className={`${td} whitespace-nowrap text-right`}>
                      {request.status === 'pending' && (
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={resolvingId === request.id}
                            onClick={() => resolve(request.id, 'approved')}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={resolvingId === request.id}
                            onClick={() => resolve(request.id, 'declined')}
                          >
                            Decline
                          </Button>
                        </div>
                      )}
                      {request.status === 'approved' && onUseForEdit && (
                        <Button size="sm" variant="outline" onClick={() => onUseForEdit(request)}>
                          Use for edit
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}
