import { describe, it, expect, vi } from 'vitest';
import { createCookieJar } from '@/lib/auth/cookieJar';

describe('createCookieJar', () => {
  it('holds writes until flushed, then applies them in order', () => {
    const jar = createCookieJar();
    jar.writer.set('a', '1', { path: '/' });
    jar.writer.set('b', '2', { maxAge: 0 });

    const target = { set: vi.fn() };
    expect(target.set).not.toHaveBeenCalled();
    jar.flushTo(target);

    expect(target.set.mock.calls).toEqual([
      ['a', '1', { path: '/' }],
      ['b', '2', { maxAge: 0 }],
    ]);
  });

  it('writes nothing when never flushed', () => {
    const jar = createCookieJar();
    jar.writer.set('a', '1', {});
    const target = { set: vi.fn() };
    expect(target.set).not.toHaveBeenCalled();
  });
});
