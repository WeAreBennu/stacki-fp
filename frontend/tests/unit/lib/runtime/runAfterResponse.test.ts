import { describe, expect, it, vi } from 'vitest';
import { runAfterResponse } from '@/lib/runtime/runAfterResponse';

describe('runAfterResponse', () => {
  it('hands the work to waitUntil and returns without waiting for it', async () => {
    let finish: () => void = () => undefined;
    const work = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const context = { waitUntil: vi.fn() };

    await runAfterResponse(context, work);

    expect(work).toHaveBeenCalledOnce();
    expect(context.waitUntil).toHaveBeenCalledWith(expect.any(Promise));
    finish();
    await expect(context.waitUntil.mock.calls[0][0]).resolves.toBeUndefined();
  });

  it('runs the work inline when there is no Workers context', async () => {
    const order: string[] = [];
    await runAfterResponse(undefined, async () => {
      order.push('work');
    });
    order.push('after');
    expect(order).toEqual(['work', 'after']);
  });

  it('never rejects, even when the work throws', async () => {
    await expect(runAfterResponse(undefined, async () => Promise.reject(new Error('x')))).resolves.toBeUndefined();
    const context = { waitUntil: vi.fn() };
    await runAfterResponse(context, async () => Promise.reject(new Error('y')));
    await expect(context.waitUntil.mock.calls[0][0]).resolves.toBeUndefined();
  });
});
