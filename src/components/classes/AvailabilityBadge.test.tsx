import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import AvailabilityBadge from './AvailabilityBadge';

describe('AvailabilityBadge', () => {
  it('says "Available" when there are plenty of spots', () => {
    render(<AvailabilityBadge spotsLeft={12} />);
    expect(screen.getByText('Available')).toBeInTheDocument();
  });

  it('counts the spots when the class is almost full', () => {
    render(<AvailabilityBadge spotsLeft={2} />);
    expect(screen.getByText('2 spots left')).toBeInTheDocument();
  });

  it('uses the singular for the last spot', () => {
    render(<AvailabilityBadge spotsLeft={1} />);
    expect(screen.getByText('1 spot left')).toBeInTheDocument();
  });

  it('says "Fully booked" when no spots are left', () => {
    render(<AvailabilityBadge spotsLeft={0} />);
    expect(screen.getByText('Fully booked')).toBeInTheDocument();
  });
});
