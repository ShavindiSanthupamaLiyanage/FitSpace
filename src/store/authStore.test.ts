import { beforeEach, describe, expect, it } from 'vitest';
import { isSessionValid, useAuthStore } from './authStore';
import { makeSession } from '../test/fixtures';

beforeEach(() => {
  useAuthStore.getState().signOut();
  sessionStorage.clear();
});

describe('useAuthStore', () => {
  it('starts with nobody signed in', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(isSessionValid(state)).toBe(false);
  });

  it('signIn stores the user, token and expiry', () => {
    const session = makeSession();
    useAuthStore.getState().signIn(session);

    expect(useAuthStore.getState()).toMatchObject({
      user: session.user,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  it('signOut clears the whole session', () => {
    useAuthStore.getState().signIn(makeSession());
    useAuthStore.getState().signOut();

    expect(useAuthStore.getState()).toMatchObject({ user: null, token: null, expiresAt: null });
  });

  it('updateUserName changes only the name of the signed-in user', () => {
    useAuthStore.getState().signIn(makeSession());
    useAuthStore.getState().updateUserName('New Name');

    expect(useAuthStore.getState().user).toMatchObject({ id: 2, name: 'New Name', role: 'member' });
  });

  it('updateUserName does nothing when nobody is signed in', () => {
    useAuthStore.getState().updateUserName('Ghost');
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('keeps the session in sessionStorage, so it ends when the tab closes', () => {
    useAuthStore.getState().signIn(makeSession());
    expect(sessionStorage.getItem('fitspace-auth')).toContain('mock-jwt-2-1');
  });
});

describe('isSessionValid', () => {
  it('is true for a signed-in user whose token has not expired', () => {
    useAuthStore.getState().signIn(makeSession());
    expect(isSessionValid(useAuthStore.getState())).toBe(true);
  });

  it('is false once the token has expired', () => {
    useAuthStore.getState().signIn(makeSession({ expiresAt: Date.now() - 1000 }));
    expect(isSessionValid(useAuthStore.getState())).toBe(false);
  });
});
