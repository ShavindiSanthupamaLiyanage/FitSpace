import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PriceBreakdown from './PriceBreakdown';

describe('PriceBreakdown', () => {
  it('shows the class fee and total for one spot, with no service fee', () => {
    render(<PriceBreakdown pricePerSpot={7500} spots={1} />);

    expect(screen.getByText('Class Fee')).toBeInTheDocument();
    expect(screen.getByText('Total')).toBeInTheDocument();
    expect(screen.getAllByText('Rs. 7,500.00')).toHaveLength(2);
    expect(screen.queryByText('Service Fee')).not.toBeInTheDocument();
  });

  it('explains the multiplication when several spots are booked', () => {
    render(<PriceBreakdown pricePerSpot={7500} spots={3} />);

    expect(screen.getByText('Class Fee (3 × Rs. 7,500.00)')).toBeInTheDocument();
    expect(screen.getAllByText('Rs. 22,500.00')).toHaveLength(2);
  });
});
