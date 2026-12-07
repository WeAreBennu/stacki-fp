// Runs work that must not delay or fail the response. On Cloudflare Workers
// the adapter puts the ExecutionContext on locals.cfContext and waitUntil
// keeps the Worker alive until the work settles, so the response returns at
// once. Without it (astro dev, tests) the work runs inline and is awaited.
// The work is expected to handle its own errors; anything it still throws
// is swallowed here so it can never turn a finished request into a failure.

export interface WaitUntilContext {
  waitUntil(promise: Promise<unknown>): void;
}

export async function runAfterResponse(
  context: WaitUntilContext | undefined,
  work: () => Promise<void>,
): Promise<void> {
  const settled = work().catch(() => undefined);
  if (context) {
    context.waitUntil(settled);
    return;
  }
  await settled;
}
