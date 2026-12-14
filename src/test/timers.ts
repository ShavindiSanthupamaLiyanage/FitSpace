import { vi } from 'vitest';

// The services wait a fake "network delay" with setTimeout. With fake timers active,
// this skips that delay and returns (or throws) whatever the service call produced.
export const finishWithFakeTimers = async <T>(pending: Promise<T>): Promise<T> => {
  // Attach a handler right away so a rejection is never reported as "unhandled"
  const settled = pending.then(
    () => undefined,
    () => undefined,
  );
  await vi.runAllTimersAsync();
  await settled;
  return pending;
};

// Fake `fetch` answering with a JSON body (or a failed HTTP status)
export const jsonResponse = (body: unknown, ok = true): Response =>
  ({ ok, json: () => Promise.resolve(body) }) as Response;
