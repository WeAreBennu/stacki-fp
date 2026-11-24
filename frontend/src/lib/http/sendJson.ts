// Sends a JSON body to one of our API routes and reads the reply. The fetcher
// is passed in: authFetch for signed-in calls (it adds the session), plain
// fetch for public ones. Never throws: a network error or an unreadable reply
// is a refusal without field errors.

export type JsonFetcher = (url: string, init: RequestInit) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

export type SendResult =
  | { ok: true; reply: Record<string, unknown> }
  // details: field errors from the server, or null when it gave none.
  | { ok: false; details: Record<string, string> | null };

export async function sendJson(url: string, method: 'POST' | 'PUT', body: unknown, fetcher: JsonFetcher): Promise<SendResult> {
  try {
    const response = await fetcher(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const reply = (await response.json()) as Record<string, unknown>;
    if (response.ok) return { ok: true, reply };
    return { ok: false, details: (reply.details as Record<string, string> | undefined) ?? null };
  } catch {
    return { ok: false, details: null };
  }
}
