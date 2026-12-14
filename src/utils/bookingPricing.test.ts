import { describe, expect, it } from 'vitest';
import { calculateBookingTotals } from './bookingPricing';

describe('calculateBookingTotals', () => {
  it('adds a 10% service fee to a single spot', () => {
    expect(calculateBookingTotals(7500, 1)).toEqual({ classFee: 7500, serviceFee: 750, total: 8250 });
  });

  it('multiplies the class fee by the number of spots before adding the service fee', () => {
    expect(calculateBookingTotals(7500, 3)).toEqual({ classFee: 22500, serviceFee: 2250, total: 24750 });
  });

  it('rounds the service fee to whole cents', () => {
    const { serviceFee, total } = calculateBookingTotals(1234.56, 1);
    expect(serviceFee).toBe(123.46);
    expect(total).toBe(1358.02);
  });

  it('charges nothing for a free class', () => {
    expect(calculateBookingTotals(0, 2)).toEqual({ classFee: 0, serviceFee: 0, total: 0 });
  });
});
