// Shows a newly issued key's secret, once. Only its hash is stored, so it
// cannot be shown again: the admin copies it into the system that uses it.

import { useState } from 'react';
import { Copy } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eyebrow } from '@/components/ui/traveler';
import type { IssuedApiKey } from '@/lib/apiKeys/types';
import { dialogFooter, dialogHeader, dialogTitle, outlineButton, primaryButton } from '../adminStyles';

interface IssuedKeyDialogProps {
  issued: IssuedApiKey;
  onDone: () => void;
}

export function IssuedKeyDialog({ issued, onDone }: IssuedKeyDialogProps) {
  const [copied, setCopied] = useState(false);

  const copy = () =>
    navigator.clipboard.writeText(issued.secret).then(
      () => setCopied(true),
      () => setCopied(false),
    );

  return (
    <Dialog open onOpenChange={(open) => !open && onDone()}>
      <DialogContent className="max-w-lg">
        <DialogHeader className={dialogHeader}>
          <p className={eyebrow}>API keys · {issued.key.name}</p>
          <DialogTitle className={dialogTitle}>Copy the key now</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-sm text-foreground">
          This is the only time the key is shown. Store it in the system that will use it; if it is lost, revoke it and
          issue a new one.
        </DialogDescription>
        <code aria-label="API key" className="block break-all rounded-md border border-input bg-card p-3 font-mono text-sm">
          {issued.secret}
        </code>
        <p role="status" className="text-sm font-semibold text-success empty:hidden">
          {copied ? 'Copied to the clipboard' : ''}
        </p>
        <DialogFooter className={dialogFooter}>
          <button type="button" className={outlineButton} onClick={copy}>
            <Copy aria-hidden="true" />
            Copy key
          </button>
          <button type="button" className={primaryButton} onClick={onDone}>
            Done
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
