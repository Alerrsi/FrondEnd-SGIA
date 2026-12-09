import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => vi.useRealTimers());

describe('useLoginSplash', () => {
  it('no se muestra al abrir la app y dura LOGIN_SPLASH_MS tras iniciar sesión', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    vi.resetModules();
    const { useLoginSplash, startLoginSplash, LOGIN_SPLASH_MS } = await import('./use-login-splash');

    const { result, rerender } = renderHook(() => useLoginSplash());
    expect(result.current).toBe(false);

    startLoginSplash();
    rerender();
    expect(result.current).toBe(true);

    act(() => vi.advanceTimersByTime(LOGIN_SPLASH_MS - 1));
    expect(result.current).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(false);
  });
});
