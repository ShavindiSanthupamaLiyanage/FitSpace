import { describe, expect, it } from 'vitest';
import { calculateBookingTotals } from './bookingPricing';

describe('calculateBookingTotals', () => {
  it('charges the class price for a single spot', () => {
    expect(calculateBookingTotals(7500, 1)).toEqual({ classFee: 7500, total: 7500 });
  });

  it('multiplies the class fee by the number of spots', () => {
    expect(calculateBookingTotals(7500, 3)).toEqual({ classFee: 22500, total: 22500 });
  });

  it('charges nothing for a free class', () => {
    expect(calculateBookingTotals(0, 2)).toEqual({ classFee: 0, total: 0 });
  });
});
