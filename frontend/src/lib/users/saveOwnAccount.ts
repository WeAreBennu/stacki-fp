// Sends the caller's own account fields to PUT /api/profile. The fetcher is
// passed in (authFetch in the app) so the request carries the session.

export type AccountFetcher = (url: string, init: RequestInit) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

export type SaveResult =
  | { ok: true; reply: Record<string, unknown> }
  // details: field errors from the server, or null when it gave none.
  | { ok: false; details: Record<string, string> | null };

export async function saveOwnAccount(body: unknown, fetcher: AccountFetcher): Promise<SaveResult> {
  try {
    const response = await fetcher('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const reply = (await response.json()) as Record<string, unknown>;
    if (response.ok) return { ok: true, reply };
    return { ok: false, details: (reply.details as Record<string, string> | undefined) ?? null };
  } catch {
    return { ok: false, details: null };
  }
}
