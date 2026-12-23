import { describe, it, expect } from 'vitest';
import { perfection } from './perfection.js';

describe('perfection (M3)', () => {
  it.each([
    [10, 0, 100],
    [10, 1, 90],
    [5, 5, 50],
    [104, 1, 99],
    [500, 1, 99], // rounded down: only a game without slips is 100%
    [5, 1000, 0],
  ])('%i pairs with %i slips is %i%%', (pairs, slips, expected) => {
    expect(perfection(pairs, slips)).toBe(expected);
  });
});
