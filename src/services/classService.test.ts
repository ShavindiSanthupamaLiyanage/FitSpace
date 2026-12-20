import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { finishWithFakeTimers, jsonResponse } from '../test/timers';
import type { ClassRecord } from '../types';

const record = (overrides: Partial<ClassRecord>): ClassRecord => ({
  id: 1,
  title: 'Vinyasa Flow Yoga',
  category: 'Yoga',
  level: 'Beginner',
  instructor: 'Sanduni Jayawardena',
  instructorYears: 8,
  dayOffset: 1,
  startTime: '08:00',
  durationMins: 60,
  room: 'Studio A',
  capacity: 10,
  spotsLeft: 4,
  price: 7500,
  rating: 4.8,
  reviews: 10,
  description: 'A calm flow.',
  ...overrides,
});

const upcomingClass = record({ id: 1, dayOffset: 2 });
const finishedClass = record({ id: 2, dayOffset: -2 });
const fullClass = record({ id: 3, dayOffset: 2, spotsLeft: 0 });

let service: typeof import('./classService');
const fetchMock = vi.fn();

beforeEach(async () => {
  vi.resetModules(); // each test gets a fresh service, so the in-memory cache starts empty
  vi.useFakeTimers();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(jsonResponse([upcomingClass, finishedClass, fullClass]));
  vi.stubGlobal('fetch', fetchMock);
  service = await import('./classService');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('getClasses', () => {
  it('lists only the classes that have not started yet', async () => {
    const classes = await finishWithFakeTimers(service.getClasses());
    expect(classes.map((c) => c.id)).toEqual([1, 3]);
  });

  it('turns dayOffset into a real date and drops the raw field', async () => {
    const [first] = await finishWithFakeTimers(service.getClasses());
    expect(first.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(first).not.toHaveProperty('dayOffset');
  });

  it('reads the JSON file only once, however many times it is called', async () => {
    await finishWithFakeTimers(service.getClasses());
    await finishWithFakeTimers(service.getClasses());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns copies, so changing a result does not change the stored data', async () => {
    const [first] = await finishWithFakeTimers(service.getClasses());
    first.spotsLeft = 0;
    const [again] = await finishWithFakeTimers(service.getClasses());
    expect(again.spotsLeft).toBe(4);
  });

  it('shows a friendly message when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(finishWithFakeTimers(service.getClasses())).rejects.toThrow(
      'Could not reach the server. Check your connection and try again.',
    );
  });

  it('shows a friendly message when the server answers with an error status', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null, false));
    await expect(finishWithFakeTimers(service.getClasses())).rejects.toThrow(
      'Could not load the classes. Please try again.',
    );
  });
});

describe('getClassById', () => {
  it('finds a class by id', async () => {
    const found = await finishWithFakeTimers(service.getClassById(3));
    expect(found?.title).toBe('Vinyasa Flow Yoga');
  });

  it('returns null, not an error, when the id does not exist', async () => {
    expect(await finishWithFakeTimers(service.getClassById(999))).toBeNull();
  });
});

describe('reserveSpots and releaseSpots', () => {
  it('takes spots away from the class', async () => {
    await service.reserveSpots(1, 3);
    const [first] = await finishWithFakeTimers(service.getClasses());
    expect(first.spotsLeft).toBe(1);
  });

  it('refuses to reserve more spots than are left', async () => {
    await expect(service.reserveSpots(1, 5)).rejects.toThrow('Only 4 spots are left in this class.');
  });

  it('uses the singular wording when one spot is left', async () => {
    await service.reserveSpots(1, 3);
    await expect(service.reserveSpots(1, 2)).rejects.toThrow('Only 1 spot is left in this class.');
  });

  it('refuses a class that is fully booked', async () => {
    await expect(service.reserveSpots(3, 1)).rejects.toThrow('Sorry, this class is now fully booked.');
  });

  it('refuses a class that has already taken place', async () => {
    await expect(service.reserveSpots(2, 1)).rejects.toThrow('This class has already taken place.');
  });

  it('refuses a class that does not exist', async () => {
    await expect(service.reserveSpots(999, 1)).rejects.toThrow('This class no longer exists.');
  });

  it('gives spots back, but never above the capacity', async () => {
    await service.reserveSpots(1, 2);
    await service.releaseSpots(1, 50);
    const [first] = await finishWithFakeTimers(service.getClasses());
    expect(first.spotsLeft).toBe(first.capacity);
  });
});
