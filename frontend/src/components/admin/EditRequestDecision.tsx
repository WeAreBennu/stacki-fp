// Approve or decline one pending edit request, with an optional note the
// client sees next to the outcome (#251).

import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RESOLUTION_NOTE_MAX } from '@/lib/editRequests/validation';

interface EditRequestDecisionProps {
  resolving: boolean;
  onResolve: (status: 'approved' | 'declined', note?: string) => void;
}

export function EditRequestDecision({ resolving, onResolve }: EditRequestDecisionProps) {
  const noteId = useId();
  const [note, setNote] = useState('');
  const resolveAs = (status: 'approved' | 'declined') => onResolve(status, note.trim() || undefined);

  return (
    <div className="flex min-w-56 flex-col gap-2 text-left whitespace-normal">
      <Label htmlFor={noteId} className="text-xs">Note to the client (optional)</Label>
      <Textarea id={noteId} value={note} rows={2} maxLength={RESOLUTION_NOTE_MAX} onChange={(e) => setNote(e.target.value)} />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" disabled={resolving} onClick={() => resolveAs('approved')}>
          Approve
        </Button>
        <Button size="sm" variant="outline" disabled={resolving} onClick={() => resolveAs('declined')}>
          Decline
        </Button>
      </div>
    </div>
  );
}
