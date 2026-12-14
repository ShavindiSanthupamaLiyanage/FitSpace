import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useAsyncData } from './useAsyncData';

describe('useAsyncData', () => {
  it('starts in the loading state', () => {
    const fetcher = vi.fn(() => new Promise<string>(() => {})); // never settles
    const { result } = renderHook(() => useAsyncData(fetcher));

    expect(result.current.state).toEqual({ status: 'loading' });
  });

  it('moves to success with the data the fetcher resolves with', async () => {
    const fetcher = vi.fn().mockResolvedValue(['yoga', 'hiit']);
    const { result } = renderHook(() => useAsyncData(fetcher));

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(result.current.state).toEqual({ status: 'success', data: ['yoga', 'hiit'] });
  });

  it('moves to error with the message of the error the fetcher throws', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('Could not load the classes.'));
    const { result } = renderHook(() => useAsyncData(fetcher));

    await waitFor(() => expect(result.current.state.status).toBe('error'));
    expect(result.current.state).toEqual({ status: 'error', message: 'Could not load the classes.' });
  });

  it('uses a generic message when something other than an Error is thrown', async () => {
    const fetcher = vi.fn().mockRejectedValue('boom');
    const { result } = renderHook(() => useAsyncData(fetcher));

    await waitFor(() => expect(result.current.state.status).toBe('error'));
    expect(result.current.state).toEqual({
      status: 'error',
      message: 'Something went wrong. Please try again.',
    });
  });

  it('reload shows the spinner again and fetches a second time', async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new Error('fail')).mockResolvedValueOnce('ok');
    const { result } = renderHook(() => useAsyncData(fetcher));
    await waitFor(() => expect(result.current.state.status).toBe('error'));

    act(() => result.current.reload());
    expect(result.current.state.status).toBe('loading');

    await waitFor(() => expect(result.current.state).toEqual({ status: 'success', data: 'ok' }));
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('refresh fetches again but keeps the old data on screen meanwhile', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce('first').mockResolvedValueOnce('second');
    const { result } = renderHook(() => useAsyncData(fetcher));
    await waitFor(() => expect(result.current.state).toEqual({ status: 'success', data: 'first' }));

    act(() => result.current.refresh());
    expect(result.current.state).toEqual({ status: 'success', data: 'first' });

    await waitFor(() => expect(result.current.state).toEqual({ status: 'success', data: 'second' }));
  });

  it('ignores an answer that arrives after the component has gone', async () => {
    let resolveFetch: (value: string) => void = () => {};
    const fetcher = vi.fn(() => new Promise<string>((resolve) => (resolveFetch = resolve)));
    const { result, unmount } = renderHook(() => useAsyncData(fetcher));

    unmount();
    resolveFetch('too late');
    await Promise.resolve();

    expect(result.current.state).toEqual({ status: 'loading' });
  });
});
