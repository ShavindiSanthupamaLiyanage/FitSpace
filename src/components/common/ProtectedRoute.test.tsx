import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import ProtectedRoute from './ProtectedRoute';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { makeSession } from '../../test/fixtures';
import type { Role } from '../../types';

// Shows where the user was sent from, so a test can check the "come back after login" hint
function LoginPage() {
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  return <p>Login page (from: {from ?? 'nowhere'})</p>;
}

const renderRoute = (path: string, allowedRoles?: Role[]) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<p>Home page</p>} />
        <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
          <Route path="/my-bookings" element={<p>Secret bookings</p>} />
          <Route path="/admin" element={<p>Admin area</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  useAuthStore.getState().signOut();
  useToastStore.setState({ toasts: [] });
  sessionStorage.clear();
});

describe('ProtectedRoute', () => {
  it('sends a signed-out visitor to the login page and remembers where they wanted to go', () => {
    renderRoute('/my-bookings');

    expect(screen.getByText('Login page (from: /my-bookings)')).toBeInTheDocument();
    expect(screen.queryByText('Secret bookings')).not.toBeInTheDocument();
  });

  it('lets a signed-in member through', () => {
    useAuthStore.getState().signIn(makeSession());
    renderRoute('/my-bookings');

    expect(screen.getByText('Secret bookings')).toBeInTheDocument();
  });

  it('signs out an expired session, warns the user and asks them to sign in again', () => {
    useAuthStore.getState().signIn(makeSession({ expiresAt: Date.now() - 1000 }));
    renderRoute('/my-bookings');

    expect(screen.getByText(/Login page/)).toBeInTheDocument();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useToastStore.getState().toasts[0]).toMatchObject({ type: 'warning', message: 'Session expired' });
  });

  it('keeps a member out of an admin-only page and sends them home', () => {
    useAuthStore.getState().signIn(makeSession());
    renderRoute('/admin', ['admin']);

    expect(screen.getByText('Home page')).toBeInTheDocument();
    expect(screen.queryByText('Admin area')).not.toBeInTheDocument();
  });

  it('lets an admin into an admin-only page', () => {
    const adminSession = makeSession();
    useAuthStore.getState().signIn({ ...adminSession, user: { ...adminSession.user, role: 'admin' } });
    renderRoute('/admin', ['admin']);

    expect(screen.getByText('Admin area')).toBeInTheDocument();
  });
});
