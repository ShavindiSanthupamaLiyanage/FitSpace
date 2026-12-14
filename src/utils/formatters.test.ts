import { describe, expect, it } from 'vitest';
import { formatClassCode, formatDate, formatPrice, formatTimeRange, getInitials } from './formatters';

describe('formatDate', () => {
  it('writes the long form with the full weekday', () => {
    expect(formatDate('2026-04-14')).toBe('Tuesday, April 14');
  });

  it('writes the short form with an abbreviated weekday', () => {
    expect(formatDate('2026-04-14', 'short')).toBe('Tue, April 14');
  });
});

describe('formatTimeRange', () => {
  it('shows the start and end of a morning class', () => {
    expect(formatTimeRange('08:00', 60)).toBe('08:00 AM – 09:00 AM');
  });

  it('switches from AM to PM across noon', () => {
    expect(formatTimeRange('11:30', 90)).toBe('11:30 AM – 01:00 PM');
  });

  it('wraps past midnight instead of showing hour 24', () => {
    expect(formatTimeRange('23:30', 60)).toBe('11:30 PM – 12:30 AM');
  });
});

describe('formatPrice', () => {
  it('formats whole rupees with a thousands separator', () => {
    expect(formatPrice(7500)).toBe('Rs. 7,500');
  });

  it('shows two decimals when asked', () => {
    expect(formatPrice(8250, true)).toBe('Rs. 8,250.00');
  });
});

describe('getInitials', () => {
  it('uses the first letter of the first two words, in capitals', () => {
    expect(getInitials('thisal gamage perera')).toBe('TG');
  });

  it('ignores extra spaces', () => {
    expect(getInitials('  Ayesha   Perera ')).toBe('AP');
  });

  it('returns an empty string for an empty name', () => {
    expect(getInitials('')).toBe('');
  });
});

describe('formatClassCode', () => {
  it('pads the id to four digits', () => {
    expect(formatClassCode(7)).toBe('#CL-0007');
  });
});
