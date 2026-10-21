// Promise-based confirm: confirm(message) resolves true or false from the dialog.
// Render `dialog` once in the component tree that calls confirm.

import { createElement, useCallback, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/flows/ConfirmDialog';

interface PendingConfirm {
  message: string;
  confirmLabel: string;
}

export function useConfirm() {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const settle = useCallback((ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setPending(null);
  }, []);

  const confirm = useCallback(
    (message: string, confirmLabel = 'Remove') =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setPending({ message, confirmLabel });
      }),
    [],
  );

  const dialog = createElement(ConfirmDialog, {
    open: pending !== null,
    message: pending?.message ?? '',
    confirmLabel: pending?.confirmLabel ?? 'Remove',
    onConfirm: () => settle(true),
    onCancel: () => settle(false),
  });

  return { confirm, dialog };
}
