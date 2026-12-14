import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ErrorMessage from './ErrorMessage';

describe('ErrorMessage', () => {
  it('announces the message to screen readers as an alert', () => {
    render(<ErrorMessage message="Could not load the classes." />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Something went wrong');
    expect(alert).toHaveTextContent('Could not load the classes.');
  });

  it('shows a custom title when one is given', () => {
    render(<ErrorMessage title="Bookings unavailable" message="Try later." />);
    expect(screen.getByRole('heading', { name: 'Bookings unavailable' })).toBeInTheDocument();
  });

  it('has no retry button unless onRetry is given', () => {
    render(<ErrorMessage message="Nope." />);
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('calls onRetry when "Try again" is clicked', async () => {
    const user = userEvent.setup();
    const handleRetry = vi.fn();
    render(<ErrorMessage message="Nope." onRetry={handleRetry} />);

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(handleRetry).toHaveBeenCalledTimes(1);
  });
});
