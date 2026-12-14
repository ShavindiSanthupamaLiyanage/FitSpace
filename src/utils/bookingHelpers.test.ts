import { describe, expect, it } from 'vitest';
import { calculateBookingStats, getBookingDisplayStatus, splitBookings } from './bookingHelpers';
import { makeBooking, makeClass } from '../test/fixtures';

const now = new Date('2026-06-15T12:00:00');

// A booking for a class that starts on `date` at 12:00
const bookingOn = (id: number, date: string, status: 'Confirmed' | 'Cancelled' = 'Confirmed') =>
  makeBooking({ id, status, fitnessClass: makeClass({ id, date, startTime: '12:00' }) });

describe('getBookingDisplayStatus', () => {
  it('is "confirmed" for a future class', () => {
    expect(getBookingDisplayStatus(bookingOn(1, '2026-06-20'), now)).toBe('confirmed');
  });

  it('is "completed" for a class in the past', () => {
    expect(getBookingDisplayStatus(bookingOn(1, '2026-06-10'), now)).toBe('completed');
  });

  it('is "cancelled" whatever the date is', () => {
    expect(getBookingDisplayStatus(bookingOn(1, '2026-06-20', 'Cancelled'), now)).toBe('cancelled');
    expect(getBookingDisplayStatus(bookingOn(2, '2026-06-10', 'Cancelled'), now)).toBe('cancelled');
  });
});

describe('splitBookings', () => {
  it('puts the soonest upcoming booking first and the most recent past booking first', () => {
    const { upcoming, past } = splitBookings(
      [
        bookingOn(1, '2026-06-25'),
        bookingOn(2, '2026-06-18'),
        bookingOn(3, '2026-06-01'),
        bookingOn(4, '2026-06-10'),
        bookingOn(5, '2026-06-20', 'Cancelled'),
      ],
      now,
    );
    expect(upcoming.map((booking) => booking.id)).toEqual([2, 1]);
    expect(past.map((booking) => booking.id)).toEqual([5, 4, 3]);
  });
});

describe('calculateBookingStats', () => {
  it('counts upcoming and completed bookings and ignores cancelled ones', () => {
    const stats = calculateBookingStats(
      [
        bookingOn(1, '2026-06-17'), // upcoming this week
        bookingOn(2, '2026-07-05'), // upcoming later
        bookingOn(3, '2026-06-12'), // completed 3 days ago
        bookingOn(4, '2026-05-06'), // completed 40 days ago
        bookingOn(5, '2026-06-18', 'Cancelled'),
      ],
      now,
    );
    expect(stats).toMatchObject({
      upcomingTotal: 2,
      upcomingThisWeek: 1,
      completedTotal: 2,
      completedLast30Days: 1,
    });
  });

  it('counts a streak of consecutive weeks that each have a completed class', () => {
    const stats = calculateBookingStats(
      [bookingOn(1, '2026-06-12'), bookingOn(2, '2026-06-05'), bookingOn(3, '2026-05-29')],
      now,
    );
    expect(stats.streakWeeks).toBe(3);
  });

  it('stops the streak at the first week without a class', () => {
    const stats = calculateBookingStats([bookingOn(1, '2026-06-12'), bookingOn(2, '2026-05-26')], now);
    expect(stats.streakWeeks).toBe(1);
  });

  it('has no streak when there is no class this week', () => {
    expect(calculateBookingStats([bookingOn(1, '2026-06-01')], now).streakWeeks).toBe(0);
  });

  it('returns zeros for a member with no bookings', () => {
    expect(calculateBookingStats([], now)).toEqual({
      upcomingTotal: 0,
      upcomingThisWeek: 0,
      completedTotal: 0,
      completedLast30Days: 0,
      streakWeeks: 0,
    });
  });
});
