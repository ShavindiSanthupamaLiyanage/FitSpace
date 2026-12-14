import { describe, expect, it } from 'vitest';
import {
  validateCapacity,
  validateConfirmPassword,
  validateEmail,
  validateMessage,
  validateName,
  validatePassword,
  validatePhone,
  validatePrice,
  validateSpots,
} from './validators';

describe('validateEmail', () => {
  it('accepts a normal address', () => {
    expect(validateEmail('thisal@gmail.com')).toBe('');
  });

  it('asks for an email when the field is empty or only spaces', () => {
    expect(validateEmail('')).toBe('Email is required');
    expect(validateEmail('   ')).toBe('Email is required');
  });

  it.each(['thisal', 'thisal@', '@gmail.com', 'thisal@gmail', 'this al@gmail.com'])(
    'rejects "%s" as not a valid address',
    (value) => {
      expect(validateEmail(value)).toBe('Enter a valid email address');
    },
  );
});

describe('validatePassword', () => {
  it('requires a password', () => {
    expect(validatePassword('')).toBe('Password is required');
  });

  it('rejects passwords shorter than 8 characters', () => {
    expect(validatePassword('1234567')).toBe('Password must be at least 8 characters');
  });

  it('accepts a password of exactly 8 characters', () => {
    expect(validatePassword('12345678')).toBe('');
  });
});

describe('validateConfirmPassword', () => {
  it('asks the user to confirm when the confirmation is empty', () => {
    expect(validateConfirmPassword('demo1234', '')).toBe('Please confirm your password');
  });

  it('reports a mismatch', () => {
    expect(validateConfirmPassword('demo1234', 'demo12345')).toBe('Passwords do not match');
  });

  it('accepts matching passwords', () => {
    expect(validateConfirmPassword('demo1234', 'demo1234')).toBe('');
  });
});

describe('validateName', () => {
  it('trims spaces before checking the length', () => {
    expect(validateName(' A ')).toBe('Name must be at least 2 characters');
  });

  it('accepts a two-letter name', () => {
    expect(validateName('Al')).toBe('');
  });
});

describe('validateMessage', () => {
  it('requires at least 10 characters', () => {
    expect(validateMessage('too short')).toBe('Message must be at least 10 characters');
    expect(validateMessage('long enough!')).toBe('');
  });
});

describe('validateSpots', () => {
  it.each([0, -1, 1.5, Number.NaN])('rejects %s spots', (spots) => {
    expect(validateSpots(spots, 3)).toBe('Choose at least 1 spot');
  });

  it('accepts up to the maximum', () => {
    expect(validateSpots(3, 3)).toBe('');
  });

  it('uses the singular "spot" when only one is allowed', () => {
    expect(validateSpots(2, 1)).toBe('You can book up to 1 spot for this class');
  });

  it('uses the plural "spots" when several are allowed', () => {
    expect(validateSpots(4, 3)).toBe('You can book up to 3 spots for this class');
  });
});

describe('validateCapacity', () => {
  it('rejects a capacity outside 1 to 100', () => {
    expect(validateCapacity('0')).toBe('Enter a capacity between 1 and 100');
    expect(validateCapacity('101')).toBe('Enter a capacity between 1 and 100');
  });

  it('does not allow a capacity below the spots already booked', () => {
    expect(validateCapacity('5', 8)).toBe('8 spots are already booked, so capacity cannot be lower');
  });

  it('accepts a capacity equal to the booked spots', () => {
    expect(validateCapacity('8', 8)).toBe('');
  });
});

describe('validatePrice', () => {
  it('requires a price', () => {
    expect(validatePrice('')).toBe('Price is required');
  });

  it.each(['0', '-5', 'abc'])('rejects "%s" because the price must be a positive number', (value) => {
    expect(validatePrice(value)).toBe('Enter a price greater than 0');
  });

  it.each(['0.5', '7500', '100000'])('accepts %s, with no upper limit', (value) => {
    expect(validatePrice(value)).toBe('');
  });
});

describe('validatePhone (optional field)', () => {
  it('accepts an empty value', () => {
    expect(validatePhone('')).toBe('');
  });

  it('accepts digits, spaces and a leading plus', () => {
    expect(validatePhone('+94 77 123 4567')).toBe('');
  });

  it('rejects letters', () => {
    expect(validatePhone('077-abc-4567')).toBe('Use digits, spaces and dashes only');
  });

  it('rejects numbers with too few digits', () => {
    expect(validatePhone('12345')).toBe('Enter a phone number with 9 to 15 digits');
  });
});
