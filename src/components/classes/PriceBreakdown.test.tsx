import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PriceBreakdown from './PriceBreakdown';

describe('PriceBreakdown', () => {
  it('shows the class fee, service fee and total for one spot', () => {
    render(<PriceBreakdown pricePerSpot={7500} spots={1} />);

    expect(screen.getByText('Class Fee')).toBeInTheDocument();
    expect(screen.getByText('Rs. 7,500.00')).toBeInTheDocument();
    expect(screen.getByText('Rs. 750.00')).toBeInTheDocument();
    expect(screen.getByText('Rs. 8,250.00')).toBeInTheDocument();
  });

  it('explains the multiplication when several spots are booked', () => {
    render(<PriceBreakdown pricePerSpot={7500} spots={3} />);

    expect(screen.getByText('Class Fee (3 × Rs. 7,500.00)')).toBeInTheDocument();
    expect(screen.getByText('Rs. 24,750.00')).toBeInTheDocument();
  });
});
