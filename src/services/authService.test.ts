import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { finishWithFakeTimers, jsonResponse } from '../test/timers';
import type { User } from '../types';

const users = (): User[] => [
  { id: 1, name: 'System Admin', email: 'admin@fitspace.com', role: 'admin', mockPassword: 'demo1234' },
  { id: 2, name: 'Thisal Gamage', email: 'thisal@gmail.com', role: 'member', mockPassword: 'demo1234' },
];

let auth: typeof import('./authService');
const fetchMock = vi.fn();

beforeEach(async () => {
  vi.resetModules(); // fresh in-memory users for every test
  vi.useFakeTimers();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(jsonResponse(users()));
  vi.stubGlobal('fetch', fetchMock);
  auth = await import('./authService');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('login', () => {
  it('returns a session for the right email and password', async () => {
    const session = await finishWithFakeTimers(auth.login('thisal@gmail.com', 'demo1234'));

    expect(session.user).toEqual({ id: 2, name: 'Thisal Gamage', email: 'thisal@gmail.com', role: 'member' });
    expect(session.token).toContain('mock-jwt-2-');
    expect(session.expiresAt).toBeGreaterThan(Date.now());
  });

  it('never puts the password in the session', async () => {
    const session = await finishWithFakeTimers(auth.login('thisal@gmail.com', 'demo1234'));
    expect(session.user).not.toHaveProperty('mockPassword');
  });

  it('ignores letter case and surrounding spaces in the email', async () => {
    const session = await finishWithFakeTimers(auth.login('  THISAL@Gmail.com ', 'demo1234'));
    expect(session.user.id).toBe(2);
  });

  it('gives the same message for a wrong password and an unknown email', async () => {
    await expect(finishWithFakeTimers(auth.login('thisal@gmail.com', 'wrong'))).rejects.toThrow(
      'Incorrect email or password',
    );
    await expect(finishWithFakeTimers(auth.login('nobody@gmail.com', 'demo1234'))).rejects.toThrow(
      'Incorrect email or password',
    );
  });

  it('reports a failure to load the user data', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null, false));
    await expect(finishWithFakeTimers(auth.login('thisal@gmail.com', 'demo1234'))).rejects.toThrow(
      'Could not load user data. Please try again.',
    );
  });
});

describe('register', () => {
  it('creates a member who can then sign in', async () => {
    await finishWithFakeTimers(auth.register('  New Member ', 'new@gmail.com', 'password1'));

    const session = await finishWithFakeTimers(auth.login('new@gmail.com', 'password1'));
    expect(session.user).toMatchObject({ name: 'New Member', role: 'member' });
  });

  it('rejects an email that already has an account', async () => {
    await expect(
      finishWithFakeTimers(auth.register('Copy Cat', 'THISAL@gmail.com', 'password1')),
    ).rejects.toThrow('An account with this email already exists');
  });
});

describe('resetPassword', () => {
  it('changes the password so the new one works and the old one does not', async () => {
    await finishWithFakeTimers(auth.resetPassword('thisal@gmail.com', 'newpass123'));

    await expect(finishWithFakeTimers(auth.login('thisal@gmail.com', 'demo1234'))).rejects.toThrow();
    const session = await finishWithFakeTimers(auth.login('thisal@gmail.com', 'newpass123'));
    expect(session.user.id).toBe(2);
  });

  it('rejects reusing the current password', async () => {
    await expect(finishWithFakeTimers(auth.resetPassword('thisal@gmail.com', 'demo1234'))).rejects.toThrow(
      'Your new password must be different from your current one',
    );
  });

  it('rejects an email with no account', async () => {
    await expect(finishWithFakeTimers(auth.resetPassword('nobody@gmail.com', 'newpass123'))).rejects.toThrow(
      'No account found with this email address',
    );
  });
});

describe('emailExists', () => {
  it('tells apart known and unknown emails', async () => {
    expect(await finishWithFakeTimers(auth.emailExists('admin@fitspace.com'))).toBe(true);
    expect(await finishWithFakeTimers(auth.emailExists('nobody@gmail.com'))).toBe(false);
  });
});
