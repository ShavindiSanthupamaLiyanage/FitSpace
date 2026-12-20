import type { AuthSession, BookingWithClass, FitnessClass } from '../types';

// Builds a valid class; each test overrides only the fields it cares about
export const makeClass = (overrides: Partial<FitnessClass> = {}): FitnessClass => ({
  id: 1,
  title: 'Vinyasa Flow Yoga',
  category: 'Yoga',
  level: 'Intermediate',
  instructor: 'Sanduni Jayawardena',
  instructorYears: 8,
  date: '2026-06-20',
  startTime: '08:00',
  durationMins: 60,
  room: 'Studio A',
  capacity: 20,
  spotsLeft: 8,
  price: 7500,
  rating: 4.8,
  reviews: 124,
  description: 'A fluid sequence of poses that builds strength and flexibility.',
  ...overrides,
});

export const makeBooking = (
  overrides: Partial<BookingWithClass> & { fitnessClass?: FitnessClass } = {},
): BookingWithClass => ({
  id: 1,
  userId: 2,
  classId: 1,
  memberName: 'Thisal Gamage',
  email: 'thisal@gmail.com',
  spots: 1,
  bookingDate: '2026-06-01T10:00:00.000Z',
  status: 'Confirmed',
  fitnessClass: makeClass(),
  ...overrides,
});

export const makeSession = (overrides: Partial<AuthSession> = {}): AuthSession => ({
  user: { id: 2, name: 'Thisal Gamage', email: 'thisal@gmail.com', role: 'member' },
  token: 'mock-jwt-2-1',
  expiresAt: Date.now() + 30 * 60 * 1000,
  ...overrides,
});
