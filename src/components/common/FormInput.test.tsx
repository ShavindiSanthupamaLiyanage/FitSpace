import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import FormInput from './FormInput';

describe('FormInput', () => {
  it('connects the label to the input', () => {
    render(<FormInput id="email" label="Email Address" />);
    expect(screen.getByLabelText('Email Address')).toBeInTheDocument();
  });

  it('passes typing through to onChange', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<FormInput id="email" label="Email Address" onChange={handleChange} />);

    await user.type(screen.getByLabelText('Email Address'), 'hi');

    expect(handleChange).toHaveBeenCalledTimes(2);
  });

  it('marks the input invalid and shows the error as an alert', () => {
    render(<FormInput id="email" label="Email Address" error="Enter a valid email address" />);

    const input = screen.getByLabelText('Email Address');
    expect(input).toBeInvalid();
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address');
    expect(input).toHaveAccessibleDescription('Enter a valid email address');
  });

  it('is valid and shows no alert without an error', () => {
    render(<FormInput id="email" label="Email Address" />);

    expect(screen.getByLabelText('Email Address')).toBeValid();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the hint, but the error replaces it when both are given', () => {
    const { rerender } = render(<FormInput id="phone" label="Phone" hint="Digits only" />);
    expect(screen.getByText('Digits only')).toBeInTheDocument();

    rerender(<FormInput id="phone" label="Phone" hint="Digits only" error="Too short" />);
    expect(screen.queryByText('Digits only')).not.toBeInTheDocument();
    expect(screen.getByText('Too short')).toBeInTheDocument();
  });
});
