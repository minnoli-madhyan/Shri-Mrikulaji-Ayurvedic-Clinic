import { describe, it, expect } from 'vitest';
import { indianMobile10, isValidIndianMobile, isValidPersonName } from './validation';

describe('indianMobile10', () => {
  it.each([
    ['9876543210', '9876543210'],
    ['+91 98765 43210', '9876543210'],
    ['91-9876543210', '9876543210'],
    ['09876543210', '9876543210'],
    ['98765-43210', '9876543210'],
  ])('%s → %s', (input, out) => expect(indianMobile10(input)).toBe(out));

  it.each(['12345', '5876543210', '+1 555 123 4567', '', null])('rejects %s', (v) => {
    expect(isValidIndianMobile(v)).toBe(false);
  });
});

describe('isValidPersonName', () => {
  it.each(['राम शर्मा', 'Ram Sharma', "D'Souza", 'Anne-Marie', 'S. K. Gupta', 'सीता देवी'])('accepts %s', (n) => {
    expect(isValidPersonName(n)).toBe(true);
  });
  it.each(['Ram123', 'a@b', '<script>', ''])('rejects %s', (n) => {
    expect(isValidPersonName(n)).toBe(false);
  });
});
