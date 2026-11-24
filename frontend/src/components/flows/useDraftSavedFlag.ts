// True when Save Draft brought the customer to this page. Reads the address
// after mount (islands also render on the server) and then drops the flag.
import { useEffect, useState } from 'react';
import { isDraftSaved, withoutDraftSaved } from '@/lib/flows/draftSaved';

export function useDraftSavedFlag(): boolean {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const { pathname, search, hash } = window.location;
    if (!isDraftSaved(search)) return;
    setSaved(true);
    window.history.replaceState(window.history.state, '', withoutDraftSaved(pathname, search, hash));
  }, []);

  return saved;
}
