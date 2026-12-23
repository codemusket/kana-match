import { describe, it, expect } from 'vitest';
import { formatPar } from './formatPar.js';

describe('formatPar (R3/R4)', () => {
  it.each([[0, 'on par'], [-2, '2 under'], [1, '1 over']])('%i is "%s"', (diff, text) => {
    expect(formatPar(diff)).toBe(text);
  });
});
