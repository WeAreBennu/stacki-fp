// QA preview of the build sheet: the real FlowRunner with a backend that keeps
// everything in this browser. No sign-in, no API, no database, no uploads.
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { FlowBackendContext } from '@/components/flows/flowBackend';
import { DraftSavedNotice } from '@/components/flows/DraftSavedNotice';
import { FlowRunner } from '@/components/flows/FlowRunner';
import { useDraftSavedFlag } from '@/components/flows/useDraftSavedFlag';
import { clearPreview, localFlowBackend, memoryStore, type KeyValueStore } from '@/components/flows/localFlowBackend';
import { draftSavedHref } from '@/lib/flows/draftSaved';

// localStorage keeps answers across reloads; private windows or blocked
// storage fall back to memory, which lasts until the tab closes.
function browserStore(): KeyValueStore {
  try {
    const probe = '__qp_preview_probe__';
    window.localStorage.setItem(probe, probe);
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return memoryStore();
  }
}

// The preview has no submission history, so Save Draft reloads the preview,
// which resumes the draft and confirms the save above it.
function reloadAfterDraftSaved(): void {
  window.location.assign(draftSavedHref(window.location.pathname));
}

function startOver(store: KeyValueStore): void {
  clearPreview(store);
  window.location.reload();
}

export function QaBuildSheet() {
  const store = useMemo(browserStore, []);
  const backend = useMemo(() => localFlowBackend(store), [store]);
  const draftSaved = useDraftSavedFlag();

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
      <header className="qp-band-pattern shrink-0 bg-band text-band-foreground">
        <div className="flex items-center gap-3 px-4 py-3 sm:px-8">
          <img src="/brand/qp-logo-horizontal-white.png" alt="QP Technologies" className="h-[22px] w-auto" />
          <span className="border-l border-band-muted/60 pl-3 text-xs font-light uppercase tracking-[0.12em]">
            Build Sheet Portal
          </span>
        </div>
      </header>
      <div role="note" className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-2 text-sm sm:px-8">
        <p>
          <strong>Preview for review.</strong> Nothing here is sent to QP or saved anywhere but this
          browser. Uploaded files are not stored.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => startOver(store)}>
          Start over
        </Button>
      </div>
      <main className="min-h-0 flex-1">
        {draftSaved && (
          <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-8">
            <DraftSavedNotice />
          </div>
        )}
        <FlowBackendContext.Provider value={backend}>
          <FlowRunner onDraftSaved={reloadAfterDraftSaved} />
        </FlowBackendContext.Provider>
      </main>
    </div>
  );
}
