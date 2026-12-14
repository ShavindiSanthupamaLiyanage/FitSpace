import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginForm from './LoginForm';
import { login } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { makeSession } from '../../test/fixtures';

vi.mock('../../services/authService', () => ({ login: vi.fn() }));
const mockLogin = vi.mocked(login);

const renderLoginForm = (initialEntry: string | { pathname: string; state: unknown } = '/login') =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/login" element={<LoginForm />} />
        <Route path="/" element={<p>Home page</p>} />
        <Route path="/my-bookings" element={<p>My bookings page</p>} />
      </Routes>
    </MemoryRouter>,
  );

const fillIn = async (user: ReturnType<typeof userEvent.setup>, email: string, password: string) => {
  await user.type(screen.getByLabelText('Email Address'), email);
  await user.type(screen.getByLabelText('Password'), password);
};

beforeEach(() => {
  mockLogin.mockReset();
  useAuthStore.getState().signOut();
  useToastStore.setState({ toasts: [] });
  sessionStorage.clear();
});

describe('LoginForm', () => {
  it('keeps the submit button disabled until the email and password are valid', async () => {
    const user = userEvent.setup();
    renderLoginForm();
    const submit = screen.getByRole('button', { name: 'Sign in to FitSpace' });
    expect(submit).toBeDisabled();

    await fillIn(user, 'thisal@gmail.com', 'short');
    expect(submit).toBeDisabled();

    await user.type(screen.getByLabelText('Password'), '1234');
    expect(submit).toBeEnabled();
  });

  it('shows a validation error only after the user leaves the field', async () => {
    const user = userEvent.setup();
    renderLoginForm();

    await user.type(screen.getByLabelText('Email Address'), 'not-an-email');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.tab();
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address');
  });

  it('signs the user in, welcomes them and goes to the home page', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValue(makeSession());
    renderLoginForm();

    await fillIn(user, 'thisal@gmail.com', 'demo1234');
    await user.click(screen.getByRole('button', { name: 'Sign in to FitSpace' }));

    expect(mockLogin).toHaveBeenCalledWith('thisal@gmail.com', 'demo1234');
    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(useAuthStore.getState().user?.name).toBe('Thisal Gamage');
    expect(useToastStore.getState().toasts[0].message).toBe('Welcome back, Thisal Gamage!');
  });

  it('sends the user back to the page they were trying to reach', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValue(makeSession());
    renderLoginForm({ pathname: '/login', state: { from: '/my-bookings' } });

    expect(screen.getByText('Please sign in to continue.')).toBeInTheDocument();
    await fillIn(user, 'thisal@gmail.com', 'demo1234');
    await user.click(screen.getByRole('button', { name: 'Sign in to FitSpace' }));

    expect(await screen.findByText('My bookings page')).toBeInTheDocument();
  });

  it('shows the error from the service and stays signed out when login fails', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValue(new Error('Incorrect email or password'));
    renderLoginForm();

    await fillIn(user, 'thisal@gmail.com', 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign in to FitSpace' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password');
    expect(useAuthStore.getState().user).toBeNull();
    expect(screen.getByRole('button', { name: 'Sign in to FitSpace' })).toBeEnabled();
  });
});
