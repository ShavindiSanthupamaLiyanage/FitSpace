import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { finishWithFakeTimers, jsonResponse } from '../test/timers';
import type { BookingRecord, BookingRequest, ClassRecord } from '../types';

const classRecord = (id: number, spotsLeft: number): ClassRecord => ({
  id,
  title: `Class ${id}`,
  category: 'Yoga',
  level: 'Beginner',
  instructor: 'Sanduni Jayawardena',
  instructorYears: 8,
  dayOffset: 3,
  startTime: '08:00',
  durationMins: 60,
  room: 'Studio A',
  capacity: 10,
  spotsLeft,
  price: 7500,
  rating: 4.8,
  reviews: 10,
  description: 'A calm flow.',
});

const bookingRecord = (overrides: Partial<BookingRecord>): BookingRecord => ({
  id: 1,
  userId: 2,
  classId: 1,
  memberName: 'Thisal Gamage',
  email: 'thisal@gmail.com',
  spots: 2,
  bookedDaysAgo: 3,
  status: 'Confirmed',
  ...overrides,
});

const newRequest = (overrides: Partial<BookingRequest> = {}): BookingRequest => ({
  userId: 2,
  classId: 2,
  memberName: 'Thisal Gamage',
  email: 'thisal@gmail.com',
  spots: 2,
  ...overrides,
});

// Answers fetch() according to which JSON file was asked for
const serveData = (bookings: BookingRecord[], classes: ClassRecord[]) =>
  vi.fn((url: string) =>
    Promise.resolve(jsonResponse(url.includes('bookings.json') ? bookings : classes)),
  );

let bookingService: typeof import('./bookingService');
let classService: typeof import('./classService');

const setUp = async (fetchMock: ReturnType<typeof vi.fn>) => {
  vi.resetModules(); // fresh in-memory data for every test
  vi.stubGlobal('fetch', fetchMock);
  bookingService = await import('./bookingService');
  classService = await import('./classService');
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('getMyBookings', () => {
  it("returns only the member's bookings, each joined with its class", async () => {
    await setUp(
      serveData(
        [bookingRecord({ id: 1, userId: 2, classId: 1 }), bookingRecord({ id: 2, userId: 3, classId: 2 })],
        [classRecord(1, 5), classRecord(2, 5)],
      ),
    );

    const bookings = await finishWithFakeTimers(bookingService.getMyBookings(2));

    expect(bookings).toHaveLength(1);
    expect(bookings[0].fitnessClass.title).toBe('Class 1');
  });

  it('turns "bookedDaysAgo" into a booking date in the past', async () => {
    await setUp(serveData([bookingRecord({ bookedDaysAgo: 3 })], [classRecord(1, 5)]));

    const [booking] = await finishWithFakeTimers(bookingService.getMyBookings(2));

    expect(new Date(booking.bookingDate).getTime()).toBeLessThan(Date.now());
    expect(booking).not.toHaveProperty('bookedDaysAgo');
  });

  it('skips a booking whose class no longer exists', async () => {
    await setUp(serveData([bookingRecord({ classId: 99 })], [classRecord(1, 5)]));

    expect(await finishWithFakeTimers(bookingService.getMyBookings(2))).toEqual([]);
  });

  it('shows a friendly message when the server cannot be reached', async () => {
    await setUp(vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(finishWithFakeTimers(bookingService.getMyBookings(2))).rejects.toThrow(
      'Could not reach the server. Check your connection and try again.',
    );
  });

  it('shows a friendly message when the bookings file cannot be loaded', async () => {
    await setUp(vi.fn().mockResolvedValue(jsonResponse(null, false)));

    await expect(finishWithFakeTimers(bookingService.getMyBookings(2))).rejects.toThrow(
      'Could not load your bookings. Please try again.',
    );
  });
});

describe('createBooking', () => {
  it('creates a confirmed booking with the next free id', async () => {
    await setUp(serveData([bookingRecord({ id: 7, classId: 1 })], [classRecord(1, 5), classRecord(2, 5)]));

    const booking = await finishWithFakeTimers(bookingService.createBooking(newRequest()));

    expect(booking).toMatchObject({ id: 8, classId: 2, spots: 2, status: 'Confirmed' });
  });

  it('takes the booked spots from the class (data flows between both services)', async () => {
    await setUp(serveData([], [classRecord(2, 5)]));

    await finishWithFakeTimers(bookingService.createBooking(newRequest({ spots: 2 })));

    const target = await finishWithFakeTimers(classService.getClassById(2));
    expect(target?.spotsLeft).toBe(3);
  });

  it('rejects a second booking for the same class', async () => {
    await setUp(serveData([bookingRecord({ userId: 2, classId: 2 })], [classRecord(2, 5)]));

    await expect(finishWithFakeTimers(bookingService.createBooking(newRequest()))).rejects.toThrow(
      'You have already booked this class.',
    );
  });

  it('rejects the booking and leaves the spots untouched when the class is too full', async () => {
    await setUp(serveData([], [classRecord(2, 1)]));

    await expect(finishWithFakeTimers(bookingService.createBooking(newRequest({ spots: 2 })))).rejects.toThrow(
      'Only 1 spot is left in this class.',
    );
    const target = await finishWithFakeTimers(classService.getClassById(2));
    expect(target?.spotsLeft).toBe(1);
  });
});

describe('getMyBookingForClass', () => {
  it('finds the active booking of the member for that class', async () => {
    await setUp(serveData([bookingRecord({ id: 4, userId: 2, classId: 1 })], [classRecord(1, 5)]));

    const booking = await bookingService.getMyBookingForClass(2, 1);

    expect(booking).toMatchObject({ id: 4, classId: 1, spots: 2 });
  });

  it('returns null for another member, another class or a cancelled booking', async () => {
    await setUp(
      serveData(
        [bookingRecord({ id: 1, userId: 2, classId: 1, status: 'Cancelled' }), bookingRecord({ id: 2, userId: 3, classId: 2 })],
        [classRecord(1, 5), classRecord(2, 5)],
      ),
    );

    expect(await bookingService.getMyBookingForClass(2, 1)).toBeNull();
    expect(await bookingService.getMyBookingForClass(2, 2)).toBeNull();
  });
});

describe('updateBookingSpots', () => {
  it('takes the extra spots from the class when the booking grows', async () => {
    await setUp(serveData([bookingRecord({ id: 1, classId: 1, spots: 2 })], [classRecord(1, 5)]));

    const updated = await finishWithFakeTimers(bookingService.updateBookingSpots(1, 2, 3));

    const target = await finishWithFakeTimers(classService.getClassById(1));
    expect(updated.spots).toBe(3);
    expect(target?.spotsLeft).toBe(4);
  });

  it('gives spots back to the class when the booking shrinks', async () => {
    await setUp(serveData([bookingRecord({ id: 1, classId: 1, spots: 3 })], [classRecord(1, 5)]));

    await finishWithFakeTimers(bookingService.updateBookingSpots(1, 2, 1));

    const target = await finishWithFakeTimers(classService.getClassById(1));
    expect(target?.spotsLeft).toBe(7);
  });

  it('rejects the change and keeps the booking when there is not enough room', async () => {
    await setUp(serveData([bookingRecord({ id: 1, classId: 1, spots: 1 })], [classRecord(1, 1)]));

    await expect(finishWithFakeTimers(bookingService.updateBookingSpots(1, 2, 3))).rejects.toThrow(
      'Only 1 spot is left in this class.',
    );
    const [booking] = await finishWithFakeTimers(bookingService.getMyBookings(2));
    expect(booking.spots).toBe(1);
  });

  it('does not allow a member to change someone else\'s booking', async () => {
    await setUp(serveData([bookingRecord({ id: 1, userId: 3 })], [classRecord(1, 5)]));

    await expect(finishWithFakeTimers(bookingService.updateBookingSpots(1, 2, 1))).rejects.toThrow(
      'You can only change your own bookings.',
    );
  });

  it('refuses to change a cancelled booking', async () => {
    await setUp(serveData([bookingRecord({ id: 1, status: 'Cancelled' })], [classRecord(1, 5)]));

    await expect(finishWithFakeTimers(bookingService.updateBookingSpots(1, 2, 1))).rejects.toThrow(
      'This booking has been cancelled.',
    );
  });

  it('refuses a spot count outside 1 to 3', async () => {
    await setUp(serveData([bookingRecord({ id: 1 })], [classRecord(1, 5)]));

    await expect(finishWithFakeTimers(bookingService.updateBookingSpots(1, 2, 4))).rejects.toThrow(
      'You can book between 1 and 3 spots.',
    );
  });
});

describe('cancelBooking', () => {
  it('marks the booking as cancelled and gives the spots back', async () => {
    await setUp(serveData([bookingRecord({ id: 1, classId: 1, spots: 2 })], [classRecord(1, 5)]));

    await finishWithFakeTimers(bookingService.cancelBooking(1, 2));

    const [booking] = await finishWithFakeTimers(bookingService.getMyBookings(2));
    const target = await finishWithFakeTimers(classService.getClassById(1));
    expect(booking.status).toBe('Cancelled');
    expect(target?.spotsLeft).toBe(7);
  });

  it('does not allow a member to cancel someone else\'s booking', async () => {
    await setUp(serveData([bookingRecord({ id: 1, userId: 3 })], [classRecord(1, 5)]));

    await expect(finishWithFakeTimers(bookingService.cancelBooking(1, 2))).rejects.toThrow(
      'You can only cancel your own bookings.',
    );
  });

  it('reports a booking that does not exist', async () => {
    await setUp(serveData([], [classRecord(1, 5)]));

    await expect(finishWithFakeTimers(bookingService.cancelBooking(42, 2))).rejects.toThrow(
      'We could not find this booking.',
    );
  });

  it('refuses to cancel the same booking twice', async () => {
    await setUp(serveData([bookingRecord({ id: 1 })], [classRecord(1, 5)]));
    await finishWithFakeTimers(bookingService.cancelBooking(1, 2));

    await expect(finishWithFakeTimers(bookingService.cancelBooking(1, 2))).rejects.toThrow(
      'This booking is already cancelled.',
    );
  });
});
