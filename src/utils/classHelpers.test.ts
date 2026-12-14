import { describe, expect, it } from 'vitest';
import {
  calculateClassStats,
  filterClasses,
  getAvailabilityStatus,
  getFillPercent,
  isClassUpcoming,
  paginateClasses,
  parseCategoryFilter,
  parsePageNumber,
  parseSortOption,
  sortClasses,
} from './classHelpers';
import { makeClass } from '../test/fixtures';

const yoga = makeClass({ id: 1, title: 'Vinyasa Flow Yoga', category: 'Yoga', level: 'Beginner', price: 7500, durationMins: 60, spotsLeft: 8, date: '2026-06-20', startTime: '08:00' });
const hiit = makeClass({ id: 2, title: 'Power HIIT', category: 'HIIT', level: 'Advanced', instructor: 'Kasun Perera', price: 5000, durationMins: 45, spotsLeft: 2, date: '2026-06-19', startTime: '18:00' });
const spin = makeClass({ id: 3, title: 'Evening Spin', category: 'Spin', level: 'Beginner', price: 6000, durationMins: 30, spotsLeft: 15, date: '2026-06-19', startTime: '07:00' });
const allClasses = [yoga, hiit, spin];

describe('filterClasses', () => {
  const noFilters = { search: '', category: 'All', level: 'All' } as const;

  it('returns every class when no filter is set', () => {
    expect(filterClasses(allClasses, noFilters)).toHaveLength(3);
  });

  it('searches title, instructor and category without caring about case', () => {
    expect(filterClasses(allClasses, { ...noFilters, search: 'POWER' })).toEqual([hiit]);
    expect(filterClasses(allClasses, { ...noFilters, search: 'kasun' })).toEqual([hiit]);
    expect(filterClasses(allClasses, { ...noFilters, search: 'spin' })).toEqual([spin]);
  });

  it('combines category and level filters', () => {
    const result = filterClasses(allClasses, { search: '', category: 'Yoga', level: 'Beginner' });
    expect(result).toEqual([yoga]);
  });

  it('returns an empty list when nothing matches', () => {
    expect(filterClasses(allClasses, { ...noFilters, search: 'zzz' })).toEqual([]);
  });
});

describe('sortClasses', () => {
  it('sorts by date and then start time by default', () => {
    expect(sortClasses(allClasses, 'soonest').map((c) => c.id)).toEqual([3, 2, 1]);
  });

  it('sorts by price, cheapest first', () => {
    expect(sortClasses(allClasses, 'price').map((c) => c.id)).toEqual([2, 3, 1]);
  });

  it('sorts by duration, shortest first', () => {
    expect(sortClasses(allClasses, 'duration').map((c) => c.id)).toEqual([3, 2, 1]);
  });

  it('sorts by spots left, most first', () => {
    expect(sortClasses(allClasses, 'spots').map((c) => c.id)).toEqual([3, 1, 2]);
  });

  it('does not change the list it was given', () => {
    const original = [...allClasses];
    sortClasses(allClasses, 'price');
    expect(allClasses).toEqual(original);
  });
});

describe('paginateClasses', () => {
  const twentyClasses = Array.from({ length: 20 }, (_, index) => makeClass({ id: index + 1 }));

  it('returns only the requested page', () => {
    const page = paginateClasses(twentyClasses, 2, 8);
    expect(page.items.map((c) => c.id)).toEqual([9, 10, 11, 12, 13, 14, 15, 16]);
    expect(page.totalPages).toBe(3);
  });

  it('puts the remaining classes on the last page', () => {
    expect(paginateClasses(twentyClasses, 3, 8).items).toHaveLength(4);
  });

  it('clamps a page number that is too high or too low', () => {
    expect(paginateClasses(twentyClasses, 99, 8).currentPage).toBe(3);
    expect(paginateClasses(twentyClasses, 0, 8).currentPage).toBe(1);
  });

  it('still reports one page when the list is empty', () => {
    expect(paginateClasses([], 1, 8)).toEqual({ items: [], currentPage: 1, totalPages: 1 });
  });
});

describe('getAvailabilityStatus', () => {
  it.each([
    [0, 'full'],
    [-1, 'full'],
    [1, 'almost-full'],
    [3, 'almost-full'],
    [4, 'available'],
  ] as const)('%i spots left is "%s"', (spotsLeft, expected) => {
    expect(getAvailabilityStatus(spotsLeft)).toBe(expected);
  });
});

describe('isClassUpcoming', () => {
  const now = new Date('2026-06-15T12:00:00');

  it('is true for a class that starts later', () => {
    expect(isClassUpcoming({ date: '2026-06-15', startTime: '12:01' }, now)).toBe(true);
  });

  it('is false for a class that has already started', () => {
    expect(isClassUpcoming({ date: '2026-06-15', startTime: '11:59' }, now)).toBe(false);
  });
});

describe('url and dropdown parsing', () => {
  it('falls back to "All" for an unknown category', () => {
    expect(parseCategoryFilter('Knitting')).toBe('All');
    expect(parseCategoryFilter('Yoga')).toBe('Yoga');
  });

  it('falls back to the default sort for an unknown value', () => {
    expect(parseSortOption('nonsense')).toBe('soonest');
    expect(parseSortOption('price')).toBe('price');
  });

  it.each([
    ['3', 3],
    ['0', 1],
    ['-2', 1],
    ['2.5', 1],
    ['abc', 1],
    [null, 1],
  ] as const)('reads page "%s" as %i', (value, expected) => {
    expect(parsePageNumber(value)).toBe(expected);
  });
});

describe('admin dashboard numbers', () => {
  it('works out how full a class is', () => {
    expect(getFillPercent(makeClass({ capacity: 20, spotsLeft: 5 }))).toBe(75);
  });

  it('treats a class with no capacity as 0% full instead of dividing by zero', () => {
    expect(getFillPercent(makeClass({ capacity: 0, spotsLeft: 0 }))).toBe(0);
  });

  it('adds up classes, seats and revenue', () => {
    const now = new Date('2026-06-15T12:00:00');
    const stats = calculateClassStats(
      [
        makeClass({ date: '2026-06-16', capacity: 10, spotsLeft: 6, price: 1000 }), // 4 booked
        makeClass({ date: '2026-07-30', capacity: 20, spotsLeft: 20, price: 2000 }), // 0 booked
      ],
      now,
    );
    expect(stats).toEqual({
      totalClasses: 2,
      classesThisWeek: 1,
      bookedSeats: 4,
      totalSeats: 30,
      bookedRevenue: 4000,
    });
  });
});
